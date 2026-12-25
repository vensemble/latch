import { motion, useReducedMotion, useSpring } from "motion/react"
import { useEffect, useId, useRef, type ReactNode } from "react"
import { cn } from "@/lib/utils"

const RADII = [70, 96, 122, 148, 174]
const REST = [128, -96, 74, -142, 108]
const STEP = [34, -22, 17, -13, 9]
const GAP = 26

/**
 * The lock mechanism. Every ring has one notch; `progress` is how many rings have their notch lined up at the top.
 * With all five aligned, the bolt slides through and the lock is open.
 */
export function Dial({ progress, spin = 0, busy = false, tilt = false, className, children }: {
  progress: number
  /** Any change nudges the rings that are not aligned yet. */
  spin?: number
  busy?: boolean
  /** Lean towards the pointer. */
  tilt?: boolean
  className?: string
  children?: ReactNode
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  const rotateX = useSpring(0, { stiffness: 60, damping: 16 })
  const rotateY = useSpring(0, { stiffness: 60, damping: 16 })
  const open = progress >= RADII.length

  useEffect(() => {
    if (!tilt || still) return
    const onMove = (e: PointerEvent) => {
      const box = root.current?.getBoundingClientRect()
      if (!box) return
      const lean = (v: number) => Math.max(-1, Math.min(1, v)) * 11
      rotateY.set(lean((e.clientX - box.left - box.width / 2) / window.innerWidth))
      rotateX.set(lean(-(e.clientY - box.top - box.height / 2) / window.innerHeight))
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => window.removeEventListener("pointermove", onMove)
  }, [tilt, still, rotateX, rotateY])

  return (
    <div ref={root} className={cn("relative aspect-square", className)} style={{ perspective: 1100 }}>
      <div
        aria-hidden="true"
        className="absolute inset-[12%] rounded-full bg-primary blur-3xl transition-opacity duration-1000"
        style={{ opacity: open ? 0.36 : 0.08 + progress * 0.04 }}
      />
      <motion.div className="relative size-full" style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}>
        <svg viewBox="0 0 400 400" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffc09b" />
              <stop offset="0.45" stopColor="#ff9468" />
              <stop offset="1" stopColor="#e0648f" />
            </linearGradient>
            <linearGradient id={`${id}m`} x1="0" y1="0" x2="0.7" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.26" />
              <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.07" />
              <stop offset="1" stopColor="#c9a4ff" stopOpacity="0.17" />
            </linearGradient>
          </defs>
          <circle cx="200" cy="200" r="188" fill="#0f0c1266" />
          <circle cx="200" cy="200" r="194" fill="none" stroke="#ffffff3d" strokeWidth="4" strokeDasharray="1.2 8.96" />
          <circle cx="200" cy="200" r="193" fill="none" stroke="#ffffff8c" strokeWidth="8" strokeDasharray="1.6 99.46" />
          {RADII.map((r, i) => {
            const aligned = i < progress
            const c = 2 * Math.PI * r
            const ring = {
              cx: 200,
              cy: 200,
              r,
              fill: "none",
              strokeWidth: 18,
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
                <circle {...ring} stroke={`url(#${id}m)`} />
                <circle {...ring} stroke={`url(#${id})`} className="transition-opacity duration-700" opacity={aligned ? 0.96 - i * 0.1 : 0.08} />
                <circle {...ring} r={r + 8.5} strokeWidth="0.8" strokeDasharray="none" stroke="#ffffff2e" />
              </motion.g>
            )
          })}
          <circle cx="200" cy="200" r="56" fill="#0f0c12a6" stroke="#ffffff2b" />
          <motion.line
            x1="200"
            x2="200"
            y1="66"
            y2="6"
            stroke="#fff3ec"
            strokeWidth="7"
            strokeLinecap="round"
            initial={false}
            animate={{ pathLength: open ? 1 : 0, opacity: open ? 1 : 0 }}
            transition={{ duration: 0.45, delay: open ? 0.35 : 0 }}
          />
        </svg>
        <div aria-hidden="true" className="dial-sheen absolute inset-[4.5%] rounded-full" />
        <div className="absolute inset-0 grid place-items-center">{children}</div>
      </motion.div>
    </div>
  )
}
