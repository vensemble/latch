import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** The one emphasised surface of a page. */
export const Hero = ({ className, children }: { className?: string; children: ReactNode }) => (
  <section className={cn("dawn lift rounded-2xl p-6 sm:p-8", className)}>{children}</section>
)

export const HeroTitle = ({ children }: { children: ReactNode }) => (
  <h2 className="text-xl leading-snug font-semibold tracking-tight text-balance sm:text-2xl">{children}</h2>
)

export const PageHeader = ({ title, text, children }: { title: string; text?: ReactNode; children?: ReactNode }) => (
  <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-1 pt-2 pb-1">
    <div className="min-w-0">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {text && <p className="mt-1 truncate text-sm text-muted-foreground">{text}</p>}
    </div>
    {children}
  </header>
)
