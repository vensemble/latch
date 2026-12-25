import { Check, ChevronRight, Copy, CreditCard, KeyRound, Plus, RefreshCw, ShieldCheck, StickyNote, X, type LucideIcon } from "lucide-react"
import { motion } from "motion/react"
import { useMemo, useState, type ReactNode } from "react"
import { CardArt } from "@/components/card-art"
import { Dial } from "@/components/dial"
import { Hero, HeroTitle } from "@/components/hero"
import { ItemIcon } from "@/components/item-icon"
import SpotlightCard from "@/components/SpotlightCard"
import { TagDot } from "@/components/tags"
import { Button } from "@/components/ui/button"
import { NumberTicker } from "@/components/ui/number-ticker"
import { CHECKS, lastResults, runChecks } from "@/lib/checks"
import { copy } from "@/lib/clipboard"
import { t, type Key } from "@/lib/i18n"
import { audit } from "@/lib/password"
import { cn } from "@/lib/utils"
import { subtitle, type CardItem, type ItemType, type VaultData } from "@/lib/vault"

const TILES: { type: ItemType; label: Key; add: Key; icon: LucideIcon; color: string }[] = [
  { type: "login", label: "logins", add: "addLogin", icon: KeyRound, color: "#ff9468" },
  { type: "card", label: "cards", add: "addCard", icon: CreditCard, color: "#f0709a" },
  { type: "note", label: "notes", add: "addNote", icon: StickyNote, color: "#a99bf5" },
]

const Rise = ({ i, className, children }: { i: number; className?: string; children: ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 22 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: i * 0.06, type: "spring", stiffness: 140, damping: 20 }}
    className={className}
  >
    {children}
  </motion.div>
)

export function Overview({ data, onOpen, onView, onAdd, onNewTag }: {
  data: VaultData
  onOpen: (id: string) => void
  onView: (view: ItemType | "health" | "settings" | `tag:${string}`) => void
  onAdd: (type: ItemType) => void
  onNewTag: () => void
}) {
  const { items, tags } = data
  const autoClear = data.settings.clearClipboard
  const report = useMemo(() => audit(items), [items])
  const problems = new Set([...report.weak, ...report.reused]).size
  const recent = useMemo(() => [...items].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5), [items])
  const cards = items.filter((i): i is CardItem => i.type === "card").sort((a, b) => Number(b.favorite) - Number(a.favorite)).slice(0, 3)

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-6 gap-3 p-3 sm:gap-4 sm:p-5">
      <Rise i={0} className="col-span-6 xl:col-span-4">
        <Hero className="flex h-full flex-col items-center gap-6 sm:flex-row sm:gap-8">
          <Dial tilt progress={report.total ? Math.round(report.score / 20) : 0} className="w-44 shrink-0 sm:w-52">
            <span className="font-display text-2xl font-medium">
              {report.total ? <NumberTicker value={report.score} className="text-foreground dark:text-foreground" /> : <KeyRound className="size-7 text-muted-foreground" />}
            </span>
          </Dial>
          <div className="relative flex-1 text-center sm:text-left">
            <HeroTitle>
              {t(!report.total ? "readyTitle" : problems ? "weakTitle" : "goodTitle")}
            </HeroTitle>
            <p className="mt-3 leading-relaxed text-pretty text-foreground/85">
              {!report.total ? t("readyText") : problems ? t("problemsText", { n: report.score, count: problems }) : t("goodText")}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
              <Button className="rounded-xl bg-white text-[#2a1330] hover:bg-white/90" onClick={() => onAdd("login")}>
                <Plus /> {t("addLogin")}
              </Button>
              {problems > 0 && (
                <Button variant="secondary" className="rounded-xl bg-white/15 hover:bg-white/25" onClick={() => onView("health")}>
                  {t("seeProblems")}
                </Button>
              )}
              {!items.length && (
                <Button variant="secondary" className="rounded-xl bg-white/15 hover:bg-white/25" onClick={() => onView("settings")}>
                  {t("importBrowser")}
                </Button>
              )}
            </div>
          </div>
        </Hero>
      </Rise>

      <Rise i={1} className="col-span-6 xl:col-span-2">
        <section className="panel flex h-full min-h-64 flex-col overflow-hidden rounded-3xl p-5">
          <div className="flex items-center">
            <h2 className="flex-1 font-medium">{t("wallet")}</h2>
            <Button size="icon-sm" variant="ghost" aria-label={t("addCard")} onClick={() => onAdd("card")}>
              <Plus />
            </Button>
          </div>
          {cards.length ? (
            <div className="relative mx-auto mt-3 w-full max-w-72 flex-1" style={{ minHeight: 184 + (cards.length - 1) * 44 }}>
              {cards.map((card, i) => (
                <button
                  key={card.id}
                  onClick={() => onOpen(card.id)}
                  aria-label={card.title}
                  className="absolute inset-x-0 rounded-3xl transition-transform duration-300 outline-none hover:-translate-y-2 focus-visible:ring-2 focus-visible:ring-ring"
                  style={{ top: i * 44, zIndex: i }}
                >
                  <CardArt card={card} />
                </button>
              ))}
            </div>
          ) : (
            <button onClick={() => onAdd("card")} className="mt-3 grid flex-1 place-items-center rounded-2xl border border-dashed p-6 text-center text-sm leading-relaxed text-muted-foreground transition-colors outline-none hover:border-primary/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <span>
                <CreditCard className="mx-auto mb-3 size-7 text-rose" />
                {t("walletEmpty")}
              </span>
            </button>
          )}
        </section>
      </Rise>

      {TILES.map(({ type, label, add, icon: Icon, color }, i) => (
        <Rise key={type} i={i + 2} className="col-span-2">
          <SpotlightCard className="h-full !rounded-3xl !p-0" spotlightColor={color} intensity={0.25} style={{ "--spotlight-card-surface": `${color}1a` } as React.CSSProperties}>
            <button onClick={() => onView(type)} style={{ background: `linear-gradient(150deg, ${color}40, transparent)` }} className="w-full rounded-3xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5">
              <span className="grid size-10 place-items-center rounded-xl" style={{ background: `${color}2e`, color }}>
                <Icon className="size-5" />
              </span>
              <span className="mt-4 block font-display text-2xl font-medium sm:text-3xl">
                <NumberTicker value={items.filter((item) => item.type === type).length} className="text-foreground dark:text-foreground" />
              </span>
              <span className="block truncate text-sm text-foreground/70">{t(label)}</span>
            </button>
            <Button size="icon-sm" variant="ghost" className="absolute top-3 right-3 hidden sm:inline-flex" aria-label={t(add)} onClick={() => onAdd(type)}>
              <Plus />
            </Button>
          </SpotlightCard>
        </Rise>
      ))}

      <Rise i={5} className="col-span-6 lg:col-span-4">
        <section className="panel h-full rounded-3xl p-3">
          <h2 className="px-2 pt-2 pb-3 font-medium">{t("recent")}</h2>
          {!recent.length && <p className="px-2 pb-4 text-sm text-muted-foreground">{t("emptyAll")}</p>}
          <ul>
            {recent.map((item) => (
              <li key={item.id} className="flex items-center rounded-2xl transition-colors hover:bg-accent/60">
                <button onClick={() => onOpen(item.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <ItemIcon item={item} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item.title}</span>
                    <span className="block truncate text-sm text-muted-foreground">{subtitle(item)}</span>
                  </span>
                  <span className="flex gap-1 pr-1">
                    {tags.filter((tag) => item.tags.includes(tag.id)).slice(0, 4).map((tag) => <TagDot key={tag.id} tag={tag} />)}
                  </span>
                  {item.type !== "login" && <ChevronRight className="mr-3 size-4 text-muted-foreground" />}
                </button>
                {item.type === "login" && item.password && (
                  <Button size="icon" variant="ghost" className="mr-1" aria-label={t("copyPasswordFor", { title: item.title })} onClick={() => copy(item.password, t("password"), autoClear)}>
                    <Copy />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </Rise>

      <Rise i={6} className="col-span-6 flex flex-col gap-3 sm:gap-4 lg:col-span-2">
        <section className="panel rounded-3xl p-5">
          <div className="flex items-center">
            <h2 className="flex-1 font-medium">{t("tags")}</h2>
            <Button size="icon-sm" variant="ghost" aria-label={t("newTag")} onClick={onNewTag}>
              <Plus />
            </Button>
          </div>
          {tags.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button key={tag.id} onClick={() => onView(`tag:${tag.id}`)} className="flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                  <TagDot tag={tag} />
                  <span className="truncate">{tag.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{items.filter((i) => i.tags.includes(tag.id)).length}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("tagsEmpty")}</p>
          )}
        </section>
        <Privacy />
      </Rise>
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
    <section className="panel flex flex-1 flex-col rounded-3xl p-5">
      <h2 className="flex items-center gap-2 font-medium">
        <ShieldCheck className="size-5 text-good" />
        <span className="flex-1">{t("privacyTitle")}</span>
        <Button variant="ghost" size="icon-sm" aria-label={t("checkAgain")} title={t("checkAgain")} disabled={running} onClick={again}>
          <RefreshCw className={cn(running && "animate-spin")} />
        </Button>
      </h2>
      <ul className="mt-3 space-y-2.5 text-sm">
        {CHECKS.map(({ id, label }) => (
          <li key={id} className="flex items-start gap-2.5">
            {results[id] ? (
              <Check className="mt-0.5 size-4 shrink-0 text-good" />
            ) : results[id] === false ? (
              <X className="mt-0.5 size-4 shrink-0 text-[#ff8b9a]" />
            ) : (
              <span className="mx-1 mt-1.5 size-2 shrink-0 animate-pulse rounded-full bg-muted-foreground" />
            )}
            {t(label)}
          </li>
        ))}
      </ul>
    </section>
  )
}
