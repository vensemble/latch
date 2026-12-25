import { motion } from "motion/react"
import { useId, type ReactNode } from "react"
import { cn } from "@/lib/utils"

const RADII = [70, 96, 122, 148, 174]
const REST = [128, -96, 74, -142, 108]
const STEP = [34, -22, 17, -13, 9]
const GAP = 26

/**
 * The lock mechanism. Every ring has one notch; `progress` is how many rings have their notch lined up at the top.
 * With all five aligned, the bolt slides through and the lock is open.
 */
export function Dial({ progress, spin = 0, busy = false, className, children }: {
  progress: number
  /** Any change nudges the rings that are not aligned yet. */
  spin?: number
  busy?: boolean
  className?: string
  children?: ReactNode
}) {
  const id = useId()
  const open = progress >= RADII.length
  return (
    <div className={cn("relative aspect-square", className)}>
      <div
        aria-hidden="true"
        className="absolute inset-[12%] rounded-full bg-primary blur-3xl transition-opacity duration-1000"
        style={{ opacity: open ? 0.34 : 0.06 + progress * 0.035 }}
      />
      <svg viewBox="0 0 400 400" className="relative size-full" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffb48a" />
            <stop offset="0.5" stopColor="#ff9468" />
            <stop offset="1" stopColor="#e0648f" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="194" fill="none" stroke="#ffffff30" strokeWidth="5" strokeDasharray="1.2 8.96" />
        {RADII.map((r, i) => {
          const aligned = i < progress
          const c = 2 * Math.PI * r
          const ring = {
            cx: 200,
            cy: 200,
            r,
            fill: "none",
            strokeWidth: 17,
            strokeDasharray: `${c - GAP} ${GAP}`,
            strokeDashoffset: -GAP / 2,
            transform: "rotate(-90 200 200)",
          }
          const rest = REST[i] + spin * STEP[i]
          return (
            <motion.g
              key={r}
              initial={false}
              animate={{ rotate: aligned ? 0 : busy ? [rest, rest + 360 * Math.sign(STEP[i])] : rest }}
              transition={
                busy && !aligned
                  ? { duration: 5 + i * 1.6, ease: "linear", repeat: Infinity }
                  : { type: "spring", stiffness: 70, damping: 15 }
              }
            >
              <circle {...ring} stroke="#ffffff16" />
              <circle {...ring} stroke={`url(#${id})`} className="transition-opacity duration-700" opacity={aligned ? 0.95 - i * 0.13 : 0.14} />
            </motion.g>
          )
        })}
        <motion.line
          x1="200"
          x2="200"
          y1="66"
          y2="8"
          stroke="#fff3ec"
          strokeWidth="7"
          strokeLinecap="round"
          initial={false}
          animate={{ pathLength: open ? 1 : 0, opacity: open ? 1 : 0 }}
          transition={{ duration: 0.45, delay: open ? 0.35 : 0 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}
