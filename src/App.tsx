import { AnimatePresence, MotionConfig } from "motion/react"
import { lazy, Suspense, useCallback, useEffect, useState, useSyncExternalStore } from "react"
import { Toaster } from "sonner"
import { LockScreen } from "@/components/lock-screen"
import { SecurityCheck } from "@/components/security-check"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useLang } from "@/lib/i18n"
import { VaultSession } from "@/lib/session"

// Most of the app is only needed after unlocking. It loads while the entry checks run.
const loadVault = () => import("@/components/vault-screen")
const VaultScreen = lazy(loadVault)

export default function App() {
  useLang() // Re-render everything when the language changes.
  const [session] = useState(() => new VaultSession())
  const [checked, setChecked] = useState(false)
  const state = useSyncExternalStore(session.subscribe, session.getState)
  const finishCheck = useCallback(() => setChecked(true), [])

  useEffect(() => {
    void session.init()
    void loadVault()
  }, [session])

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
            <Suspense key="vault" fallback={<div className="dusk h-dvh" />}>
              <VaultScreen session={session} state={state} data={state.data} />
            </Suspense>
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
