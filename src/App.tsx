import { lazy, Suspense, useCallback, useEffect, useState, useSyncExternalStore } from "react"
import { Toaster } from "sonner"
import { ErrorBoundary } from "@/components/error-boundary"
import { LockScreen } from "@/components/lock-screen"
import { SecurityCheck } from "@/components/security-check"
import { startSpotlight } from "@/lib/spotlight"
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

  useEffect(startSpotlight, [])

  useEffect(() => {
    if (!state.dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [state.dirty])

  return (
    <>
      <ErrorBoundary onCrash={() => void session.lock()}>
          {!checked || state.status === "loading" ? (
            <SecurityCheck onDone={finishCheck} />
          ) : state.status === "unlocked" && state.data ? (
            <Suspense fallback={<div className="dusk h-dvh" />}>
              <VaultScreen session={session} state={state} data={state.data} />
            </Suspense>
          ) : (
            <LockScreen session={session} state={state} />
          )}
      </ErrorBoundary>
        <Toaster
          theme="dark"
          position="bottom-right"
          mobileOffset={{ bottom: 84 }}
          toastOptions={{
            style: { fontFamily: "inherit", background: "var(--popover)", border: "1px solid var(--border)", color: "var(--foreground)", borderRadius: "1rem" },
          }}
        />
    </>
  )
}
