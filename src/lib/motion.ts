import { useSyncExternalStore } from "react"

/** The animation switch. The system's "reduce motion" setting always wins over it (see index.css). */
const KEY = "latch-motion"
const listeners = new Set<() => void>()

function initial() {
  try {
    return localStorage.getItem(KEY) !== "off"
  } catch {
    return true
  }
}
let on = initial()
const apply = () => {
  if (typeof document !== "undefined") document.documentElement.dataset.motion = on ? "on" : "off"
}
apply()

export function setMotion(next: boolean) {
  on = next
  apply()
  try {
    if (next) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, "off")
  } catch {
    // The choice then lasts until the tab is closed.
  }
  listeners.forEach((fn) => fn())
}

export const useMotion = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
    () => on,
  )
export const canAnimate = () => on && !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches
