import { CreditCard, StickyNote } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Item } from "@/lib/vault"

const HUES = [22, 345, 285, 250, 200, 160, 80]

/** A letter instead of a favicon: fetching icons would reveal which sites you use. */
export function ItemIcon({ item, className }: { item: Item; className?: string }) {
  const hue = HUES[[...item.title].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 7) % HUES.length]
  return (
    <span
      aria-hidden="true"
      className={cn("grid size-10 shrink-0 place-items-center rounded-xl font-semibold", className)}
      style={{ background: `oklch(0.36 0.07 ${hue})`, color: `oklch(0.9 0.07 ${hue})` }}
    >
      {item.type === "card" ? <CreditCard className="size-[45%]" /> : item.type === "note" ? <StickyNote className="size-[45%]" /> : ([...item.title][0] ?? "?").toUpperCase()}
    </span>
  )
}
