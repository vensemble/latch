import { Check, X } from "lucide-react"
import { motion } from "motion/react"
import { t } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** One row per step: waiting, running, passed or failed. */
export function CheckList({ rows, className }: {
  rows: { id: string; label: string; state: "waiting" | "running" | "ok" | "failed" }[]
  className?: string
}) {
  return (
    <ul className={cn("space-y-3", className)}>
      {rows.map(({ id, label, state }) => (
        <li key={id} className={cn("flex items-center gap-3 transition-colors duration-300", state === "waiting" && "text-muted-foreground/60")}>
          <span
            className={cn(
              "grid size-6 shrink-0 place-items-center rounded-full border transition-colors",
              state === "ok" && "border-transparent bg-good/20 text-good",
              state === "failed" && "border-transparent bg-destructive/25 text-[#ff8b9a]",
              state === "running" && "animate-spin border-2 border-primary border-t-transparent",
            )}
          >
            {(state === "ok" || state === "failed") && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18 }}>
                {state === "ok" ? <Check className="size-3.5" strokeWidth={3} /> : <X className="size-3.5" strokeWidth={3} />}
              </motion.span>
            )}
          </span>
          {label}
          {state === "failed" && <span className="sr-only">{t("failed")}</span>}
        </li>
      ))}
    </ul>
  )
}
