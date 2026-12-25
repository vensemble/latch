import { ChevronRight, ShieldCheck } from "lucide-react"
import { ItemIcon } from "@/components/item-icon"
import SpotlightCard from "@/components/SpotlightCard"
import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar"
import { audit } from "@/lib/password"
import { subtitle, type Item } from "@/lib/vault"

export function Health({ items, onOpen }: { items: Item[]; onOpen: (id: string) => void }) {
  const report = audit(items)
  const groups = [
    { title: "Weak", hint: "Easy to guess", list: report.weak },
    { title: "Reused", hint: "A leak on one site opens the others too", list: report.reused },
    { title: "Older than a year", hint: "Worth updating on important sites", list: report.old },
  ].filter((g) => g.list.length)
  if (!report.total)
    return <p className="text-muted-foreground p-8">Add logins with passwords and their health check will appear here.</p>
  return (
    <div className="animate-in fade-in mx-auto max-w-3xl space-y-8 p-5 duration-300 sm:p-8">
      <div className="flex flex-wrap items-center gap-6">
        <AnimatedCircularProgressBar
          value={report.score}
          gaugePrimaryColor={report.score >= 80 ? "var(--good)" : report.score >= 50 ? "var(--warn)" : "var(--destructive)"}
          gaugeSecondaryColor="var(--secondary)"
        />
        <div className="min-w-56 flex-1">
          <h2 className="text-2xl font-semibold tracking-tight">Password health</h2>
          <p className="text-muted-foreground mt-1 leading-relaxed">
            {report.score}% of passwords are strong and unique. The check runs on your computer.
          </p>
        </div>
      </div>
      {!groups.length && (
        <p className="text-good flex items-center gap-2">
          <ShieldCheck className="size-5" /> No problems found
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
            style={{ "--spotlight-card-surface": "var(--card)" } as React.CSSProperties}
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
