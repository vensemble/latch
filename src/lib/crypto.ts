import { t } from "./i18n"
import type { Kdf } from "./kdf"
import { KDF_COST } from "./kdf-cost"
import KdfWorker from "./kdf.worker?worker&inline"

/**
 * Vault file, version 2. Binary: there is nothing readable in it.
 *
 *   "LATCH" 02 | memory u32 | iterations u8 | parallelism u8 | salt 16 | iv 12 | AES-256-GCM ciphertext
 *
 * The 40-byte header is authenticated together with the ciphertext, so changing any byte is detected.
 * Plaintext is padded, so the file size does not reveal how much is stored.
 */
export type Bytes = Uint8Array<ArrayBuffer>

export class BadFileError extends Error {}
export class WrongPasswordError extends Error {}

const MAGIC = [0x4c, 0x41, 0x54, 0x43, 0x48]
const HEADER = 40
const PAD = 4096
export const MAX_FILE_SIZE = 64 * 1024 * 1024

const enc = new TextEncoder()
const random = (n: number): Bytes => crypto.getRandomValues(new Uint8Array(n))

export const sameBytes = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i])

export const newKdf = (): Kdf => ({ ...KDF_COST, salt: random(16) })

/** Runs Argon2id in a throwaway worker: the page stays responsive and the memory used is discarded with it. */
export async function deriveKey(password: string, kdf: Kdf): Promise<CryptoKey> {
  if (typeof Worker === "undefined") return (await import("./kdf")).derive(password, kdf)
  const worker = new KdfWorker()
  try {
    return await new Promise<CryptoKey>((resolve, reject) => {
      worker.onmessage = (e: MessageEvent<{ key?: CryptoKey; error?: string }>) =>
        e.data.key ? resolve(e.data.key) : reject(new Error(t("errKdf")))
      worker.onerror = () => reject(new Error(t("errKdf")))
      worker.postMessage({ password, kdf })
    })
  } finally {
    worker.terminate()
  }
}

function header(kdf: Kdf, iv: Bytes): Bytes {
  const h = new Uint8Array(HEADER)
  h.set([...MAGIC, 2])
  new DataView(h.buffer).setUint32(6, kdf.memoryKiB)
  h[10] = kdf.iterations
  h[11] = kdf.parallelism
  h.set(kdf.salt, 12)
  h.set(iv, 28)
  return h
}

export async function encryptVault(value: unknown, key: CryptoKey, kdf: Kdf): Promise<Bytes> {
  const iv = random(12)
  const head = header(kdf, iv)
  const json = enc.encode(JSON.stringify(value))
  // Padding with spaces: JSON.parse ignores trailing whitespace.
  const plain = new Uint8Array(Math.ceil((json.length + 1) / PAD) * PAD).fill(0x20)
  plain.set(json)
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: head }, key, plain)
  json.fill(0)
  plain.fill(0)
  const out = new Uint8Array(HEADER + data.byteLength)
  out.set(head)
  out.set(new Uint8Array(data), HEADER)
  return out
}

export interface VaultFile {
  version: 1 | 2
  kdf: Kdf
  iv: Bytes
  data: Bytes
  aad: Bytes
}

const between = (n: unknown, min: number, max: number) => Number.isInteger(n) && (n as number) >= min && (n as number) <= max

/** Bounds stop a planted file from exhausting memory or quietly weakening the KDF. */
function checkKdf(kdf: Kdf) {
  if (
    !between(kdf.memoryKiB, 19456, 1048576) ||
    !between(kdf.iterations, 1, 20) ||
    !between(kdf.parallelism, 1, 8) ||
    kdf.salt.length !== 16
  )
    throw new BadFileError(t("errDamaged"))
}

export function parseFile(bytes: Bytes): VaultFile {
  if (bytes.length > MAX_FILE_SIZE) throw new BadFileError(t("errNotVault"))
  if (bytes[0] === 0x7b) return parseV1(bytes)
  if (!MAGIC.every((b, i) => bytes[i] === b)) throw new BadFileError(t("errNotVault"))
  if (bytes[5] !== 2) throw new BadFileError(t("errNewer"))
  // Header, one padded block and the GCM tag are the least a real file can hold.
  if (bytes.length < HEADER + PAD + 16) throw new BadFileError(t("errDamaged"))
  const kdf = {
    memoryKiB: new DataView(bytes.buffer, bytes.byteOffset).getUint32(6),
    iterations: bytes[10],
    parallelism: bytes[11],
    salt: bytes.slice(12, 28),
  }
  checkKdf(kdf)
  return { version: 2, kdf, iv: bytes.slice(28, HEADER), data: bytes.slice(HEADER), aad: bytes.slice(0, HEADER) }
}

/** The first format was JSON. It is still readable and gets rewritten as version 2 after unlocking. */
function parseV1(bytes: Bytes): VaultFile {
  const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
  try {
    const e = JSON.parse(new TextDecoder().decode(bytes))
    if (e.format !== "latch-vault" || e.version !== 1) throw 0
    const k = e.kdf
    return {
      version: 1,
      kdf: { memoryKiB: k.memoryKiB, iterations: k.iterations, parallelism: k.parallelism, salt: b64(k.salt) },
      iv: b64(e.cipher.iv),
      data: b64(e.data),
      aad: enc.encode(JSON.stringify(["latch-vault", 1, "argon2id", k.memoryKiB, k.iterations, k.parallelism, k.salt])),
    }
  } catch {
    throw new BadFileError(t("errNotVault"))
  }
}

export async function decryptWithKey(file: VaultFile, key: CryptoKey): Promise<unknown> {
  let plain: ArrayBuffer
  try {
    plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: file.iv, additionalData: file.aad }, key, file.data)
  } catch {
    throw new WrongPasswordError(t("errWrongPassword"))
  }
  const value: unknown = JSON.parse(new TextDecoder().decode(plain))
  new Uint8Array(plain).fill(0)
  return value
}

export async function openVault(bytes: Bytes, password: string) {
  const file = parseFile(bytes)
  checkKdf(file.kdf)
  const key = await deriveKey(password, file.kdf)
  const outdated =
    file.version < 2 || file.kdf.memoryKiB < KDF_COST.memoryKiB || file.kdf.iterations < KDF_COST.iterations
  return { value: await decryptWithKey(file, key), key, kdf: file.kdf, outdated }
}
