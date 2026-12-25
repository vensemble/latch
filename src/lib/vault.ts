import { BadFileError } from "./crypto"
import { t } from "./i18n"

/** Earlier values of the fields that changed at `at`. */
export interface Change {
  at: number
  was: Record<string, string>
}
interface Base {
  id: string
  title: string
  notes: string
  favorite: boolean
  tags: string[]
  createdAt: number
  updatedAt: number
  /** Newest first. */
  history: Change[]
  /** Set while the item is in the trash. */
  deletedAt?: number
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

/** Text fields of every type, in display order. These are what history and export cover. */
export const FIELDS: Record<ItemType, string[]> = {
  login: ["title", "username", "password", "url", "notes"],
  card: ["title", "number", "holder", "expiry", "cvv", "notes"],
  note: ["title", "notes"],
}
export const HISTORY_LIMIT = 20
export const TRASH_DAYS = 30
const DAY = 24 * 3600 * 1000

/** Saves the old values of every changed field, so an overwritten password can be found again. */
export function recordChange(before: Item, after: Item, now = Date.now()): Item {
  const [a, b] = [before, after] as unknown as Record<string, string>[]
  const changed = FIELDS[after.type].filter((f) => a[f] !== b[f])
  const next = { ...after, updatedAt: now }
  if (next.type === "login" && changed.includes("password")) next.passwordChangedAt = now
  if (!changed.length) return next
  const was = Object.fromEntries(changed.map((f) => [f, a[f]]))
  return { ...next, history: [{ at: now, was }, ...before.history].slice(0, HISTORY_LIMIT) }
}

export const TAG_COLORS = ["#ff9468", "#f0709a", "#b18cf5", "#7aa2ff", "#58c7d8", "#6fd3a0", "#e6c65a", "#b9b2bd"]
export interface Tag {
  id: string
  name: string
  color: number
}

export interface Settings {
  autoLockMinutes: number
  clearClipboard: boolean
  lockOnHide: boolean
}
/** Codes from an authenticator app. `recovery` is a SHA-256 of the recovery code. */
export interface AppCodes {
  secret: string
  recovery: string
}
export interface VaultData {
  version: 1
  items: Item[]
  trash: Item[]
  tags: Tag[]
  settings: Settings
  appCodes: AppCodes | null
}

export const emptyVault = (): VaultData => ({
  version: 1,
  items: [],
  trash: [],
  tags: [],
  settings: { autoLockMinutes: 5, clearClipboard: true, lockOnHide: false },
  appCodes: null,
})

export function newItem(type: ItemType, tags: string[] = []): Item {
  const now = Date.now()
  const base = { id: crypto.randomUUID(), title: "", notes: "", favorite: false, tags, createdAt: now, updatedAt: now, history: [] }
  if (type === "login") return { ...base, type, username: "", password: "", url: "", passwordChangedAt: now }
  if (type === "card") return { ...base, type, holder: "", number: "", expiry: "", cvv: "" }
  return { ...base, type }
}

type Raw = Record<string, unknown>
const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v)

/**
 * Rebuilds the vault field by field, so only known fields of the right type get into the app.
 * Anything it does not understand is an error: dropping it silently would lose data on the next save.
 */
export function parseVault(value: unknown): VaultData {
  const bad = () => new BadFileError(t("errFormat"))
  if (!isObject(value) || value.version !== 1 || !Array.isArray(value.items)) throw bad()
  const text = (v: unknown) => {
    if (v === undefined) return ""
    if (typeof v !== "string") throw bad()
    return v
  }
  const time = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Date.now())
  const seen = new Set<string>()
  const id = (v: unknown) => {
    const s = text(v)
    if (!s || seen.has(s)) throw bad()
    seen.add(s)
    return s
  }

  const tags = (Array.isArray(value.tags) ? value.tags : []).map((raw: unknown): Tag => {
    if (!isObject(raw)) throw bad()
    const color = raw.color as number
    return { id: id(raw.id), name: text(raw.name), color: Number.isInteger(color) && TAG_COLORS[color] ? color : 0 }
  })
  const known = new Set(tags.map((tag) => tag.id))

  const history = (v: unknown, type: unknown): Change[] => {
    if (v === undefined) return []
    if (!Array.isArray(v) || typeof type !== "string" || !Object.hasOwn(FIELDS, type)) throw bad()
    return v.slice(0, HISTORY_LIMIT).map((h: unknown) => {
      if (!isObject(h) || !isObject(h.was)) throw bad()
      const was = h.was
      return { at: time(h.at), was: Object.fromEntries(FIELDS[type as ItemType].filter((f) => Object.hasOwn(was, f)).map((f) => [f, text(was[f])])) }
    })
  }

  const item = (raw: unknown): Item => {
    if (!isObject(raw)) throw bad()
    const base: Base = {
      id: id(raw.id),
      title: text(raw.title),
      notes: text(raw.notes),
      favorite: raw.favorite === true,
      tags: Array.isArray(raw.tags) ? [...new Set(raw.tags as string[])].filter((x) => known.has(x)) : [],
      createdAt: time(raw.createdAt),
      updatedAt: time(raw.updatedAt),
      history: history(raw.history, raw.type),
    }
    if (raw.type === "login")
      return {
        ...base,
        type: "login",
        username: text(raw.username),
        password: text(raw.password),
        url: text(raw.url),
        passwordChangedAt: time(raw.passwordChangedAt),
      }
    if (raw.type === "card")
      return {
        ...base,
        type: "card",
        holder: text(raw.holder),
        number: text(raw.number),
        expiry: text(raw.expiry),
        cvv: text(raw.cvv),
      }
    if (raw.type === "note") return { ...base, type: "note" }
    throw bad()
  }
  const items = value.items.map(item)
  const trash = (Array.isArray(value.trash) ? value.trash : [])
    .map((raw: unknown) => ({ ...item(raw), deletedAt: time((raw as Raw).deletedAt) }))
    .filter((i) => Date.now() - i.deletedAt < TRASH_DAYS * DAY)

  // Never treat damaged two-step data as "off".
  const codes = value.appCodes ?? null
  if (codes !== null && !(isObject(codes) && /^[A-Z2-7]{32}$/.test(text(codes.secret)) && /^[A-Z2-7]{52}$/.test(text(codes.recovery)))) throw bad()

  const s = isObject(value.settings) ? value.settings : {}
  const defaults = emptyVault().settings
  const minutes = s.autoLockMinutes
  return {
    version: 1,
    items,
    trash,
    tags,
    settings: {
      autoLockMinutes: typeof minutes === "number" && minutes >= 0 && minutes <= 1440 ? minutes : defaults.autoLockMinutes,
      clearClipboard: s.clearClipboard !== false,
      lockOnHide: s.lockOnHide === true,
    },
    appCodes: codes && { secret: text((codes as Raw).secret), recovery: text((codes as Raw).recovery) },
  }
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
  if (item.type === "login") return item.username || safeUrl(item.url)?.hostname || t("noUsername")
  if (item.type === "card") return item.number ? `•••• ${item.number.replace(/\D/g, "").slice(-4)}` : t("card")
  return item.notes.split("\n")[0].slice(0, 80) || t("note")
}

export function matches(item: Item, query: string, tags: Tag[]): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const fields = [item.title, item.notes, ...tags.filter((tag) => item.tags.includes(tag.id)).map((tag) => tag.name)]
  if (item.type === "login") fields.push(item.username, item.url)
  if (item.type === "card") fields.push(item.holder)
  return fields.some((f) => f.toLowerCase().includes(q))
}
