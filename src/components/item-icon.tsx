import { CreditCard, StickyNote } from "lucide-react"
import { BrandMark } from "@/components/card-art"
import { detectBrand } from "@/lib/card"
import { cn } from "@/lib/utils"
import type { Item } from "@/lib/vault"

const HUES = [22, 345, 285, 250, 200, 160, 80]
export const itemHue = (item: Item) => HUES[[...item.title].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 7) % HUES.length]

/** A letter instead of a favicon: fetching icons would reveal which sites you use. */
export function ItemIcon({ item, className }: { item: Item; className?: string }) {
  const hue = itemHue(item)
  const brand = item.type === "card" ? detectBrand(item.number) : null
  return (
    <span
      aria-hidden={brand ? undefined : true}
      className={cn("grid size-11 shrink-0 place-items-center rounded-[28%] font-display font-medium shadow-lg shadow-black/25", className)}
      style={{
        background: `linear-gradient(150deg, oklch(0.52 0.12 ${hue}), oklch(0.3 0.08 ${hue + 25}))`,
        boxShadow: "inset 0 1px 0 #ffffff33",
        color: `oklch(0.96 0.03 ${hue})`,
      }}
    >
      {brand ? (
        <BrandMark brand={brand} className="w-[78%]" />
      ) : item.type === "card" ? (
        <CreditCard className="size-[45%]" />
      ) : item.type === "note" ? (
        <StickyNote className="size-[45%]" />
      ) : (
        ([...item.title][0] ?? "?").toUpperCase()
      )}
    </span>
  )
}
