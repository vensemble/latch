import { AnimatePresence, MotionConfig } from "motion/react"
import { useCallback, useEffect, useState, useSyncExternalStore } from "react"
import { Toaster } from "sonner"
import { LockScreen } from "@/components/lock-screen"
import { SecurityCheck } from "@/components/security-check"
import { VaultScreen } from "@/components/vault-screen"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useLang } from "@/lib/i18n"
import { VaultSession } from "@/lib/session"

export default function App() {
  useLang() // Re-render everything when the language changes.
  const [session] = useState(() => new VaultSession())
  const [checked, setChecked] = useState(false)
  const state = useSyncExternalStore(session.subscribe, session.getState)
  const finishCheck = useCallback(() => setChecked(true), [])

  useEffect(() => void session.init(), [session])

  useEffect(() => {
    if (!state.dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [state.dirty])

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={300}>
        <AnimatePresence mode="wait">
          {!checked || state.status === "loading" ? (
            <SecurityCheck key="check" onDone={finishCheck} />
          ) : state.status === "unlocked" && state.data ? (
            <VaultScreen key="vault" session={session} state={state} data={state.data} />
          ) : (
            <LockScreen key="lock" session={session} state={state} />
          )}
        </AnimatePresence>
        <Toaster
          theme="dark"
          position="bottom-center"
          mobileOffset={{ bottom: 84 }}
          toastOptions={{
            style: { fontFamily: "inherit", background: "var(--popover)", border: "1px solid var(--border)", color: "var(--foreground)", borderRadius: "1rem" },
          }}
        />
      </TooltipProvider>
    </MotionConfig>
  )
}
