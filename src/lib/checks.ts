import { decryptWithKey, deriveKey, encryptVault, newKdf, parseFile } from "./crypto"
import { recallHandle } from "./file"
import type { Key } from "./i18n"

export interface Check {
  id: string
  label: Key
  /** Shown when the check fails. */
  problem: Key
  run: () => Promise<boolean>
}

/**
 * Really tries to make a request and waits for the browser to report that the page's
 * Content Security Policy stopped it. The target is our own icon, so nothing would leak either way.
 */
function sendingBlocked(): Promise<boolean> {
  return new Promise((resolve) => {
    const finish = (ok: boolean) => {
      document.removeEventListener("securitypolicyviolation", onViolation)
      clearTimeout(timer)
      resolve(ok)
    }
    const onViolation = (e: SecurityPolicyViolationEvent) => {
      if (e.effectiveDirective === "connect-src" && e.disposition === "enforce") finish(true)
    }
    const timer = setTimeout(() => finish(false), 1500)
    document.addEventListener("securitypolicyviolation", onViolation)
    fetch("./favicon.svg?probe").then(
      () => finish(false),
      () => {},
    )
  })
}

async function encryptionWorks(): Promise<boolean> {
  // Smaller KDF settings than a real vault: this only proves that the pieces work in this browser.
  const kdf = { ...newKdf(), memoryKiB: 19456, iterations: 1 }
  const key = await deriveKey("self-test", kdf)
  const bytes = await encryptVault("sample", key, kdf)
  const file = parseFile(bytes)
  if (new TextDecoder("latin1").decode(bytes).includes("sample") || (await decryptWithKey(file, key)) !== "sample") return false
  const other = await deriveKey("wrong", kdf)
  return decryptWithKey(file, other).then(
    () => false,
    () => true,
  )
}

/** Really tries to run code from a string and to insert markup. Both must be refused. */
async function injectionBlocked(): Promise<boolean> {
  try {
    new Function("return 1")()
    return false
  } catch {
    // Refused, as it should be.
  }
  if (!("trustedTypes" in window)) return true
  try {
    document.createElement("div").innerHTML = "<b></b>"
    return false
  } catch {
    return true
  }
}

export const CHECKS: Check[] = [
  {
    id: "origin",
    label: "checkOrigin",
    problem: "checkOriginBad",
    run: async () =>
      window.isSecureContext &&
      performance
        .getEntriesByType("resource")
        .every((e) => !/^https?:/.test(e.name) || new URL(e.name).origin === location.origin),
  },
  { id: "sending", label: "checkSending", problem: "checkSendingBad", run: sendingBlocked },
  { id: "injection", label: "checkInjection", problem: "checkInjectionBad", run: injectionBlocked },
  {
    id: "storage",
    label: "checkStorage",
    problem: "checkStorageBad",
    run: async () => {
      const saved: unknown = await recallHandle()
      return saved === undefined || (typeof FileSystemFileHandle !== "undefined" && saved instanceof FileSystemFileHandle)
    },
  },
  { id: "crypto", label: "checkCrypto", problem: "checkCryptoBad", run: encryptionWorks },
]

export type Results = Record<string, boolean>
let last: Results = {}
export const lastResults = () => last

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Runs every check in order. `pace` is the minimum time per check, so each one can be read. */
export async function runChecks(pace: number, onChange: (results: Results) => void): Promise<Results> {
  let results: Results = {}
  for (const check of CHECKS) {
    const [ok] = await Promise.all([check.run().catch(() => false), wait(pace)])
    results = { ...results, [check.id]: ok }
    onChange(results)
  }
  last = results
  return results
}
