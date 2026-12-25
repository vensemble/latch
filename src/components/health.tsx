import { ChevronRight, ShieldCheck } from "lucide-react"
import { Dial } from "@/components/dial"
import { ItemIcon } from "@/components/item-icon"
import SpotlightCard from "@/components/SpotlightCard"
import { t } from "@/lib/i18n"
import { audit } from "@/lib/password"
import { subtitle, type Item } from "@/lib/vault"

export function Health({ items, onOpen }: { items: Item[]; onOpen: (id: string) => void }) {
  const report = audit(items)
  const groups = [
    { title: t("weak"), hint: t("weakHint"), list: report.weak },
    { title: t("reused"), hint: t("reusedHint"), list: report.reused },
    { title: t("old"), hint: t("oldHint"), list: report.old },
  ].filter((g) => g.list.length)
  if (!report.total)
    return <p className="text-muted-foreground p-8">{t("healthEmpty")}</p>
  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 mx-auto max-w-3xl space-y-8 p-5 duration-500 sm:p-8">
      <div className="flex flex-wrap items-center gap-6">
        <Dial progress={Math.round(report.score / 20)} className="w-40">
          <span className="font-display text-xl font-medium">{report.score}</span>
        </Dial>
        <div className="min-w-56 flex-1">
          <h2 className="font-display text-2xl font-medium tracking-tight">{t("healthTitle")}</h2>
          <p className="text-muted-foreground mt-1 leading-relaxed">
            {t("healthText", { n: report.score })}
          </p>
        </div>
      </div>
      {!groups.length && (
        <p className="text-good flex items-center gap-2">
          <ShieldCheck className="size-5" /> {t("healthNone")}
        </p>
      )}
      {groups.map((g) => (
        <section key={g.title}>
          <h3 className="font-medium">
            {g.title} <span className="text-muted-foreground font-mono text-sm">{g.list.length}</span>
          </h3>
          <p className="text-muted-foreground mb-3 text-sm">{g.hint}</p>
          <SpotlightCard
            className="!rounded-2xl !p-1.5"
            spotlightColor="#ff9468"
            intensity={0.1}
            style={{ "--spotlight-card-surface": "#ffffff08" } as React.CSSProperties}
          >
            {g.list.map((item) => (
              <button key={item.id} onClick={() => onOpen(item.id)} className="hover:bg-accent/60 flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors">
                <ItemIcon item={item} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.title}</span>
                  <span className="text-muted-foreground block truncate text-sm">{subtitle(item)}</span>
                </span>
                <ChevronRight className="text-muted-foreground size-4" />
              </button>
            ))}
          </SpotlightCard>
        </section>
      ))}
    </div>
  )
}
