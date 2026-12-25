import { MotionConfig } from "motion/react"
import { useEffect, useState, useSyncExternalStore } from "react"
import { Toaster } from "sonner"
import { LockScreen } from "@/components/lock-screen"
import { VaultScreen } from "@/components/vault-screen"
import { TooltipProvider } from "@/components/ui/tooltip"
import { VaultSession } from "@/lib/session"

export default function App() {
  const [session] = useState(() => new VaultSession())
  const state = useSyncExternalStore(session.subscribe, session.getState)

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
        {state.status === "unlocked" && state.data ? (
          <VaultScreen session={session} state={state} data={state.data} />
        ) : state.status !== "loading" ? (
          <LockScreen session={session} state={state} />
        ) : null}
        <Toaster
          theme="dark"
          position="bottom-center"
          toastOptions={{ style: { fontFamily: "inherit", background: "var(--popover)", border: "1px solid var(--border)", color: "var(--foreground)" } }}
        />
      </TooltipProvider>
    </MotionConfig>
  )
}
