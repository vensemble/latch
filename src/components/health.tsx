import { Check, ChevronRight, KeyRound, ShieldCheck, X } from "lucide-react"
import { useMemo, useState } from "react"
import { CountUp } from "@/components/count-up"
import { Dial } from "@/components/dial"
import { Hero, HeroTitle, PageHeader } from "@/components/hero"
import { ItemIcon } from "@/components/item-icon"
import { t } from "@/lib/i18n"
import { audit } from "@/lib/password"
import type { SessionState } from "@/lib/session"
import { cn } from "@/lib/utils"
import { subtitle, type LoginItem, type VaultData } from "@/lib/vault"

const KINDS = [
  { id: "weak", hint: "weakHint", color: "#ff8b9a" },
  { id: "reused", hint: "reusedHint", color: "#ffb27a" },
  { id: "old", hint: "oldHint", color: "#b9a6ff" },
] as const
type Kind = (typeof KINDS)[number]["id"]
const SHOWN = 100

export function Health({ data, method, onOpen, onSettings }: {
  data: VaultData
  method: SessionState["method"]
  onOpen: (id: string) => void
  onSettings: () => void
}) {
  const [only, setOnly] = useState<Kind | null>(null)
  const report = useMemo(() => audit(data.items), [data.items])
  // One row per login, with every problem it has.
  const rows = useMemo(() => {
    const found = new Map<LoginItem, Kind[]>()
    for (const { id } of KINDS) for (const item of report[id]) found.set(item, [...(found.get(item) ?? []), id])
    return [...found].sort((a, b) => b[1].length - a[1].length)
  }, [report])
  const list = only ? rows.filter(([, kinds]) => kinds.includes(only)) : rows
  const protection = [
    [method !== null, t("protTwoStep")],
    [data.settings.autoLockMinutes > 0 || data.settings.lockOnHide, t("protAutoLock")],
    [data.settings.clearClipboard, t("protClipboard")],
  ] as const

  return (
    <div className="mx-auto max-w-6xl stagger space-y-4 p-4 sm:p-6">
      <PageHeader title={t("healthTitle")} />
      <Hero className="flex flex-col items-center gap-6 sm:flex-row sm:gap-9">
        <Dial progress={report.total ? Math.round(report.score / 20) : 0} className="w-36 shrink-0 sm:w-44">
          <span className="text-2xl font-semibold">{report.total ? <CountUp value={report.score} /> : <KeyRound className="size-7" />}</span>
        </Dial>
        <div className="text-center sm:text-left">
          <HeroTitle>{t(!report.total ? "emptyLogin" : report.score === 100 ? "healthGood" : "healthBad")}</HeroTitle>
          <p className="mt-3 max-w-md leading-relaxed text-foreground/85">{report.total ? t("healthText", { n: report.score }) : t("healthEmpty")}</p>
        </div>
      </Hero>

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {KINDS.map(({ id, hint, color }) => (
              <button
                key={id}
                aria-pressed={only === id}
                onClick={() => setOnly(only === id ? null : id)}
                className={cn("flex flex-col rounded-2xl border p-4 text-left bg-card lift outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5", only === id && "border-current")}
                style={{ color }}
              >
                <span className="block text-3xl font-semibold"><CountUp value={report[id].length} /></span>
                <span className="mt-1 block text-sm text-foreground">{t(id)}</span>
                <span className="mt-1 hidden text-xs leading-relaxed text-muted-foreground sm:block">{t(hint)}</span>
              </button>
            ))}
          </div>
          <section key={only} className="panel stagger rounded-2xl p-2">
            {!list.length && (
              <p className="flex items-center gap-2.5 p-4 text-good">
                <ShieldCheck className="size-5" /> {t("healthNone")}
              </p>
            )}
            {list.slice(0, SHOWN).map(([item, kinds]) => (
              <button key={item.id} onClick={() => onOpen(item.id)} className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring">
                <ItemIcon item={item} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.title}</span>
                  <span className="block truncate text-sm text-muted-foreground">{subtitle(item)}</span>
                </span>
                <span className="flex flex-wrap justify-end gap-1.5">
                  {KINDS.filter((k) => kinds.includes(k.id)).map(({ id, color }) => (
                    <span key={id} className="pop rounded-full px-2.5 py-0.5 text-xs" style={{ background: `${color}26`, color }}>
                      {t(id)}
                    </span>
                  ))}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </button>
            ))}
          </section>
        </div>

        <section className="panel self-start rounded-2xl p-5">
          <h2 className="font-medium">{t("protection")}</h2>
          <ul className="stagger mt-4 space-y-3 text-sm">
            {protection.map(([ok, label]) => (
              <li key={label} className="flex items-center gap-3">
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", ok ? "bg-good/20 text-good" : "bg-warn/20 text-warn")}>
                  {ok ? <Check className="size-4" /> : <X className="size-4" />}
                </span>
                {label}
              </li>
            ))}
          </ul>
          {protection.some(([ok]) => !ok) && (
            <button onClick={onSettings} className="mt-5 flex items-center gap-1 rounded text-sm text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              {t("settings")} <ChevronRight className="size-4" />
            </button>
          )}
        </section>
      </div>
    </div>
  )
}
