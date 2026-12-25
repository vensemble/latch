import { decryptWithKey, deriveKey, encryptVault, newKdf, openVault, parseFile, sameBytes, type Bytes } from "./crypto"
import * as disk from "./file"
import { t } from "./i18n"
import type { Kdf } from "./kdf"
import { emptyVault, parseVault, type VaultData } from "./vault"

export type CreateStep = "key" | "encrypt" | "write" | "verify"
export type SaveProblem = "conflict" | "permission" | "missing" | "unknown"

export interface SessionState {
  status: "loading" | "empty" | "locked" | "unlocked"
  fileName: string
  data: VaultData | null
  /** There are changes that are not in the file on disk yet. */
  dirty: boolean
  problem: SaveProblem | null
  /** The browser can't write to files, so the user downloads the vault manually. */
  manual: boolean
}

const initial: SessionState = {
  status: "loading",
  fileName: "",
  data: null,
  dirty: false,
  problem: null,
  manual: false,
}

class ConflictError extends Error {}

export class VaultSession {
  private state = initial
  private listeners = new Set<() => void>()
  private handle: FileSystemFileHandle | null = null
  private key: CryptoKey | null = null
  private kdf: Kdf | null = null
  /** Latest encrypted version. Survives locking if writing to disk failed. */
  private bytes: Bytes = new Uint8Array()
  /** What we believe is on disk; used to notice changes made elsewhere. */
  private diskBytes: Bytes = new Uint8Array()
  private queue: Promise<unknown> = Promise.resolve()

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  getState = () => this.state

  private set(patch: Partial<SessionState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((fn) => fn())
  }

  private serial<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(job)
    this.queue = run.catch(() => {})
    return run
  }

  async init() {
    const handle = disk.canUseDisk ? await disk.recallHandle() : undefined
    if (this.state.status !== "loading") return
    if (handle) this.attach(handle)
    else this.set({ status: "empty" })
  }

  private attach(handle: FileSystemFileHandle) {
    this.handle = handle
    this.bytes = this.diskBytes = new Uint8Array()
    this.set({ ...initial, status: "locked", fileName: handle.name })
  }

  /**
   * Creates the vault file and proves it opens before reporting success.
   * Returns a function that unlocks the new vault, so the UI can show its confirmation first.
   */
  async create(password: string, onStep: (step: CreateStep, fileName: string) => Promise<void> = async () => {}) {
    // Open the file picker before the slow KDF, while the user's click still counts.
    const handle = disk.canUseDisk ? await disk.pickNewFile() : null
    const fileName = handle?.name ?? "passwords.latch"
    await onStep("key", fileName)
    const kdf = newKdf()
    const key = await deriveKey(password, kdf)
    await onStep("encrypt", fileName)
    const data = emptyVault()
    const bytes = await encryptVault(data, key, kdf)
    await onStep("write", fileName)
    if (handle) await disk.writeBytes(handle, bytes)
    else disk.downloadBytes(fileName, bytes)
    await onStep("verify", fileName)
    parseVault(await decryptWithKey(parseFile(handle ? await disk.readBytes(handle) : bytes), key))
    if (handle) await disk.rememberHandle(handle)
    return () => {
      Object.assign(this, { handle, key, kdf, bytes, diskBytes: bytes })
      this.set({ ...initial, status: "unlocked", fileName, data, manual: !handle })
    }
  }

  async pick() {
    const handle = await disk.pickExistingFile()
    parseFile(await disk.readBytes(handle))
    await disk.rememberHandle(handle)
    this.attach(handle)
  }

  async openUploaded(file: File) {
    const bytes = await disk.fileBytes(file)
    parseFile(bytes)
    this.handle = null
    this.bytes = this.diskBytes = bytes
    this.set({ ...initial, status: "locked", fileName: file.name, manual: true })
  }

  async unlock(password: string) {
    if (this.handle && !this.state.dirty) {
      if (!(await disk.ensureAccess(this.handle))) throw new Error(t("errAccess"))
      try {
        this.bytes = this.diskBytes = await disk.readBytes(this.handle)
      } catch (e) {
        if (e instanceof DOMException && e.name === "NotFoundError")
          throw new Error(t("errMissing"))
        throw e
      }
    }
    const opened = await openVault(this.bytes, password)
    const data = parseVault(opened.value)
    // Files in the old format or with a cheaper KDF get a new salt and key now, while the password is known.
    this.kdf = opened.outdated ? newKdf() : opened.kdf
    this.key = opened.outdated ? await deriveKey(password, this.kdf) : opened.key
    this.set({ status: "unlocked", data, dirty: this.state.dirty || opened.outdated })
    if (opened.outdated) void this.save()
  }

  mutate(change: (data: VaultData) => VaultData) {
    if (!this.state.data) return
    this.set({ data: change(this.state.data), dirty: true })
    void this.save()
  }

  /** Encrypts the current data and writes it to the file. Writes are strictly sequential. */
  save(force = false): Promise<void> {
    return this.serial(async () => {
      const { data } = this.state
      if (!data || !this.key || !this.kdf || !this.state.dirty) return
      this.bytes = await encryptVault(data, this.key, this.kdf)
      if (!this.handle) return
      try {
        if ((await this.handle.queryPermission({ mode: "readwrite" })) !== "granted")
          throw new DOMException("", "NotAllowedError")
        if (!force && !sameBytes(await disk.readBytes(this.handle), this.diskBytes)) throw new ConflictError()
        await disk.writeBytes(this.handle, this.bytes)
        this.diskBytes = this.bytes
        this.set({ problem: null, dirty: this.state.data !== data })
      } catch (e) {
        const name = e instanceof DOMException ? e.name : ""
        const problem: SaveProblem =
          e instanceof ConflictError
            ? "conflict"
            : name === "NotAllowedError"
              ? "permission"
              : name === "NotFoundError"
                ? "missing"
                : "unknown"
        this.set({ problem })
      }
    })
  }

  async retry() {
    if (this.handle) await disk.ensureAccess(this.handle)
    await this.save()
  }

  /** Discard local changes and take the version from disk. */
  reloadFromDisk() {
    return this.serial(async () => {
      if (!this.handle || !this.key) return
      const bytes = await disk.readBytes(this.handle)
      const file = parseFile(bytes)
      if (!this.kdf || !sameBytes(file.kdf.salt, this.kdf.salt)) {
        // The file was replaced by a vault with a different key: ours won't open it.
        this.drop()
        this.set({ dirty: false, problem: null })
        return
      }
      const data = parseVault(await decryptWithKey(file, this.key))
      this.bytes = this.diskBytes = bytes
      this.set({ data, dirty: false, problem: null })
    })
  }

  private drop() {
    this.key = null
    this.kdf = null
    this.set({ status: "locked", data: null })
  }

  lock() {
    return this.serial(async () => {
      if (this.state.status !== "unlocked") return
      // Unsaved changes stay in memory in encrypted form only.
      if (this.state.dirty && this.state.data && this.key && this.kdf)
        this.bytes = await encryptVault(this.state.data, this.key, this.kdf)
      this.drop()
    })
  }

  /** Write the vault to a new place and keep using it. The old file is left alone. */
  async moveTo() {
    const handle = await disk.pickNewFile(this.state.fileName)
    await this.serial(async () => {
      const { data } = this.state
      if (!data || !this.key || !this.kdf) return
      const bytes = await encryptVault(data, this.key, this.kdf)
      await disk.writeBytes(handle, bytes)
      await disk.rememberHandle(handle)
      Object.assign(this, { handle, bytes, diskBytes: bytes })
      this.set({ fileName: handle.name, dirty: this.state.data !== data, problem: null })
    })
  }

  /** Download an encrypted copy. In manual mode this is how you save. */
  downloadCopy() {
    return this.serial(async () => {
      const { data, manual, fileName } = this.state
      if (!data || !this.key || !this.kdf) return
      const bytes = await encryptVault(data, this.key, this.kdf)
      const stamp = new Date().toISOString().slice(0, 10)
      disk.downloadBytes(manual ? fileName : fileName.replace(/(\.latch)?$/, `-${stamp}.latch`), bytes)
      if (manual) {
        this.bytes = this.diskBytes = bytes
        this.set({ dirty: this.state.data !== data })
      }
    })
  }

  async forget() {
    await disk.forgetHandle()
    this.handle = null
    this.key = this.kdf = null
    this.bytes = this.diskBytes = new Uint8Array()
    this.set({ ...initial, status: "empty" })
  }
}
