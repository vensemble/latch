import { Check, ChevronRight, CreditCard, KeyRound, Plus, RefreshCw, ShieldCheck, StickyNote, X, type LucideIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { CopyButton } from "@/components/copy-button"
import { CountUp } from "@/components/count-up"
import { Busy } from "@/components/busy"
import { CardArt } from "@/components/card-art"
import { Dial } from "@/components/dial"
import { Hero, HeroTitle, PageHeader } from "@/components/hero"
import { ItemIcon } from "@/components/item-icon"
import { TagDot } from "@/components/tags"
import { Button } from "@/components/ui/button"
import { CHECKS, lastResults, runChecks } from "@/lib/checks"
import { t, type Key } from "@/lib/i18n"
import { audit } from "@/lib/password"
import { subtitle, type CardItem, type ItemType, type VaultData } from "@/lib/vault"

const TILES: { type: ItemType; label: Key; add: Key; icon: LucideIcon }[] = [
  { type: "login", label: "logins", add: "addLogin", icon: KeyRound },
  { type: "card", label: "cards", add: "addCard", icon: CreditCard },
  { type: "note", label: "notes", add: "addNote", icon: StickyNote },
]

export function Overview({ data, onOpen, onView, onAdd, onNewTag }: {
  data: VaultData
  onOpen: (id: string) => void
  onView: (view: ItemType | "health" | "settings" | `tag:${string}`) => void
  onAdd: (type: ItemType) => void
  onNewTag: () => void
}) {
  const { items, tags } = data
  const report = useMemo(() => audit(items), [items])
  const problems = useMemo(() => new Set([...report.weak, ...report.reused]).size, [report])
  const recent = useMemo(() => [...items].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6), [items])
  const cards = useMemo(
    () => items.filter((i): i is CardItem => i.type === "card").sort((a, b) => Number(b.favorite) - Number(a.favorite)).slice(0, 3),
    [items],
  )
  const counts = useMemo(() => {
    const n = new Map<string, number>()
    for (const i of items) for (const key of [i.type, ...i.tags]) n.set(key, (n.get(key) ?? 0) + 1)
    return n
  }, [items])

  return (
    <div className="page mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
      <PageHeader title={t("overview")} text={t("itemsCount", { count: items.length })}>
        <Button onClick={() => onAdd("login")}>
          <Plus /> {t("addLogin")}
        </Button>
      </PageHeader>
      <div className="stagger grid grid-cols-6 gap-4">
        <Hero className="col-span-6 flex flex-col items-center gap-6 sm:flex-row sm:gap-8 xl:col-span-4">
          <div className="relative shrink-0">
            <div aria-hidden="true" className="breathe absolute inset-0 rounded-full bg-[radial-gradient(closest-side,#ff94682e,transparent)]" />
            <Dial progress={report.total ? Math.round(report.score / 20) : 0} className="w-36 sm:w-44">
            <span className="text-2xl font-semibold tabular-nums">{report.total ? <CountUp value={report.score} /> : <KeyRound className="size-6 text-muted-foreground" />}</span>
            </Dial>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <HeroTitle>{t(!report.total ? "readyTitle" : problems ? "weakTitle" : "goodTitle")}</HeroTitle>
            <p className="mt-2 leading-relaxed text-pretty text-muted-foreground">
              {!report.total ? t("readyText") : problems ? t("problemsText", { n: report.score, count: problems }) : t("goodText")}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
              {problems > 0 && (
                <Button variant="secondary" onClick={() => onView("health")}>
                  {t("seeProblems")}
                </Button>
              )}
              {!items.length && (
                <Button variant="secondary" onClick={() => onView("settings")}>
                  {t("importBrowser")}
                </Button>
              )}
            </div>
          </div>
        </Hero>

        <section className="panel col-span-6 flex flex-col overflow-hidden rounded-2xl p-5 md:col-span-3 md:row-span-2 xl:col-span-2 xl:row-span-1">
          <div className="flex items-center">
            <h2 className="flex-1 font-medium">{t("wallet")}</h2>
            <Button size="icon-sm" variant="ghost" aria-label={t("addCard")} onClick={() => onAdd("card")}>
              <Plus />
            </Button>
          </div>
          {cards.length ? (
            <div className="stagger relative mx-auto mt-3 w-full max-w-72" style={{ height: 184 + (cards.length - 1) * 44 }}>
              {cards.map((card, i) => (
                <button
                  key={card.id}
                  onClick={() => onOpen(card.id)}
                  aria-label={card.title}
                  className="absolute inset-x-0 rounded-xl transition-transform duration-300 ease-out outline-none hover:-translate-y-2.5 focus-visible:ring-2 focus-visible:ring-ring"
                  style={{ top: i * 44, zIndex: i }}
                >
                  <CardArt card={card} />
                </button>
              ))}
            </div>
          ) : (
            <button onClick={() => onAdd("card")} className="mt-3 grid flex-1 place-items-center rounded-xl border border-dashed p-6 text-center text-sm leading-relaxed text-muted-foreground transition-colors outline-none hover:border-foreground/30 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <span>
                <CreditCard className="mx-auto mb-3 size-6" />
                {t("walletEmpty")}
              </span>
            </button>
          )}
        </section>

        <div className="col-span-6 grid grid-cols-3 gap-3 sm:gap-4 md:col-span-3 md:grid-cols-1 xl:col-span-6 xl:grid-cols-3">
          {TILES.map(({ type, label, add, icon: Icon }) => (
            <div key={type} className="panel lift group relative rounded-2xl">
              <button onClick={() => onView(type)} className="flex size-full flex-col gap-3 rounded-2xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex-row md:items-center md:p-5">
                <Icon className="size-5 text-primary transition-transform duration-300 group-hover:scale-115" />
                <span className="min-w-0 flex-1 truncate text-sm md:text-base">{t(label)}</span>
                <span className="text-xl font-semibold tabular-nums md:mr-10"><CountUp value={counts.get(type) ?? 0} /></span>
              </button>
              <Button size="icon-sm" variant="ghost" className="absolute top-1/2 right-4 hidden -translate-y-1/2 md:inline-flex" aria-label={t(add)} onClick={() => onAdd(type)}>
                <Plus />
              </Button>
            </div>
          ))}
        </div>

        <section className="panel col-span-6 rounded-2xl p-3 lg:col-span-4">
          <h2 className="px-2 pt-2 pb-3 font-medium">{t("recent")}</h2>
          {!recent.length && <p className="px-2 pb-4 text-sm text-muted-foreground">{t("emptyAll")}</p>}
          <ul className="stagger">
            {recent.map((item) => (
              <li key={item.id} className="flex items-center rounded-xl transition-colors hover:bg-accent/60">
                <button onClick={() => onOpen(item.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <ItemIcon item={item} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item.title}</span>
                    <span className="block truncate text-sm text-muted-foreground">{subtitle(item)}</span>
                  </span>
                  <span className="flex gap-1 pr-1">
                    {tags.filter((tag) => item.tags.includes(tag.id)).slice(0, 4).map((tag) => <TagDot key={tag.id} tag={tag} className="size-2" />)}
                  </span>
                  {item.type !== "login" && <ChevronRight className="mr-3 size-4 text-muted-foreground" />}
                </button>
                {item.type === "login" && item.password && (
                  <CopyButton size="icon" variant="ghost" className="mr-1" aria-label={t("copyPasswordFor", { title: item.title })} value={item.password} label={t("password")} autoClear={data.settings.clearClipboard} />
                )}
              </li>
            ))}
          </ul>
        </section>

        <div className="col-span-6 space-y-4 lg:col-span-2">
          <section className="panel rounded-2xl p-5">
            <div className="flex items-center">
              <h2 className="flex-1 font-medium">{t("tags")}</h2>
              <Button size="icon-sm" variant="ghost" aria-label={t("newTag")} onClick={onNewTag}>
                <Plus />
              </Button>
            </div>
            {tags.length ? (
              <div className="stagger mt-3 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <button key={tag.id} onClick={() => onView(`tag:${tag.id}`)} className="flex max-w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition-[scale,background-color] duration-200 outline-none hover:scale-105 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                    <TagDot tag={tag} className="size-2" />
                    <span className="truncate">{tag.name}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{counts.get(tag.id) ?? 0}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("tagsEmpty")}</p>
            )}
          </section>
          <Privacy />
        </div>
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
    await runChecks(120, setResults)
    setRunning(false)
  }
  return (
    <section className="panel rounded-2xl p-5">
      <h2 className="flex items-center gap-2 font-medium">
        <ShieldCheck className="size-5 text-good" />
        <span className="flex-1">{t("privacyTitle")}</span>
        <Button variant="ghost" size="icon-sm" aria-label={t("checkAgain")} title={t("checkAgain")} disabled={running} onClick={again}>
          {running ? <Busy /> : <RefreshCw />}
        </Button>
      </h2>
      <ul className="mt-3 space-y-2 text-sm">
        {CHECKS.map(({ id, label }) => (
          <li key={id} className="flex items-start gap-2.5">
            {results[id] ? (
              <Check className="draw mt-0.5 size-4 shrink-0 text-good" />
            ) : results[id] === false ? (
              <X className="mt-0.5 size-4 shrink-0 text-[#ff8b9a]" />
            ) : (
              <span className="mx-1 mt-1.5 size-2 shrink-0 rounded-full bg-muted-foreground/50" />
            )}
            <span className="text-muted-foreground">{t(label)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
