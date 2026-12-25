import {
  Check, CreditCard, House, Download, KeyRound, Layers, LockKeyhole, Plus, RefreshCw, Search, Settings as Cog,
  ShieldCheck, Sparkles, Star, StickyNote, TriangleAlert, type LucideIcon,
} from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Dial } from "@/components/dial"
import { Generator } from "@/components/generator"
import { Health } from "@/components/health"
import { ItemDetail } from "@/components/item-detail"
import { ItemDialog } from "@/components/item-dialog"
import { ItemIcon } from "@/components/item-icon"
import { Logo } from "@/components/logo"
import { Overview } from "@/components/overview"
import { Settings } from "@/components/settings"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { useAutoLock } from "@/hooks/use-auto-lock"
import { clearClipboardNow } from "@/lib/clipboard"
import { isAbort } from "@/lib/file"
import type { SessionState, VaultSession } from "@/lib/session"
import { cn } from "@/lib/utils"
import { matches, newItem, subtitle, type Item, type ItemType, type VaultData } from "@/lib/vault"

type View = "home" | "all" | "favorite" | ItemType | "generator" | "health" | "settings"

const NAV: { id: View; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "Overview", icon: House },
  { id: "all", label: "All items", icon: Layers },
  { id: "favorite", label: "Favorites", icon: Star },
  { id: "login", label: "Logins", icon: KeyRound },
  { id: "card", label: "Cards", icon: CreditCard },
  { id: "note", label: "Notes", icon: StickyNote },
  { id: "generator", label: "Generator", icon: Sparkles },
  { id: "health", label: "Health", icon: ShieldCheck },
  { id: "settings", label: "Settings", icon: Cog },
]
const TOOLS = new Set<View>(["home", "generator", "health", "settings"])
const FILTERS = NAV.filter((n) => !TOOLS.has(n.id))
const TABS: { id: View; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "all", label: "Items" },
  { id: "generator", label: "Generate" },
  { id: "health", label: "Health" },
  { id: "settings", label: "Settings" },
]
const inView = (item: Item, view: View) => view === "all" || (view === "favorite" ? item.favorite : item.type === view)

export function VaultScreen({ session, state, data }: { session: VaultSession; state: SessionState; data: VaultData }) {
  const [view, setView] = useState<View>("home")
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ item: Item; isNew: boolean } | null>(null)
  const search = useRef<HTMLInputElement>(null)

  const lock = useCallback(() => {
    void clearClipboardNow()
    void session.lock()
  }, [session])
  useAutoLock(data.settings.autoLockMinutes, lock)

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

  const items = data.items
    .filter((i) => inView(i, view) && matches(i, query))
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.title.localeCompare(b.title))
  const current = data.items.find((i) => i.id === selected)
  const autoClear = data.settings.clearClipboard

  const put = (item: Item) =>
    session.mutate((d) => ({
      ...d,
      items: d.items.some((i) => i.id === item.id) ? d.items.map((i) => (i.id === item.id ? item : i)) : [...d.items, item],
    }))
  const open = (next: View) => {
    setView(next)
    setSelected(null)
  }
  const openItem = (id: string) => {
    setView("all")
    setQuery("")
    setSelected(id)
  }
  const add = (type: ItemType) => setEditing({ item: newItem(type), isNew: true })

  return (
    <div className="dusk flex h-dvh flex-col md:flex-row md:gap-3 md:p-3">
      <header className="flex items-center gap-3 px-4 pt-4 pb-1 md:hidden">
        <Logo />
        <span className="flex-1 font-display font-medium">Latch</span>
        <Button size="icon" variant="ghost" aria-label="Lock vault" onClick={lock}>
          <LockKeyhole />
        </Button>
      </header>
      <aside className="panel hidden w-60 shrink-0 flex-col overflow-y-auto rounded-3xl p-3 md:flex">
        <div className="flex items-center gap-3 px-3 pt-3 pb-6">
          <Logo />
          <span className="font-display font-medium">Latch</span>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => open(id)}
              aria-current={view === id ? "page" : undefined}
              className={cn(
                "relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                view === id ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                id === "generator" && "mt-6",
              )}
            >
              {view === id && (
                <motion.span
                  layoutId="nav"
                  className="absolute inset-0 rounded-xl border border-primary/25 bg-linear-to-r from-primary/25 to-rose/10"
                  transition={{ type: "spring", duration: 0.45, bounce: 0.18 }}
                />
              )}
              <Icon className={cn("relative size-4", view === id && "text-primary")} />
              <span className="relative flex-1 text-left">{label}</span>
              {!TOOLS.has(id) && (
                <span className="relative font-mono text-xs text-muted-foreground">{data.items.filter((i) => inView(i, id)).length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="mt-4 space-y-3 rounded-2xl bg-background/40 p-3">
          <SaveStatus state={state} />
          <Button variant="secondary" className="w-full" onClick={lock}>
            <LockKeyhole /> Lock
          </Button>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col md:gap-3">
        <SaveBanner session={session} state={state} />
        {TOOLS.has(view) ? (
          <main key={view} className="flex-1 overflow-y-auto md:panel md:rounded-3xl">
            {view === "home" && (
              <Overview
                items={data.items}
                autoClear={autoClear}
                onOpen={openItem}
                onType={open}
                onAdd={() => add("login")}
                onHealth={() => open("health")}
                onImport={() => open("settings")}
              />
            )}
            {view === "generator" && (
              <div className="animate-in fade-in slide-in-from-bottom-3 mx-auto max-w-lg space-y-6 p-5 duration-500 sm:p-8">
                <h2 className="font-display text-2xl font-medium tracking-tight">Password generator</h2>
                <Generator autoClear={autoClear} />
              </div>
            )}
            {view === "health" && (
              <Health items={data.items} onOpen={openItem} />
            )}
            {view === "settings" && <Settings session={session} state={state} data={data} />}
          </main>
        ) : (
          <div className="flex min-h-0 flex-1 md:gap-3">
            <section className={cn("flex w-full flex-col md:panel md:w-80 md:rounded-3xl lg:w-96", current && "hidden md:flex")}>
              <div className="flex gap-2 p-4">
                <div className="relative flex-1">
                  <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input ref={search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search, Ctrl+K" aria-label="Search" className="rounded-xl pl-9" />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon" aria-label="Add item">
                      <Plus />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => add("login")}>
                      <KeyRound /> Login
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => add("card")}>
                      <CreditCard /> Card
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => add("note")}>
                      <StickyNote /> Note
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="flex gap-1.5 overflow-x-auto px-4 pb-3 md:hidden">
                {FILTERS.map(({ id, label }) => (
                  <button
                    key={id}
                    onClick={() => open(id)}
                    aria-pressed={view === id}
                    className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm", view === id ? "border-primary/40 bg-primary/20" : "text-muted-foreground")}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <ul className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.li key={item.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                      <button
                        onClick={() => setSelected(item.id)}
                        aria-current={selected === item.id || undefined}
                        className={cn(
                          "focus-visible:ring-ring flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors outline-none focus-visible:ring-2",
                          selected === item.id ? "bg-linear-to-r from-primary/20 to-rose/10" : "hover:bg-accent/50",
                        )}
                      >
                        <ItemIcon item={item} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{item.title}</span>
                          <span className="text-muted-foreground block truncate text-sm">{subtitle(item)}</span>
                        </span>
                        {item.favorite && <Star className="fill-primary text-primary size-3.5 shrink-0" aria-label="Favorite" />}
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
                {!items.length && (
                  <li className="text-muted-foreground px-3 py-10 text-center text-sm leading-relaxed">
                    {query ? "Nothing found" : "Nothing here yet"}
                    {!data.items.length && (
                      <div className="mt-4 flex flex-col items-center gap-2">
                        <Button size="sm" onClick={() => add("login")}>
                          <Plus /> Add your first login
                        </Button>
                        <Button size="sm" variant="link" onClick={() => open("settings")}>
                          or import from a browser
                        </Button>
                      </div>
                    )}
                  </li>
                )}
              </ul>
            </section>
            <main className={cn("flex-1 overflow-y-auto md:panel md:rounded-3xl", !current && "hidden md:block")}>
              {current ? (
                <ItemDetail
                  key={current.id}
                  item={current}
                  autoClear={autoClear}
                  onBack={() => setSelected(null)}
                  onEdit={() => setEditing({ item: current, isNew: false })}
                  onFavorite={() => put({ ...current, favorite: !current.favorite })}
                  onDelete={() => {
                    session.mutate((d) => ({ ...d, items: d.items.filter((i) => i.id !== current.id) }))
                    setSelected(null)
                    toast("Item deleted", { action: { label: "Undo", onClick: () => put(current) } })
                  }}
                />
              ) : (
                <div className="text-muted-foreground grid h-full place-items-center">
                  <div className="text-center">
                    <Dial progress={0} className="mx-auto mb-5 w-44 opacity-70">
                      <KeyRound className="size-6" />
                    </Dial>
                    Select an item on the left
                  </div>
                </div>
              )}
            </main>
          </div>
        )}
      </div>

      <nav aria-label="Main" className="flex border-t bg-card/80 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden">
        {TABS.map(({ id, label }) => {
          const Icon = NAV.find((n) => n.id === id)!.icon
          const active = view === id || (id === "all" && !TOOLS.has(view))
          return (
            <button
              key={id}
              onClick={() => open(id)}
              aria-current={active ? "page" : undefined}
              className={cn("flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px]", active ? "text-primary" : "text-muted-foreground")}
            >
              <Icon className="size-5" />
              {label}
            </button>
          )
        })}
      </nav>

      {editing && (
        <ItemDialog
          {...editing}
          onClose={() => setEditing(null)}
          onSave={(item) => {
            put(item)
            if (editing.isNew) {
              setView((v) => (inView(item, v) ? v : "all"))
              setQuery("")
            }
            setSelected(item.id)
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}

function SaveStatus({ state }: { state: SessionState }) {
  const text = state.problem || (state.manual && state.dirty) ? "Not saved" : state.dirty ? "Saving" : "Saved to file"
  return (
    <div className="text-xs" role="status">
      <div className="truncate font-mono" title={state.fileName}>
        {state.fileName}
      </div>
      <div className={cn("mt-1 flex items-center gap-1.5", state.dirty ? "text-warn" : "text-muted-foreground")}>
        {state.dirty ? <RefreshCw className="size-3" /> : <Check className="text-good size-3" />}
        {text}
      </div>
    </div>
  )
}

const PROBLEMS = {
  conflict: "The vault file was changed in another window or app. Which version should be kept?",
  permission: "The browser revoked access to the file. Your changes aren't saved yet.",
  missing: "Vault file not found: it was moved or deleted. Your changes aren't saved yet.",
  unknown: "Couldn't write the file. Check that the drive is connected and has free space.",
}

function SaveBanner({ session, state }: { session: VaultSession; state: SessionState }) {
  const run = async (fn: () => Promise<void>) => {
    try {
      await fn()
    } catch (e) {
      if (!isAbort(e)) toast.error("Couldn't save")
    }
  }
  if (!state.problem && !(state.manual && state.dirty)) return null
  return (
    <div role="alert" className="bg-warn/10 text-warn flex flex-wrap items-center gap-3 border border-warn/20 px-4 py-3 text-sm md:rounded-2xl">
      <TriangleAlert className="size-4 shrink-0" />
      <span className="min-w-52 flex-1">
        {state.problem ? PROBLEMS[state.problem] : "You have changes. Download the vault and replace the old file with it."}
      </span>
      {!state.problem && (
        <Button size="sm" onClick={() => run(() => session.downloadCopy())}>
          <Download /> Download vault
        </Button>
      )}
      {state.problem === "conflict" && (
        <>
          <Button size="sm" variant="secondary" onClick={() => run(() => session.reloadFromDisk())}>
            Use the file's
          </Button>
          <Button size="sm" onClick={() => run(() => session.save(true))}>
            Keep mine
          </Button>
        </>
      )}
      {state.problem && state.problem !== "conflict" && (
        <>
          <Button size="sm" variant="secondary" onClick={() => run(() => session.moveTo())}>
            Save elsewhere
          </Button>
          <Button size="sm" onClick={() => run(() => session.retry())}>
            Retry
          </Button>
        </>
      )}
    </div>
  )
}
