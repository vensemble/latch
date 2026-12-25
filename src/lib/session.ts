import { decryptWithKey, deriveKey, encryptVault, newKdf, openVault, parseEnvelope, type Kdf } from "./crypto"
import * as disk from "./file"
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
  private text = ""
  /** What we believe is on disk; used to notice changes made elsewhere. */
  private diskText = ""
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
    this.text = this.diskText = ""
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
    const text = await encryptVault(data, key, kdf)
    await onStep("write", fileName)
    if (handle) await disk.writeText(handle, text)
    else disk.downloadText(fileName, text)
    await onStep("verify", fileName)
    parseVault(await decryptWithKey(handle ? await disk.readText(handle) : text, key))
    if (handle) await disk.rememberHandle(handle)
    return () => {
      Object.assign(this, { handle, key, kdf, text, diskText: text })
      this.set({ ...initial, status: "unlocked", fileName, data, manual: !handle })
    }
  }

  async pick() {
    const handle = await disk.pickExistingFile()
    parseEnvelope(await disk.readText(handle))
    await disk.rememberHandle(handle)
    this.attach(handle)
  }

  async openUploaded(file: File) {
    const text = await file.text()
    parseEnvelope(text)
    this.handle = null
    this.text = this.diskText = text
    this.set({ ...initial, status: "locked", fileName: file.name, manual: true })
  }

  async unlock(password: string) {
    if (this.handle && !this.state.dirty) {
      if (!(await disk.ensureAccess(this.handle))) throw new Error("The browser needs access to the file to open the vault")
      try {
        this.text = this.diskText = await disk.readText(this.handle)
      } catch (e) {
        if (e instanceof DOMException && e.name === "NotFoundError")
          throw new Error("File not found: it was moved or deleted. Please choose it again")
        throw e
      }
    }
    const { value, key, kdf } = await openVault(this.text, password)
    const data = parseVault(value)
    this.key = key
    this.kdf = kdf
    this.set({ status: "unlocked", data })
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
      this.text = await encryptVault(data, this.key, this.kdf)
      if (!this.handle) return
      try {
        if ((await this.handle.queryPermission({ mode: "readwrite" })) !== "granted")
          throw new DOMException("", "NotAllowedError")
        if (!force && (await disk.readText(this.handle)) !== this.diskText) throw new ConflictError()
        await disk.writeText(this.handle, this.text)
        this.diskText = this.text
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
      const text = await disk.readText(this.handle)
      const { kdf } = parseEnvelope(text)
      if (kdf.salt !== this.kdf?.salt) {
        // The file was replaced by a vault with a different key: ours won't open it.
        this.drop()
        this.set({ dirty: false, problem: null })
        return
      }
      const data = parseVault(await decryptWithKey(text, this.key))
      this.text = this.diskText = text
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
        this.text = await encryptVault(this.state.data, this.key, this.kdf)
      this.drop()
    })
  }

  /** Write the vault to a new place and keep using it. The old file is left alone. */
  async moveTo() {
    const handle = await disk.pickNewFile(this.state.fileName)
    await this.serial(async () => {
      const { data } = this.state
      if (!data || !this.key || !this.kdf) return
      const text = await encryptVault(data, this.key, this.kdf)
      await disk.writeText(handle, text)
      await disk.rememberHandle(handle)
      Object.assign(this, { handle, text, diskText: text })
      this.set({ fileName: handle.name, dirty: this.state.data !== data, problem: null })
    })
  }

  /** Download an encrypted copy. In manual mode this is how you save. */
  downloadCopy() {
    return this.serial(async () => {
      const { data, manual, fileName } = this.state
      if (!data || !this.key || !this.kdf) return
      const text = await encryptVault(data, this.key, this.kdf)
      const stamp = new Date().toISOString().slice(0, 10)
      disk.downloadText(manual ? fileName : fileName.replace(/(\.latch)?$/, `-${stamp}.latch`), text)
      if (manual) {
        this.text = this.diskText = text
        this.set({ dirty: this.state.data !== data })
      }
    })
  }

  async forget() {
    await disk.forgetHandle()
    this.handle = null
    this.key = this.kdf = null
    this.text = this.diskText = ""
    this.set({ ...initial, status: "empty" })
  }
}
