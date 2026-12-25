import { Check, ChevronRight, Copy, CreditCard, KeyRound, Plus, RefreshCw, ShieldCheck, StickyNote, X, type LucideIcon } from "lucide-react"
import { useState } from "react"
import { Dial } from "@/components/dial"
import { ItemIcon } from "@/components/item-icon"
import SpotlightCard from "@/components/SpotlightCard"
import { Button } from "@/components/ui/button"
import { NumberTicker } from "@/components/ui/number-ticker"
import { CHECKS, lastResults, runChecks } from "@/lib/checks"
import { copy } from "@/lib/clipboard"
import { audit } from "@/lib/password"
import { cn } from "@/lib/utils"
import { subtitle, type Item, type ItemType } from "@/lib/vault"

const TILES: { type: ItemType; label: string; icon: LucideIcon; color: string }[] = [
  { type: "login", label: "Logins", icon: KeyRound, color: "#ff9468" },
  { type: "card", label: "Cards", icon: CreditCard, color: "#ee7fa6" },
  { type: "note", label: "Notes", icon: StickyNote, color: "#a99bf5" },
]
const surface = { "--spotlight-card-surface": "#ffffff08" } as React.CSSProperties

export function Overview({ items, autoClear, onOpen, onType, onAdd, onHealth, onImport }: {
  items: Item[]
  autoClear: boolean
  onOpen: (id: string) => void
  onType: (type: ItemType) => void
  onAdd: () => void
  onHealth: () => void
  onImport: () => void
}) {
  const report = audit(items)
  const problems = [...new Set([...report.weak, ...report.reused])].length
  const recent = [...items].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5)

  return (
    <div className="mx-auto max-w-5xl animate-in space-y-4 p-4 duration-500 fade-in slide-in-from-bottom-3 sm:p-6">
      <section className="flex flex-col items-center gap-6 px-2 py-4 sm:flex-row sm:gap-9 sm:py-6">
        <Dial progress={report.total ? Math.round(report.score / 20) : 0} className="w-44 shrink-0 sm:w-52">
          <span className="font-display text-2xl font-medium">
            {report.total ? <NumberTicker value={report.score} className="text-foreground dark:text-foreground" /> : <KeyRound className="size-7 text-muted-foreground" />}
          </span>
        </Dial>
        <div className="flex-1 text-center sm:text-left">
          <h1 className="font-display text-2xl leading-tight font-medium tracking-tight sm:text-3xl">
            {!report.total ? "Your vault is ready" : problems ? "A few passwords need work" : "Your passwords look good"}
          </h1>
          <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">
            {!report.total
              ? "Add your first login, or bring in the passwords saved in your browser."
              : problems
                ? `${report.score}% are strong and unique. ${problems} ${problems === 1 ? "is" : "are"} weak or used more than once.`
                : "All of them are strong, and none is used twice."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button onClick={onAdd}>
              <Plus /> Add a login
            </Button>
            {problems > 0 && (
              <Button variant="secondary" onClick={onHealth}>
                See what to fix
              </Button>
            )}
            {!items.length && (
              <Button variant="secondary" onClick={onImport}>
                Import from a browser
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {TILES.map(({ type, label, icon: Icon, color }) => (
          <button key={type} onClick={() => onType(type)} className="rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <SpotlightCard className="h-full !rounded-2xl !p-4 sm:!p-5" spotlightColor={color} intensity={0.22} style={surface}>
              <Icon className="size-5" style={{ color }} />
              <div className="mt-4 font-display text-2xl font-medium sm:text-3xl">
                <NumberTicker value={items.filter((i) => i.type === type).length} className="text-foreground dark:text-foreground" />
              </div>
              <div className="text-sm text-muted-foreground">{label}</div>
            </SpotlightCard>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <section className="panel rounded-2xl p-3">
          <h2 className="px-2 pt-2 pb-3 font-medium">Recently changed</h2>
          {!recent.length && <p className="px-2 pb-4 text-sm text-muted-foreground">Nothing here yet</p>}
          <ul>
            {recent.map((item) => (
              <li key={item.id} className="flex items-center rounded-xl transition-colors hover:bg-accent/60">
                <button onClick={() => onOpen(item.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <ItemIcon item={item} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item.title}</span>
                    <span className="block truncate text-sm text-muted-foreground">{subtitle(item)}</span>
                  </span>
                  {item.type !== "login" && <ChevronRight className="mr-2 size-4 text-muted-foreground" />}
                </button>
                {item.type === "login" && item.password && (
                  <Button size="icon" variant="ghost" className="mr-1" aria-label={`Copy password for ${item.title}`} onClick={() => copy(item.password, "Password", autoClear)}>
                    <Copy />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
        <Privacy />
      </div>
    </div>
  )
}

/** The same live checks that run on entry, with the option to repeat them. */
function Privacy() {
  const [results, setResults] = useState(lastResults)
  const [running, setRunning] = useState(false)
  const again = async () => {
    setRunning(true)
    await runChecks(250, setResults)
    setRunning(false)
  }
  return (
    <section className="panel flex flex-col rounded-2xl p-5">
      <h2 className="flex items-center gap-2 font-medium">
        <ShieldCheck className="size-5 text-good" /> Only on this computer
      </h2>
      <ul className="mt-4 flex-1 space-y-2.5 text-sm">
        {CHECKS.map(({ id, label }) => (
          <li key={id} className="flex items-center gap-2.5">
            {results[id] ? (
              <Check className="size-4 shrink-0 text-good" />
            ) : results[id] === false ? (
              <X className="size-4 shrink-0 text-[#ff8b9a]" />
            ) : (
              <span className="mx-1 size-2 shrink-0 animate-pulse rounded-full bg-muted-foreground" />
            )}
            {label}
          </li>
        ))}
      </ul>
      <Button variant="secondary" size="sm" className="mt-5 self-start" disabled={running} onClick={again}>
        <RefreshCw className={cn(running && "animate-spin")} /> Check again
      </Button>
    </section>
  )
}
