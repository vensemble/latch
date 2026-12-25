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
      className={cn("grid size-11 shrink-0 place-items-center rounded-[28%] font-semibold", className)}
      style={{
        background: `oklch(0.31 0.055 ${hue})`,
        color: `oklch(0.88 0.075 ${hue})`,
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
