import { useEffect } from "react"

/** Locks after inactivity. Compares wall-clock time so it also works after the laptop sleeps. */
export function useAutoLock(minutes: number, lock: () => void) {
  useEffect(() => {
    if (!minutes) return
    let last = Date.now()
    const expired = () => Date.now() - last > minutes * 60_000
    const check = () => expired() && lock()
    const touch = () => {
      if (expired()) lock()
      else last = Date.now()
    }
    const events = ["pointerdown", "pointermove", "keydown", "wheel"] as const
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    document.addEventListener("visibilitychange", check)
    const timer = setInterval(check, 5000)
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch))
      document.removeEventListener("visibilitychange", check)
      clearInterval(timer)
    }
  }, [minutes, lock])
}
