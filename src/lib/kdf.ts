import { argon2id } from "hash-wasm"

export interface Kdf {
  memoryKiB: number
  iterations: number
  parallelism: number
  salt: Uint8Array<ArrayBuffer>
}

/** Master password -> Argon2id -> non-extractable AES-256-GCM key. */
export async function derive(password: string, kdf: Kdf): Promise<CryptoKey> {
  const raw = await argon2id({
    password: new TextEncoder().encode(password.normalize("NFKC")),
    salt: kdf.salt,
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
