import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** The dusk-lit band that opens every page of the vault. */
export function Hero({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("dawn relative isolate overflow-hidden rounded-[2rem] p-6 sm:p-8", className)}>
      <svg viewBox="0 0 400 400" aria-hidden="true" className="absolute -top-1/3 -right-24 -z-10 h-[180%] opacity-70">
        {[60, 95, 130, 165, 200].map((r, i) => (
          <circle key={r} cx="200" cy="200" r={r} fill="none" stroke="#fff" strokeOpacity={0.09 - i * 0.012} strokeWidth="20" strokeDasharray={`${r * 5.7} ${r * 0.58}`} transform={`rotate(${i * 47} 200 200)`} />
        ))}
      </svg>
      <div aria-hidden="true" className="grain absolute inset-0 -z-10" />
      {children}
    </section>
  )
}

export const HeroTitle = ({ children }: { children: ReactNode }) => (
  <h1 className="font-display text-2xl leading-tight font-medium tracking-tight text-balance sm:text-[2rem]">{children}</h1>
)
