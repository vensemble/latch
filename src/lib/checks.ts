import { decryptWithKey, deriveKey, encryptVault, newKdf } from "./crypto"
import { recallHandle } from "./file"

export interface Check {
  id: string
  label: string
  /** Shown when the check fails. */
  problem: string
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
  const text = await encryptVault("sample", key, kdf)
  if (text.includes("sample") || (await decryptWithKey(text, key)) !== "sample") return false
  const other = await deriveKey("wrong", kdf)
  return decryptWithKey(text, other).then(
    () => false,
    () => true,
  )
}

export const CHECKS: Check[] = [
  {
    id: "secure",
    label: "Connection is secure",
    problem: "This page was not loaded over a secure connection.",
    run: async () => window.isSecureContext && !!crypto.subtle,
  },
  {
    id: "sending",
    label: "Page can't send data out",
    problem: "The browser did not block a test request, so sending data is not prevented.",
    run: sendingBlocked,
  },
  {
    id: "origin",
    label: "No third-party code loaded",
    problem: "Something on this page was loaded from another site.",
    run: async () =>
      performance
        .getEntriesByType("resource")
        .every((e) => !/^https?:/.test(e.name) || new URL(e.name).origin === location.origin),
  },
  {
    id: "storage",
    label: "No passwords kept in the browser",
    problem: "Latch found unexpected data in its browser storage.",
    run: async () => {
      const saved: unknown = await recallHandle()
      return saved === undefined || (typeof FileSystemFileHandle !== "undefined" && saved instanceof FileSystemFileHandle)
    },
  },
  {
    id: "crypto",
    label: "Encryption works",
    problem: "The encryption self-test failed in this browser.",
    run: encryptionWorks,
  },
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
