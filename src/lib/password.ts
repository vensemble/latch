import { t, type Key } from "./i18n"
import type { Item, LoginItem } from "./vault"

export interface GeneratorOptions {
  length: number
  upper: boolean
  digits: boolean
  symbols: boolean
  avoidAmbiguous: boolean
}
export const defaultGenerator: GeneratorOptions = {
  length: 20,
  upper: true,
  digits: true,
  symbols: true,
  avoidAmbiguous: true,
}

/** Uniform random integer in [0, max) without modulo bias. */
function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max
  const buf = new Uint32Array(1)
  do crypto.getRandomValues(buf)
  while (buf[0] >= limit)
  return buf[0] % max
}

export function generatePassword(o: GeneratorOptions): string {
  const clean = (s: string) => (o.avoidAmbiguous ? s.replace(/[Il1O0o]/g, "") : s)
  const sets = [clean("abcdefghijklmnopqrstuvwxyz")]
  if (o.upper) sets.push(clean("ABCDEFGHIJKLMNOPQRSTUVWXYZ"))
  if (o.digits) sets.push(clean("0123456789"))
  if (o.symbols) sets.push("!@#$%^&*()-_=+[]{}?")
  const all = sets.join("")
  // Retry the whole password until every set appears, which keeps the distribution uniform.
  for (;;) {
    const pw = Array.from({ length: o.length }, () => all[randomInt(all.length)]).join("")
    if (sets.every((set) => [...pw].some((c) => set.includes(c)))) return pw
  }
}

const COMMON =
  /password|passw0rd|\u0439\u0446\u0443\u043a\u0435\u043d|\u043f\u0430\u0440\u043e\u043b\u044c|qwerty|qwertz|asdfgh|zxcvbn|parol|admin|letmein|welcome|iloveyou|monkey|dragon|master|login|1q2w3e|abc123|123123|111111/gi

export const STRENGTH_LABELS: Key[] = ["strength0", "strength1", "strength2", "strength3", "strength4"]

/** Rough estimate: alphabet entropy with penalties for repeats, sequences and common words. */
export function strength(password: string): { bits: number; score: number } {
  if (!password) return { bits: 0, score: 0 }
  const pw = password.replace(COMMON, "~")
  let pool = 0
  if (/[a-z]/.test(pw)) pool += 26
  if (/[A-Z]/.test(pw)) pool += 26
  if (/\d/.test(pw)) pool += 10
  if (/(?!\p{Lu})\p{Script=Cyrillic}/u.test(pw)) pool += 33
  if (/(?=\p{Lu})\p{Script=Cyrillic}/u.test(pw)) pool += 33
  if (/[^a-zA-Z\p{Script=Cyrillic}\d]/u.test(pw)) pool += 30
  let length = 0
  for (let i = 0; i < pw.length; i++) {
    const step = i ? Math.abs(pw.charCodeAt(i) - pw.charCodeAt(i - 1)) : 9
    length += step === 0 ? 0.2 : step === 1 ? 0.35 : 1
  }
  length = Math.min(length, new Set(pw).size * 2.5)
  const bits = Math.round(length * Math.log2(pool))
  return { bits, score: bits < 40 ? 0 : bits < 55 ? 1 : bits < 70 ? 2 : bits < 90 ? 3 : 4 }
}

export const MASTER_MIN_LENGTH = 12
export function masterProblem(pw: string): string | null {
  if (pw.length < MASTER_MIN_LENGTH) return t("errShort", { count: MASTER_MIN_LENGTH })
  if (strength(pw).score < 2) return t("errPredictable")
  return null
}

const YEAR = 365 * 24 * 3600 * 1000

// Items are replaced, never edited in place, so a score stays valid for as long as its item exists.
const scores = new WeakMap<LoginItem, number>()
function scoreOf(login: LoginItem): number {
  let score = scores.get(login)
  if (score === undefined) scores.set(login, (score = strength(login.password).score))
  return score
}

export function audit(items: Item[], now = Date.now()) {
  const logins = items.filter((i): i is LoginItem => i.type === "login" && i.password !== "")
  const counts = new Map<string, number>()
  for (const l of logins) counts.set(l.password, (counts.get(l.password) ?? 0) + 1)
  const weak = logins.filter((l) => scoreOf(l) <= 1)
  const reused = logins.filter((l) => counts.get(l.password)! > 1)
  const old = logins.filter((l) => now - l.passwordChangedAt > YEAR)
  const bad = new Set([...weak, ...reused].map((l) => l.id)).size
  return { total: logins.length, weak, reused, old, score: logins.length ? Math.round((1 - bad / logins.length) * 100) : 100 }
}
