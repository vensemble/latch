import { motion } from "motion/react"
import { Logo } from "@/components/logo"
import { BRAND_NAMES, detectBrand, formatNumber, isExpired, type Brand } from "@/lib/card"
import { t } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const LOOK: Record<Brand | "other", string> = {
  visa: "from-[#4d7cff] via-[#2b46c8] to-[#151a5e]",
  mastercard: "from-[#ff8a4c] via-[#c93a4b] to-[#3a1231]",
  amex: "from-[#4fc3c9] via-[#1f7f97] to-[#0f3550]",
  maestro: "from-[#6a8dff] via-[#7a4bc4] to-[#7c1f3f]",
  discover: "from-[#ffb056] via-[#b5572f] to-[#33211c]",
  unionpay: "from-[#3fb0a4] via-[#23698f] to-[#7a1f3a]",
  other: "from-[#ff9468] via-[#c9527f] to-[#4a3c9c]",
}

export function BrandMark({ brand, className }: { brand: Brand; className?: string }) {
  const circles = brand === "mastercard" ? ["#eb001b", "#f79e1b", "#ff5f00"] : brand === "maestro" ? ["#eb001b", "#00a2e5", "#7375cf"] : null
  return (
    <svg viewBox="0 0 60 36" role="img" aria-label={BRAND_NAMES[brand]} className={className}>
      {circles ? (
        <>
          <circle cx="21" cy="18" r="15" fill={circles[0]} />
          <circle cx="39" cy="18" r="15" fill={circles[1]} />
          <path d="M30 6a15 15 0 0 1 0 24 15 15 0 0 1 0-24" fill={circles[2]} />
        </>
      ) : (
        <text
          x="30"
          y={brand === "visa" ? 26 : 22}
          textAnchor="middle"
          fill="#fff"
          fontWeight="800"
          fontStyle={brand === "visa" ? "italic" : undefined}
          fontSize={brand === "visa" ? 23 : brand === "amex" ? 17 : 11.5}
          letterSpacing={brand === "visa" ? -0.6 : 0}
          fontFamily="var(--font-sans)"
        >
          {{ visa: "VISA", amex: "AMEX", discover: "DISCOVER", unionpay: "UnionPay" }[brand as "visa"]}
        </text>
      )}
    </svg>
  )
}

export interface CardFace {
  title: string
  number: string
  holder: string
  expiry: string
  cvv: string
}

/** Drawn payment card. Only the last digits are shown unless `revealed`; `flipped` turns it to the CVV side. */
export function CardArt({ card, revealed = false, flipped = false, className }: {
  card: CardFace
  revealed?: boolean
  flipped?: boolean
  className?: string
}) {
  const brand = detectBrand(card.number)
  const look = cn("absolute inset-0 overflow-hidden rounded-[1.4rem] bg-linear-135 text-white shadow-2xl shadow-black/50 backface-hidden", LOOK[brand ?? "other"])
  const last = card.number.replace(/\D/g, "").slice(-4)
  const number = revealed ? formatNumber(card.number) : brand === "amex" ? `•••• •••••• •${last}` : `•••• •••• •••• ${last || "••••"}`
  return (
    <div className={cn("@container relative aspect-[1.586] w-full text-left", className)} style={{ perspective: 1200 }}>
      <motion.div
        className="relative size-full transform-3d"
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 90, damping: 16 }}
      >
        <div className={look} aria-hidden={flipped}>
          <Rings />
          <div className="relative flex h-full flex-col justify-between p-[6.5cqw]">
            <div className="flex items-start justify-between gap-3">
              <span className="truncate font-display text-[5cqw] leading-tight font-medium">{card.title || t("card")}</span>
              {isExpired(card.expiry) && <span className="rounded-full bg-black/45 px-[2.6cqw] py-[0.8cqw] text-[3.2cqw]">{t("expired")}</span>}
            </div>
            <Chip />
            <div>
              <div className="font-mono text-[6cqw] tracking-[0.06em] whitespace-nowrap tabular-nums [text-shadow:0_1px_2px_#0006]">{number || "••••"}</div>
              <div className="mt-[3cqw] flex items-end gap-[5cqw]">
                <span className="min-w-0 flex-1 truncate text-[3.8cqw] tracking-wide uppercase">{card.holder}</span>
                <span className="font-mono text-[3.8cqw]">{card.expiry}</span>
                {brand ? <BrandMark brand={brand} className="-my-[1cqw] h-[10.5cqw]" /> : <Logo className="size-[8cqw] opacity-80" />}
              </div>
            </div>
          </div>
        </div>
        <div className={cn(look, "rotate-y-180")} aria-hidden={!flipped}>
          <Rings />
          <div className="absolute inset-x-0 top-[11%] h-[20%] bg-black/75" />
          <div className="absolute inset-x-[7%] top-[43%] flex h-[17%] items-center justify-end rounded bg-white/90 px-[4%] font-mono text-[5cqw] text-[#1b1720]">
            {revealed || flipped ? card.cvv || "•••" : "•••"}
          </div>
          <span className="absolute right-[7%] bottom-[24%] text-[3.4cqw] opacity-80">CVV</span>
        </div>
      </motion.div>
    </div>
  )
}

const Rings = () => (
  <svg viewBox="0 0 400 252" className="absolute inset-0 size-full" aria-hidden="true">
    {[60, 96, 132, 168, 204].map((r, i) => (
      <circle key={r} cx="352" cy="226" r={r} fill="none" stroke="#fff" strokeOpacity={0.13 - i * 0.018} strokeWidth="18" />
    ))}
    <path d="M0 0h400L120 252H0z" fill="#fff" fillOpacity="0.05" />
  </svg>
)
const Chip = () => (
  <svg viewBox="0 0 46 34" className="h-[9.5cqw] self-start" aria-hidden="true">
    <rect width="46" height="34" rx="6" fill="#f0d59a" />
    <path d="M0 12h15v10H0M46 12H31v10h15M15 0v34M31 0v34" fill="none" stroke="#8a6a2c" strokeWidth="1.3" />
  </svg>
)
