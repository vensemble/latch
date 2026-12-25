import { argon2id } from "hash-wasm"

/**
 * File format: a JSON envelope. Only the KDF parameters, salt and IV are in plain text.
 * Master password -> Argon2id -> AES-256-GCM key (non-extractable) -> ciphertext.
 * The header is passed to GCM as AAD, so tampering with it is detected as well.
 */
export interface Kdf {
  name: "argon2id"
  memoryKiB: number
  iterations: number
  parallelism: number
  salt: string
}

interface Envelope {
  format: "latch-vault"
  version: 1
  kdf: Kdf
  cipher: { name: "AES-256-GCM"; iv: string }
  data: string
}

export class BadFileError extends Error {}
export class WrongPasswordError extends Error {}

const enc = new TextEncoder()
type Bytes = Uint8Array<ArrayBuffer>

function toB64(bytes: Uint8Array): string {
  let s = ""
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

function fromB64(value: string): Bytes {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
}

const random = (n: number): Bytes => crypto.getRandomValues(new Uint8Array(n))

export function newKdf(): Kdf {
  return { name: "argon2id", memoryKiB: 131072, iterations: 3, parallelism: 1, salt: toB64(random(16)) }
}

const aad = (k: Kdf) =>
  enc.encode(JSON.stringify(["latch-vault", 1, k.name, k.memoryKiB, k.iterations, k.parallelism, k.salt]))

export async function deriveKey(password: string, kdf: Kdf): Promise<CryptoKey> {
  const raw = await argon2id({
    password: enc.encode(password.normalize("NFKC")),
    salt: fromB64(kdf.salt),
    memorySize: kdf.memoryKiB,
    iterations: kdf.iterations,
    parallelism: kdf.parallelism,
    hashLength: 32,
    outputType: "binary",
  })
  const bytes = new Uint8Array(raw)
  const key = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"])
  bytes.fill(0)
  raw.fill(0)
  return key
}

export async function encryptVault(value: unknown, key: CryptoKey, kdf: Kdf): Promise<string> {
  const iv = random(12)
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad(kdf) },
    key,
    enc.encode(JSON.stringify(value)),
  )
  const envelope: Envelope = {
    format: "latch-vault",
    version: 1,
    kdf,
    cipher: { name: "AES-256-GCM", iv: toB64(iv) },
    data: toB64(new Uint8Array(data)),
  }
  return JSON.stringify(envelope, null, 2)
}

export function parseEnvelope(text: string): Envelope {
  let e: Envelope
  try {
    e = JSON.parse(text)
  } catch {
    throw new BadFileError("This is not a Latch vault file, or it is damaged")
  }
  if (e?.format !== "latch-vault") throw new BadFileError("This is not a Latch vault file")
  if (e.version !== 1) throw new BadFileError("This file was created by a newer version of Latch")
  const k = e.kdf
  const int = (n: unknown, min: number, max: number) => Number.isInteger(n) && (n as number) >= min && (n as number) <= max
  // Bounds stop a planted file from exhausting memory or quietly weakening the KDF.
  if (
    k?.name !== "argon2id" ||
    !int(k.memoryKiB, 19456, 1048576) ||
    !int(k.iterations, 1, 20) ||
    !int(k.parallelism, 1, 8) ||
    typeof k.salt !== "string" ||
    e.cipher?.name !== "AES-256-GCM" ||
    typeof e.cipher.iv !== "string" ||
    typeof e.data !== "string"
  )
    throw new BadFileError("The vault file is damaged")
  return e
}

export async function decryptWithKey(text: string, key: CryptoKey): Promise<unknown> {
  const e = parseEnvelope(text)
  let plain: ArrayBuffer
  try {
    plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromB64(e.cipher.iv), additionalData: aad(e.kdf) },
      key,
      fromB64(e.data),
    )
  } catch {
    throw new WrongPasswordError("Wrong master password, or the file is damaged")
  }
  return JSON.parse(new TextDecoder().decode(plain))
}

export async function openVault(text: string, password: string) {
  const { kdf } = parseEnvelope(text)
  const key = await deriveKey(password, kdf)
  return { value: await decryptWithKey(text, key), key, kdf }
}
