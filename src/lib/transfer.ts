import { BadFileError } from "./crypto"
import { t } from "./i18n"
import { emptyVault, FIELDS, parseVault, recordChange, type Item, type Tag, type VaultData } from "./vault"

/**
 * Readable export. Everything the vault holds except the two-step secret, with ISO dates and tag names.
 * `sha256` covers the rest of the document and catches damaged or edited files; it is not a signature.
 */
const FORMAT = "latch-export"
type Raw = Record<string, unknown>

async function sha256(value: unknown): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(value)))
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("")
}

const iso = (time: number) => new Date(time).toISOString()

export async function toExport(data: VaultData, now = Date.now()): Promise<string> {
  const names = new Map(data.tags.map((tag) => [tag.id, tag.name]))
  const item = (i: Item) => {
    const fields = i as unknown as Record<string, string>
    return {
      id: i.id,
      type: i.type,
      ...Object.fromEntries(FIELDS[i.type].map((f) => [f, fields[f]])),
      favorite: i.favorite,
      tags: i.tags.map((id) => names.get(id)),
      createdAt: iso(i.createdAt),
      updatedAt: iso(i.updatedAt),
      ...(i.type === "login" && { passwordChangedAt: iso(i.passwordChangedAt) }),
      ...(i.deletedAt && { deletedAt: iso(i.deletedAt) }),
      history: i.history.map((h) => ({ changedAt: iso(h.at), previous: h.was })),
    }
  }
  const body = {
    format: FORMAT,
    version: 1,
    exportedAt: iso(now),
    itemCount: data.items.length,
    items: data.items.map(item),
    trash: data.trash.map(item),
    tags: data.tags.map(({ name, color }) => ({ name, color })),
    settings: data.settings,
  }
  return JSON.stringify({ ...body, sha256: await sha256(body) }, null, 2)
}

export async function fromExport(text: string): Promise<VaultData> {
  let doc: Raw
  try {
    doc = JSON.parse(text)
  } catch {
    throw new BadFileError(t("errJson"))
  }
  if (typeof doc !== "object" || doc === null || doc.format !== FORMAT) throw new BadFileError(t("errJson"))
  if (doc.version !== 1) throw new BadFileError(t("errNewer"))
  const { sha256: sum, ...body } = doc
  if (sum !== (await sha256(body))) throw new BadFileError(t("errChecksum"))

  const bad = () => new BadFileError(t("errFormat"))
  const list = (v: unknown): Raw[] => {
    if (!Array.isArray(v) || v.some((x) => typeof x !== "object" || x === null)) throw bad()
    return v
  }
  const time = (v: unknown) => {
    const ms = typeof v === "string" ? Date.parse(v) : NaN
    if (Number.isNaN(ms)) throw bad()
    return ms
  }
  const ids = new Map<unknown, string>()
  const tags = list(body.tags).flatMap((tag) => {
    if (ids.has(tag.name)) return []
    const id = crypto.randomUUID()
    ids.set(tag.name, id)
    return [{ ...tag, id }]
  })
  const item = (raw: Raw) => ({
    ...raw,
    tags: Array.isArray(raw.tags) ? raw.tags.map((name) => ids.get(name)) : [],
    createdAt: time(raw.createdAt),
    updatedAt: time(raw.updatedAt),
    ...(raw.type === "login" && { passwordChangedAt: time(raw.passwordChangedAt) }),
    ...(raw.deletedAt !== undefined && { deletedAt: time(raw.deletedAt) }),
    history: list(raw.history ?? []).map((h) => ({ at: time(h.changedAt), was: h.previous })),
  })
  const items = list(body.items)
  if (items.length !== body.itemCount) throw bad()
  // The same strict parser the vault file goes through.
  return parseVault({ version: 1, items: items.map(item), trash: list(body.trash ?? []).map(item), tags, settings: body.settings })
}

/** What a second copy of the vault contains without its two-step setup, which belongs to the original only. */
export const portable = (data: VaultData): VaultData => ({ ...data, appCodes: null })

const content = (item: Item) => JSON.stringify([item.type, ...FIELDS[item.type].map((f) => (item as unknown as Raw)[f])])

/** Adds what is missing and takes newer versions of items both sides know. Nothing is removed. */
export function merge(current: VaultData, incoming: VaultData) {
  const tags = [...current.tags]
  const tagIds = new Map<string, string>()
  for (const tag of incoming.tags) {
    const same = tags.find((x) => x.id === tag.id || x.name.toLowerCase() === tag.name.toLowerCase())
    if (!same) tags.push(tag as Tag)
    tagIds.set(tag.id, (same ?? tag).id)
  }
  const items = new Map(current.items.map((i) => [i.id, i]))
  const contents = new Set(current.items.map(content))
  let added = 0
  let updated = 0
  let same = 0
  for (const raw of incoming.items) {
    const item = { ...raw, tags: [...new Set(raw.tags.map((id) => tagIds.get(id) ?? id))] }
    const mine = items.get(item.id)
    if (mine) {
      if (item.updatedAt <= mine.updatedAt) same++
      else {
        items.set(item.id, content(mine) === content(item) ? item : recordChange(mine, item, item.updatedAt))
        updated++
      }
    } else if (contents.has(content(item))) same++
    else {
      items.set(item.id, item)
      contents.add(content(item))
      added++
    }
  }
  const data: VaultData = { ...current, tags, items: [...items.values()], trash: current.trash.filter((i) => !items.has(i.id)) }
  return { data, added, updated, same }
}

/** Swaps the contents. Two-step sign-in stays as it is in this vault. */
export const replaceWith = (current: VaultData, incoming: VaultData): VaultData => ({ ...emptyVault(), ...incoming, appCodes: current.appCodes })
