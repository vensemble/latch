import { useId, type ReactNode } from "react"
import { cn } from "@/lib/utils"

const RADII = [70, 96, 122, 148, 174]
const GAP = 26

/** The lock emblem, used as a five-step gauge: rings light up from the inside as `progress` grows. They appear one by one. */
export function Dial({ progress, className, children }: { progress: number; className?: string; children?: ReactNode }) {
  const id = useId()
  return (
    <div className={cn("relative aspect-square", className)}>
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffbd97" />
            <stop offset="0.5" stopColor="#ff9468" />
            <stop offset="1" stopColor="#dd6a86" />
          </linearGradient>
        </defs>
        {RADII.map((r, i) => {
          const c = 2 * Math.PI * r
          const ring = {
            cx: 200, cy: 200, r, fill: "none", strokeWidth: 17,
            strokeDasharray: `${c - GAP} ${GAP}`, strokeDashoffset: -GAP / 2, transform: "rotate(-90 200 200)",
          }
          return (
            <g key={r} className="ring-in" style={{ animationDelay: `${i * 80}ms` }}>
              <circle {...ring} stroke="#ffffff" strokeOpacity="0.085" />
              <circle {...ring} stroke={`url(#${id})`} className="transition-opacity duration-500" style={{ transitionDelay: `${i * 60}ms` }} opacity={i < progress ? 1 - i * 0.11 : 0} />
            </g>
          )
        })}
      </svg>
      <div className="rise absolute inset-0 grid place-items-center [animation-delay:200ms]">{children}</div>
    </div>
  )
}
