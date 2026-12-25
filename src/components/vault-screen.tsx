import {
  ArrowDownUp, Check, CreditCard, House, Download, KeyRound, Layers, LockKeyhole, Pencil, Plus, RefreshCw, Search, Settings as Cog,
  ShieldCheck, Sparkles, Star, StickyNote, Trash2, TriangleAlert, X, type LucideIcon,
} from "lucide-react"
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { VaultLight } from "@/components/ambient"
import { Generator } from "@/components/generator"
import { Health } from "@/components/health"
import { ItemDetail } from "@/components/item-detail"
import { ItemDialog } from "@/components/item-dialog"
import { ItemIcon } from "@/components/item-icon"
import { Logo } from "@/components/logo"
import { NavPill } from "@/components/nav-pill"
import { Overview } from "@/components/overview"
import { Settings } from "@/components/settings"
import { makeTag, TagDialog, TagDot } from "@/components/tags"
import { Button } from "@/components/ui/button"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { useWindow } from "@/hooks/use-window"
import { useAutoLock } from "@/hooks/use-auto-lock"
import { clearClipboardNow } from "@/lib/clipboard"
import { isAbort } from "@/lib/file"
import { getLang, t, type Key } from "@/lib/i18n"
import { audit } from "@/lib/password"
import type { SessionState, VaultSession } from "@/lib/session"
import { cn } from "@/lib/utils"
import { matches, newItem, recordChange, subtitle, TRASH_DAYS, type Item, type ItemType, type Tag, type VaultData } from "@/lib/vault"

type View = "home" | "all" | "favorite" | ItemType | "trash" | "generator" | "health" | "settings" | `tag:${string}`

const NAV: { id: View; label: Key; icon: LucideIcon }[] = [
  { id: "home", label: "overview", icon: House },
  { id: "all", label: "allItems", icon: Layers },
  { id: "favorite", label: "favorites", icon: Star },
  { id: "login", label: "logins", icon: KeyRound },
  { id: "card", label: "cards", icon: CreditCard },
  { id: "note", label: "notes", icon: StickyNote },
  { id: "trash", label: "trash", icon: Trash2 },
  { id: "generator", label: "generator", icon: Sparkles },
  { id: "health", label: "health", icon: ShieldCheck },
  { id: "settings", label: "settings", icon: Cog },
]
const TOOLS = new Set<View>(["home", "generator", "health", "settings"])
const FILTERS = NAV.filter((n) => !TOOLS.has(n.id))
const TABS: { id: View; label: Key }[] = [
  { id: "home", label: "tabHome" },
  { id: "all", label: "tabItems" },
  { id: "generator", label: "tabGenerate" },
  { id: "health", label: "health" },
  { id: "settings", label: "settings" },
]
const ADD: { type: ItemType; label: Key; icon: LucideIcon }[] = [
  { type: "login", label: "addLogin", icon: KeyRound },
  { type: "card", label: "addCard", icon: CreditCard },
  { type: "note", label: "addNote", icon: StickyNote },
]
const EMPTY: Partial<Record<View, Key>> = { all: "emptyAll", favorite: "emptyFavorites", login: "emptyLogin", card: "emptyCard", note: "emptyNote", trash: "emptyTrash" }

const SORTS = { name: "sortName", updatedAt: "sortUpdated", createdAt: "sortCreated" } as const satisfies Record<string, Key>
type Sort = keyof typeof SORTS
const SHOW = { all: "showAll", weak: "weak", reused: "reused", old: "old" } as const satisfies Record<string, Key>
type Show = keyof typeof SHOW

const tagOf = (view: View) => (view.startsWith("tag:") ? view.slice(4) : null)
const isType = (view: View): view is ItemType => ADD.some((a) => a.type === view)
function inView(item: Item, view: View) {
  const tag = tagOf(view)
  if (tag) return item.tags.includes(tag)
  return view === "all" || view === "trash" || (view === "favorite" ? item.favorite : item.type === view)
}

/** Fixed row height lets the list skip everything that is off screen. */
const ROW = 66
const Row = memo(function Row({ item, tags, active, onSelect }: { item: Item; tags: Tag[]; active: boolean; onSelect: (id: string) => void }) {
  return (
    <li style={{ height: ROW }}>
      <button
        onClick={() => onSelect(item.id)}
        aria-current={active || undefined}
        className={cn(
          "flex h-16 w-full items-center gap-3 rounded-xl px-2.5 text-left transition-[translate,background-color] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          active ? "bg-accent" : "hover:translate-x-0.5 hover:bg-accent/50",
        )}
      >
        <ItemIcon item={item} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{item.title}</span>
          <span className="block truncate text-sm text-muted-foreground">{subtitle(item)}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {tags.filter((tag) => item.tags.includes(tag.id)).slice(0, 4).map((tag) => <TagDot key={tag.id} tag={tag} className="size-2" />)}
          {item.favorite && <Star className="pop ml-0.5 size-3.5 fill-primary text-primary" aria-label={t("favorite")} />}
        </span>
      </button>
    </li>
  )
})

export default function VaultScreen({ session, state, data }: { session: VaultSession; state: SessionState; data: VaultData }) {
  const [view, setView] = useState<View>("home")
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<Sort>("name")
  const [show, setShow] = useState<Show>("all")
  const [selected, setSelected] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ item: Item; isNew: boolean } | null>(null)
  const [tagEdit, setTagEdit] = useState<{ tag: Tag; isNew: boolean } | null>(null)
  const search = useRef<HTMLInputElement>(null)

  const lock = useCallback(() => {
    void clearClipboardNow()
    toast.dismiss() // Their Undo buttons hold unlocked items.
    void session.lock()
  }, [session])
  useAutoLock(data.settings.autoLockMinutes, data.settings.lockOnHide, lock)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") {
        e.preventDefault()
        setView((v) => (TOOLS.has(v) ? "all" : v))
        requestAnimationFrame(() => search.current?.focus())
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const inTrash = view === "trash"
  const source = inTrash ? data.trash : data.items
  const lang = getLang()
  const sorted = useMemo(() => {
    const { compare } = new Intl.Collator(lang)
    // Favourites lead only in the alphabetical list: by date, the date is what matters.
    return [...source].sort((a, b) => (sort === "name" ? Number(b.favorite) - Number(a.favorite) || compare(a.title, b.title) : b[sort] - a[sort]))
  }, [source, lang, sort])
  const shown = useMemo(() => (show === "all" ? null : new Set<Item>(audit(source)[show])), [source, show])
  const typed = useDeferredValue(query)
  const items = useMemo(() => sorted.filter((i) => inView(i, view) && (!shown || shown.has(i)) && matches(i, typed, data.tags)), [sorted, view, shown, typed, data.tags])
  const counts = useMemo(() => {
    const n = new Map<View, number>()
    const bump = (id: View) => n.set(id, (n.get(id) ?? 0) + 1)
    for (const i of data.items) {
      bump("all")
      bump(i.type)
      if (i.favorite) bump("favorite")
      for (const tag of i.tags) bump(`tag:${tag}`)
    }
    n.set("trash", data.trash.length)
    return n
  }, [data.items, data.trash])
  const [list, setList] = useState<HTMLUListElement | null>(null)
  const rows = useWindow(list, items.length, ROW)
  useEffect(() => {
    if (list) list.scrollTop = 0
  }, [list, view, typed, sort, show])
  useEffect(() => {
    if (!list) return
    list.dataset.fresh = ""
    const timer = setTimeout(() => delete list.dataset.fresh, 800)
    return () => {
      clearTimeout(timer)
      delete list.dataset.fresh
    }
  }, [list, view, sort, show])
  const current = source.find((i) => i.id === selected)
  const viewName = data.tags.find((tag) => view === `tag:${tag.id}`)?.name ?? t(NAV.find((n) => n.id === view)?.label ?? "allItems")
  const autoClear = data.settings.clearClipboard

  const put = (item: Item) =>
    session.mutate((d) => ({
      ...d,
      items: d.items.some((i) => i.id === item.id) ? d.items.map((i) => (i.id === item.id ? item : i)) : [...d.items, item],
    }))
  const toTrash = (item: Item) => {
    session.mutate((d) => ({ ...d, items: d.items.filter((i) => i.id !== item.id), trash: [{ ...item, deletedAt: Date.now() }, ...d.trash.filter((i) => i.id !== item.id)] }))
    setSelected(null)
    toast(t("movedToTrash"), { action: { label: t("undo"), onClick: () => recover(item) } })
  }
  const recover = ({ deletedAt: _, ...item }: Item) =>
    session.mutate((d) => ({ ...d, items: [...d.items.filter((i) => i.id !== item.id), item as Item], trash: d.trash.filter((i) => i.id !== item.id) }))
  const erase = (item: Item) => {
    session.mutate((d) => ({ ...d, trash: d.trash.filter((i) => i.id !== item.id) }))
    setSelected(null)
  }
  const open = (next: View) => {
    setView(next)
    setSelected(null)
  }
  const openItem = (id: string) => {
    setView("all")
    setShow("all")
    setQuery("")
    setSelected(id)
  }
  const viewTag = tagOf(view)
  const add = (type: ItemType) => setEditing({ item: newItem(type, viewTag ? [viewTag] : []), isNew: true })
  // In Cards the plus button makes a card, in Notes a note. Mixed lists offer a choice.
  const addHere = ADD.find((a) => a.type === view)
  const newTag = () => setTagEdit({ tag: makeTag("", data.tags), isNew: true })

  return (
    <div className="arrive dusk relative isolate flex h-dvh flex-col overflow-hidden md:flex-row md:gap-3 md:p-3">
      <VaultLight />
      <header className="flex items-center gap-3 px-4 pt-4 pb-1 md:hidden">
        <Logo />
        <span className="flex-1 font-semibold">Latch</span>
        <Button size="icon" variant="ghost" aria-label={t("lockVault")} onClick={lock}>
          <LockKeyhole />
        </Button>
      </header>
      <aside className="from-left panel hidden w-60 shrink-0 flex-col overflow-y-auto rounded-2xl p-3 md:flex">
        <div className="flex items-center gap-3 px-3 pt-3 pb-6">
          <Logo />
          <span className="font-semibold">Latch</span>
        </div>
        <nav aria-label="Main" className="relative min-h-0 flex-1 space-y-0.5 overflow-y-auto [scrollbar-width:thin]">
          <NavPill />
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => open(id)}
              aria-current={view === id ? "page" : undefined}
              className={cn(
                "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                view === id ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                id === "generator" && "mt-5",
              )}
            >
              <Icon className={cn("relative size-4 transition-[color,scale] duration-300 group-hover:scale-115", view === id && "scale-115 text-primary")} />
              <span className="relative flex-1 text-left">{t(label)}</span>
              {!TOOLS.has(id) && (
                <span key={counts.get(id) ?? 0} className="pop relative font-mono text-xs text-muted-foreground">
                  {counts.get(id) ?? 0}
                </span>
              )}
            </button>
          ))}
          <div className="flex items-center pt-5 pr-1 pb-1 pl-3 text-xs text-muted-foreground">
            <span className="flex-1">{t("tags")}</span>
            <Button size="icon-xs" variant="ghost" aria-label={t("newTag")} onClick={newTag}>
              <Plus />
            </Button>
          </div>
          {data.tags.map((tag) => {
            const id: View = `tag:${tag.id}`
            return (
              <div key={tag.id} className={cn("from-left group relative flex items-center rounded-xl transition-colors", view !== id && "hover:bg-accent/40")}>
                <button
                  onClick={() => open(id)}
                  aria-current={view === id ? "page" : undefined}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <TagDot tag={tag} className="mx-[3px] transition-transform duration-300 group-hover:scale-130" />
                  <span className="flex-1 truncate text-left">{tag.name}</span>
                </button>
                <button
                  onClick={() => setTagEdit({ tag, isNew: false })}
                  aria-label={`${t("editTag")}: ${tag.name}`}
                  className="mr-1.5 grid size-6 place-items-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-mono text-xs group-focus-within:hidden group-hover:hidden">{counts.get(id) ?? 0}</span>
                  <Pencil className="hidden size-3.5 group-focus-within:block group-hover:block" />
                </button>
              </div>
            )
          })}
        </nav>
        <div className="mt-4 space-y-3 rounded-xl bg-background/40 p-3">
          <SaveStatus state={state} />
          <Button variant="secondary" className="w-full" onClick={lock}>
            <LockKeyhole /> {t("lock")}
          </Button>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col md:gap-3">
        <SaveBanner session={session} state={state} />
        {TOOLS.has(view) ? (
          <main key={view} className="flex-1 overflow-y-auto md:rounded-2xl">
            {view === "home" && (
              <Overview data={data} onOpen={openItem} onView={open} onAdd={add} onNewTag={newTag} />
            )}
            {view === "generator" && (
              <Generator autoClear={autoClear} />
            )}
            {view === "health" && (
              <Health data={data} method={state.method} onOpen={openItem} onSettings={() => open("settings")} />
            )}
            {view === "settings" && <Settings session={session} state={state} data={data} />}
          </main>
        ) : (
          <div className="flex min-h-0 flex-1 md:gap-3">
            <section className={cn("flex w-full flex-col md:panel md:rounded-2xl lg:w-80 xl:w-96", current && "hidden lg:flex")}>
              <div className="hidden items-baseline justify-between gap-3 px-5 pt-5 md:flex">
                <h1 className="truncate text-lg font-semibold">{viewName}</h1>
                <span className="font-mono text-sm text-muted-foreground">{items.length}</span>
              </div>
              <div className="flex gap-2 p-4">
                <div className="relative flex-1">
                  <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input ref={search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchHint")} aria-label={t("search")} className="rounded-xl pl-9" />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="secondary" aria-label={t("sortFilter")} title={t("sortFilter")} className={cn(show !== "all" && "text-primary")}>
                      <ArrowDownUp />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-52 rounded-xl">
                    <DropdownMenuLabel className="text-xs text-muted-foreground">{t("sortBy")}</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={sort} onValueChange={(v) => setSort(v as Sort)}>
                      {Object.entries(SORTS).map(([id, label]) => (
                        <DropdownMenuRadioItem key={id} value={id}>
                          {t(label)}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs text-muted-foreground">{t("show")}</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={show} onValueChange={(v) => setShow(v as Show)}>
                      {Object.entries(SHOW).map(([id, label]) => (
                        <DropdownMenuRadioItem key={id} value={id}>
                          {t(label)}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                {inTrash ? null : addHere ? (
                  <Button size="icon" aria-label={t(addHere.label)} title={t(addHere.label)} onClick={() => add(addHere.type)}>
                    <Plus />
                  </Button>
                ) : (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon" aria-label={t("addItem")}>
                        <Plus />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-xl">
                      {ADD.map(({ type, label, icon: Icon }) => (
                        <DropdownMenuItem key={type} onSelect={() => add(type)}>
                          <Icon /> {t(label)}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
              <div className="flex gap-1.5 overflow-x-auto px-4 pb-3 md:hidden">
                {FILTERS.map(({ id, label }) => (
                  <button
                    key={id}
                    onClick={() => open(id)}
                    aria-pressed={view === id}
                    className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm", view === id ? "border-primary/40 bg-primary/20" : "text-muted-foreground")}
                  >
                    {t(label)}
                  </button>
                ))}
                {data.tags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => open(`tag:${tag.id}`)}
                    aria-pressed={viewTag === tag.id}
                    className={cn("flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm", viewTag === tag.id ? "border-primary/40 bg-primary/20" : "text-muted-foreground")}
                  >
                    <TagDot tag={tag} className="size-2" /> {tag.name}
                  </button>
                ))}
                <button onClick={newTag} aria-label={t("newTag")} className="grid size-8 shrink-0 place-items-center rounded-full border text-muted-foreground">
                  <Plus className="size-4" />
                </button>
              </div>
              {show !== "all" && (
                <button onClick={() => setShow("all")} aria-label={t("clearFilter")} className="mx-4 mb-3 flex items-center gap-2 self-start rounded-lg bg-primary/15 px-2.5 py-1 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {t("filterActive", { name: t(SHOW[show]).toLowerCase() })} <X className="size-3.5" />
                </button>
              )}
              {inTrash && data.trash.length > 0 && (
                <div className="flex items-center gap-3 px-5 pb-3 text-xs text-muted-foreground">
                  <span className="flex-1">{t("trashNote", { n: TRASH_DAYS })}</span>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="secondary">{t("emptyTrashNow")}</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="rounded-2xl bg-card">
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t("emptyTrashNow")}</AlertDialogTitle>
                        <AlertDialogDescription>{t("deleteForeverText")}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() => {
                            session.mutate((d) => ({ ...d, trash: [] }))
                            setSelected(null)
                          }}
                        >
                          {t("deleteForever")}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
              <ul ref={setList} className="rows flex-1 overflow-y-auto px-2 pb-4">
                <li aria-hidden="true" style={{ height: rows.before }} />
                {items.slice(rows.first, rows.last).map((item) => (
                  <Row key={item.id} item={item} tags={data.tags} active={selected === item.id} onSelect={setSelected} />
                ))}
                <li aria-hidden="true" style={{ height: rows.after }} />
                {!items.length && (
                  <li className="rise px-3 py-12 text-center text-sm leading-relaxed text-muted-foreground">
                    {query || show !== "all" ? t("nothingFound") : t(EMPTY[view] ?? "emptyTag")}
                    {!query && show === "all" && view !== "favorite" && !inTrash && (
                      <div className="mt-4 flex flex-col items-center gap-2">
                        {(addHere ? [addHere] : ADD).map(({ type, label, icon: Icon }) => (
                          <Button key={type} size="sm" variant={addHere ? "default" : "secondary"} className="rounded-xl" onClick={() => add(type)}>
                            <Icon /> {t(label)}
                          </Button>
                        ))}
                        {(view === "all" || view === "login") && (
                          <Button size="sm" variant="link" onClick={() => open("settings")}>
                            {t("orImport")}
                          </Button>
                        )}
                      </div>
                    )}
                  </li>
                )}
              </ul>
            </section>
            <main className={cn("flex-1 overflow-y-auto md:panel md:rounded-2xl", !current && "hidden lg:block")}>
              {current ? (
                <ItemDetail
                  key={current.id}
                  item={current}
                  tags={data.tags}
                  autoClear={autoClear}
                  onBack={() => setSelected(null)}
                  onEdit={() => setEditing({ item: current, isNew: false })}
                  onFavorite={() => put({ ...current, favorite: !current.favorite })}
                  onDelete={() => (inTrash ? erase(current) : toTrash(current))}
                  onRecover={() => {
                    recover(current)
                    setSelected(null)
                    toast.success(t("restored"))
                  }}
                  onRestoreVersion={(was) => {
                    put(recordChange(current, { ...current, ...was } as Item))
                    toast.success(t("restored"))
                  }}
                />
              ) : (
                <div className="text-muted-foreground grid h-full place-items-center">
                  <div className="text-center">
                    <KeyRound className="pop mx-auto mb-4 size-7 opacity-60" />
                    {t("selectItem")}
                  </div>
                </div>
              )}
            </main>
          </div>
        )}
      </div>

      <nav aria-label="Main" className="relative flex border-t bg-card/80 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden">
        <span
          aria-hidden="true"
          className="absolute top-0 left-2 h-0.5 w-[calc((100%-1rem)/5)] transition-transform duration-300 ease-out"
          style={{ transform: `translateX(${Math.max(TABS.findIndex((tab) => tab.id === view), TOOLS.has(view) ? 0 : 1) * 100}%)` }}
        >
          <span className="mx-auto block h-full w-8 rounded-full bg-primary" />
        </span>
        {TABS.map(({ id, label }) => {
          const Icon = NAV.find((n) => n.id === id)!.icon
          const active = view === id || (id === "all" && !TOOLS.has(view))
          return (
            <button
              key={id}
              onClick={() => open(id)}
              aria-current={active ? "page" : undefined}
              className={cn("flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px]", active ? "text-primary" : "text-muted-foreground")}
            >
              <Icon className={cn("size-5 transition-transform duration-300", active && "scale-110")} />
              <span className="max-w-full truncate">{t(label)}</span>
            </button>
          )
        })}
      </nav>

      {editing && (
        <ItemDialog
          {...editing}
          tags={data.tags}
          onClose={() => setEditing(null)}
          onSave={(item, newTags) => {
            if (newTags.length) session.mutate((d) => ({ ...d, tags: [...d.tags, ...newTags] }))
            put(editing.isNew ? item : recordChange(editing.item, item))
            setShow("all")
            setView((v) => (TOOLS.has(v) || !inView(item, v) ? (isType(v) ? item.type : "all") : v))
            setQuery("")
            setSelected(item.id)
            setEditing(null)
          }}
        />
      )}
      {tagEdit && (
        <TagDialog
          {...tagEdit}
          onClose={() => setTagEdit(null)}
          onSave={(tag) => {
            session.mutate((d) => ({ ...d, tags: tagEdit.isNew ? [...d.tags, tag] : d.tags.map((x) => (x.id === tag.id ? tag : x)) }))
            setTagEdit(null)
          }}
          onDelete={() => {
            const { id } = tagEdit.tag
            session.mutate((d) => ({
              ...d,
              tags: d.tags.filter((x) => x.id !== id),
              items: d.items.map((i) => (i.tags.includes(id) ? { ...i, tags: i.tags.filter((x) => x !== id) } : i)),
            }))
            if (viewTag === id) open("all")
            setTagEdit(null)
          }}
        />
      )}
    </div>
  )
}

function SaveStatus({ state }: { state: SessionState }) {
  const text = state.problem || (state.manual && state.dirty) ? t("notSaved") : state.dirty ? t("saving") : t("savedToFile")
  return (
    <div className="text-xs" role="status">
      <div className="truncate font-mono" title={state.fileName}>
        {state.fileName}
      </div>
      <div key={text} className={cn("unblur mt-1 flex items-center gap-1.5", state.dirty ? "text-warn" : "text-muted-foreground")}>
        {state.dirty ? <RefreshCw className="size-3" /> : <Check className="draw text-good size-3" />}
        {text}
      </div>
    </div>
  )
}

const PROBLEMS = { conflict: "probConflict", permission: "probPermission", missing: "probMissing", toobig: "probTooBig", unknown: "probUnknown" } as const

function SaveBanner({ session, state }: { session: VaultSession; state: SessionState }) {
  const run = async (fn: () => Promise<void>) => {
    try {
      await fn()
    } catch (e) {
      if (!isAbort(e)) toast.error(t("errSave"))
    }
  }
  if (!state.problem && !(state.manual && state.dirty)) return null
  return (
    <div role="alert" className="rise bg-warn/10 text-warn flex flex-wrap items-center gap-3 border border-warn/20 px-4 py-3 text-sm md:rounded-xl">
      <TriangleAlert className="size-4 shrink-0" />
      <span className="min-w-52 flex-1">
        {t(state.problem ? PROBLEMS[state.problem] : "probManual")}
      </span>
      {!state.problem && (
        <Button size="sm" onClick={() => run(() => session.downloadCopy())}>
          <Download /> {t("downloadVault")}
        </Button>
      )}
      {state.problem === "conflict" && (
        <>
          <Button size="sm" variant="secondary" onClick={() => run(() => session.reloadFromDisk())}>
            {t("useFile")}
          </Button>
          <Button size="sm" onClick={() => run(() => session.save(true))}>
            {t("keepMine")}
          </Button>
        </>
      )}
      {state.problem && state.problem !== "conflict" && (
        <>
          <Button size="sm" variant="secondary" onClick={() => run(() => session.moveTo())}>
            {t("saveElsewhere")}
          </Button>
          <Button size="sm" onClick={() => run(() => session.retry())}>
            {t("retry")}
          </Button>
        </>
      )}
    </div>
  )
}
