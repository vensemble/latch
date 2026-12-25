export type Brand = "visa" | "mastercard" | "amex" | "maestro" | "discover" | "unionpay"
export const BRAND_NAMES: Record<Brand, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  maestro: "Maestro",
  discover: "Discover",
  unionpay: "UnionPay",
}

const digits = (s: string) => s.replace(/\D/g, "")

/** Payment network from the first digits. Works while the number is still being typed. */
export function detectBrand(number: string): Brand | null {
  const d = digits(number)
  if (/^4/.test(d)) return "visa"
  if (/^5[1-5]/.test(d)) return "mastercard"
  const four = Number(d.slice(0, 4))
  if (d.length >= 4 && four >= 2221 && four <= 2720) return "mastercard"
  if (/^3[47]/.test(d)) return "amex"
  if (/^(6011|65|64[4-9])/.test(d)) return "discover"
  if (/^62/.test(d)) return "unionpay"
  if (/^(50|5[6-9]|6[0-9])/.test(d)) return d.startsWith("60") && d.length < 4 ? null : "maestro"
  return null
}

export function formatNumber(raw: string): string {
  const d = digits(raw).slice(0, 19)
  if (detectBrand(d) === "amex") return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(" ")
  return d.match(/.{1,4}/g)?.join(" ") ?? ""
}

export function formatExpiry(raw: string): string {
  const d = digits(raw).slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

/** Luhn checksum: catches typos in a complete number. */
export function validNumber(raw: string): boolean {
  const d = digits(raw)
  if (d.length < 12) return false
  let sum = 0
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i])
    if (i % 2) n = n * 2 > 9 ? n * 2 - 9 : n * 2
    sum += n
  }
  return sum % 10 === 0
}

export function isExpired(expiry: string, now = new Date()): boolean {
  const m = /^(\d{1,2})\s*\/\s*(?:20)?(\d{2})$/.exec(expiry.trim())
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return false
  return now >= new Date(2000 + Number(m[2]), Number(m[1]), 1)
}
