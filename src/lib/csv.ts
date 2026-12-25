import { formatNumber } from "./card"
import { t } from "./i18n"
import { newItem, safeUrl, type Item } from "./vault"

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  const s = text.replace(/^\uFEFF/, "")
  const endRow = () => {
    row.push(cell)
    if (row.some((c) => c !== "")) rows.push(row)
    row = []
    cell = ""
  }
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (s[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ",") {
      row.push(cell)
      cell = ""
    } else if (c === "\n") endRow()
    else if (c !== "\r") cell += c
  }
  endRow()
  return rows
}

/** Understands Chrome, Edge, Firefox, NordPass and Bitwarden exports (by column names). */
const MAX_ROWS = 20_000

/** `folders` maps item ids to the folder name in the export, to be turned into tags. */
export function importCsv(text: string): { items: Item[]; skipped: number; folders: Map<string, string> } {
  const [header, ...rows] = parseCsv(text)
  const cols = (header ?? []).map((h) => h.trim().toLowerCase())
  if (!cols.some((c) => c === "password" || c === "login_password"))
    throw new Error(t("errCsv"))
  if (rows.length > MAX_ROWS) throw new Error(t("errCsvBig"))
  const items: Item[] = []
  const folders = new Map<string, string>()
  let skipped = 0
  for (const row of rows) {
    const get = (...names: string[]) => {
      for (const n of names) {
        const v = row[cols.indexOf(n)]
        if (v) return v
      }
      return ""
    }
    const url = get("url", "login_uri")
    const title = get("name", "title") || safeUrl(url)?.hostname || t("untitled")
    const notes = get("note", "notes")
    const username = get("username", "login_username")
    const password = get("password", "login_password")
    const number = get("cardnumber")
    if (number) {
      const item = newItem("card")
      items.push({ ...item, title, notes, number: formatNumber(number), holder: get("cardholdername"), expiry: get("expirydate"), cvv: get("cvc") } as Item)
    } else if (username || password || url) {
      items.push({ ...newItem("login"), title, notes, url, username, password } as Item)
    } else if (notes) items.push({ ...newItem("note"), title, notes } as Item)
    else {
      skipped++
      continue
    }
    const folder = get("folder").trim()
    if (folder) folders.set(items[items.length - 1].id, folder)
  }
  return { items, skipped, folders }
}
