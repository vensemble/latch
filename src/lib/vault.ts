import { BadFileError } from "./crypto"

interface Base {
  id: string
  title: string
  notes: string
  favorite: boolean
  createdAt: number
  updatedAt: number
}
export interface LoginItem extends Base {
  type: "login"
  username: string
  password: string
  url: string
  passwordChangedAt: number
}
export interface CardItem extends Base {
  type: "card"
  holder: string
  number: string
  expiry: string
  cvv: string
}
export interface NoteItem extends Base {
  type: "note"
}
export type Item = LoginItem | CardItem | NoteItem
export type ItemType = Item["type"]

export interface Settings {
  autoLockMinutes: number
  clearClipboard: boolean
}
export interface VaultData {
  version: 1
  items: Item[]
  settings: Settings
}

export const emptyVault = (): VaultData => ({
  version: 1,
  items: [],
  settings: { autoLockMinutes: 5, clearClipboard: true },
})

export function newItem(type: ItemType): Item {
  const now = Date.now()
  const base = { id: crypto.randomUUID(), title: "", notes: "", favorite: false, createdAt: now, updatedAt: now }
  if (type === "login") return { ...base, type, username: "", password: "", url: "", passwordChangedAt: now }
  if (type === "card") return { ...base, type, holder: "", number: "", expiry: "", cvv: "" }
  return { ...base, type }
}

export function parseVault(value: unknown): VaultData {
  const v = value as VaultData
  if (v?.version !== 1 || !Array.isArray(v.items)) throw new BadFileError("Unknown vault data format")
  return { ...v, settings: { ...emptyVault().settings, ...v.settings } }
}

/** Only returns http(s) links: javascript: and other schemes are never opened. */
export function safeUrl(raw: string): URL | null {
  const s = raw.trim()
  if (!s) return null
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(s) ? s : `https://${s}`)
    return u.protocol === "https:" || u.protocol === "http:" ? u : null
  } catch {
    return null
  }
}

export function subtitle(item: Item): string {
  if (item.type === "login") return item.username || safeUrl(item.url)?.hostname || "No username"
  if (item.type === "card") return item.number ? `•••• ${item.number.replace(/\D/g, "").slice(-4)}` : "Card"
  return "Note"
}

export function matches(item: Item, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const fields = [item.title, item.notes]
  if (item.type === "login") fields.push(item.username, item.url)
  if (item.type === "card") fields.push(item.holder)
  return fields.some((f) => f.toLowerCase().includes(q))
}
