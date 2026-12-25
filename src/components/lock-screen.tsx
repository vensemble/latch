import { ArrowLeft, FilePlus2, FolderOpen, Info, LoaderCircle, LockKeyhole } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useRef, useState, type FormEvent } from "react"
import Aurora from "@/components/Aurora"
import DecryptedText from "@/components/DecryptedText"
import { Logo } from "@/components/logo"
import { PasswordInput, StrengthMeter } from "@/components/password-input"
import { BorderBeam } from "@/components/ui/border-beam"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { canUseDisk, isAbort } from "@/lib/file"
import { masterProblem } from "@/lib/password"
import type { SessionState, VaultSession } from "@/lib/session"

const AURORA = ["#ff9468", "#e0648f", "#5b4bb3"]

export function LockScreen({ session, state }: { session: VaultSession; state: SessionState }) {
  const [creating, setCreating] = useState(false)
  const view = state.status === "locked" ? "unlock" : creating ? "create" : "start"

  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden">
      <div className="absolute inset-0 -z-10 opacity-80" aria-hidden="true">
        <Aurora colorStops={AURORA} amplitude={1} blend={0.6} speed={0.5} />
        <div className="to-background absolute inset-0 bg-linear-to-b from-transparent via-[#13101799] via-45% to-85%" />
      </div>

      <header className="flex items-center gap-3 px-6 py-6 sm:px-10">
        <Logo />
        <span className="text-lg font-semibold tracking-tight">Latch</span>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 pb-16 sm:px-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <section>
          <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-6xl">
            Your passwords <br />
            <DecryptedText
              text="stay with you"
              animateOn="view"
              sequential
              speed={45}
              characters="#%&*+=?@$abcdefghik"
              className="text-primary"
              encryptedClassName="text-rose"
            />
          </h1>
          <p className="text-foreground/80 mt-6 max-w-md text-lg leading-relaxed text-pretty">
            Your vault is a single encrypted file on your computer, in whatever folder you choose. Only your master password
            opens it.
          </p>
        </section>

        <section className="bg-card/85 relative w-full max-w-md justify-self-center rounded-2xl border p-7 shadow-2xl shadow-black/40 backdrop-blur-xl lg:justify-self-end">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18 }}
            >
              {view === "start" && <Start session={session} onCreate={() => setCreating(true)} />}
              {view === "create" && <Create session={session} onBack={() => setCreating(false)} />}
              {view === "unlock" && <Unlock session={session} state={state} />}
            </motion.div>
          </AnimatePresence>
          <BorderBeam size={120} duration={9} colorFrom="#ff9468" colorTo="#e0648f" />
        </section>
      </div>
    </main>
  )
}

/** Shared wrapper for actions: spinner and error text; cancelling a system dialog is not an error. */
function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const run = async (fn: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError("")
    try {
      await fn()
    } catch (e) {
      if (!isAbort(e)) setError(e instanceof Error && e.message ? e.message : "That didn't work. Please try again")
    }
    setBusy(false)
  }
  return { busy, error, setError, run }
}

function ErrorText({ children }: { children: string }) {
  return (
    <p role="alert" className="min-h-5 text-sm text-[#ff8b9a]">
      {children}
    </p>
  )
}

function OpenButton({ session, action, label, variant }: {
  session: VaultSession
  action: ReturnType<typeof useAction>
  label: string
  variant: "secondary" | "ghost"
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button
        type="button"
        size="lg"
        variant={variant}
        className="h-12 w-full"
        disabled={action.busy}
        onClick={() => (canUseDisk ? action.run(() => session.pick()) : input.current?.click())}
      >
        <FolderOpen /> {label}
      </Button>
      <input
        ref={input}
        type="file"
        hidden
        data-testid="open-file"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (file) void action.run(() => session.openUploaded(file))
        }}
      />
    </>
  )
}

function Start({ session, onCreate }: { session: VaultSession; onCreate: () => void }) {
  const action = useAction()
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold">Where do we start?</h2>
      <p className="text-muted-foreground pb-3 text-sm leading-relaxed">
        Create a new vault or open a file you already have.
      </p>
      <Button size="lg" className="h-12 w-full" onClick={onCreate}>
        <FilePlus2 /> Create a vault
      </Button>
      <OpenButton session={session} action={action} label="Open an existing one" variant="secondary" />
      {action.error && <ErrorText>{action.error}</ErrorText>}
      {!canUseDisk && (
        <p className="text-muted-foreground flex gap-2 text-xs leading-relaxed">
          <Info className="mt-0.5 size-4 shrink-0" />
          This browser can't save straight to a file, so you'll need to download the vault after making changes. Chrome, Edge
          and other desktop Chromium browsers save automatically.
        </p>
      )}
    </div>
  )
}

function Create({ session, onBack }: { session: VaultSession; onBack: () => void }) {
  const action = useAction()
  const [password, setPassword] = useState("")
  const [repeat, setRepeat] = useState("")
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const problem = masterProblem(password) ?? (password !== repeat ? "Passwords don't match" : null)
    if (problem) return action.setError(problem)
    void action.run(() => session.create(password))
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <button type="button" onClick={onBack} className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 text-sm">
        <ArrowLeft className="size-4" /> Back
      </button>
      <h2 className="text-xl font-semibold">Choose a master password</h2>
      <div className="space-y-2">
        <Label htmlFor="master">Master password</Label>
        <PasswordInput id="master" autoFocus className="h-11" value={password} onChange={(e) => {
            setPassword(e.target.value)
            action.setError("")
          }} />
        <StrengthMeter password={password} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="repeat">Repeat it</Label>
        <PasswordInput id="repeat" className="h-11" value={repeat} onChange={(e) => {
            setRepeat(e.target.value)
            action.setError("")
          }} />
      </div>
      <p className="bg-warn/10 text-warn rounded-lg px-3 py-2.5 text-sm leading-relaxed">
        A forgotten master password can't be recovered. Write it down and keep it somewhere safe.
      </p>
      <ErrorText>{action.error}</ErrorText>
      <Button size="lg" className="h-12 w-full" disabled={action.busy}>
        {action.busy ? <LoaderCircle className="animate-spin" /> : <FilePlus2 />}
        {canUseDisk ? "Choose a folder and create" : "Create and download vault"}
      </Button>
    </form>
  )
}

function Unlock({ session, state }: { session: VaultSession; state: SessionState }) {
  const action = useAction()
  const [password, setPassword] = useState("")
  return (
    <div className="space-y-4">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (password) void action.run(() => session.unlock(password))
        }}
      >
        <div className="flex items-center gap-3">
          <span className="bg-primary/15 text-primary grid size-11 shrink-0 place-items-center rounded-xl">
            <LockKeyhole className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold">Vault is locked</h2>
            <p className="text-muted-foreground truncate font-mono text-sm">{state.fileName}</p>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="unlock">Master password</Label>
          <PasswordInput
            id="unlock"
            autoFocus
            className="h-11"
            value={password}
            aria-invalid={!!action.error}
            onChange={(e) => {
            setPassword(e.target.value)
            action.setError("")
          }}
          />
        </div>
        {state.dirty && (
          <p className="text-warn text-sm leading-relaxed">
            Your latest changes are not in the file yet. Keep this tab open, unlock the vault and save them.
          </p>
        )}
        <ErrorText>{action.error}</ErrorText>
        <Button size="lg" className="h-12 w-full" disabled={action.busy || !password}>
          {action.busy && <LoaderCircle className="animate-spin" />} Unlock
        </Button>
      </form>
      {!state.dirty && (
        <div className="space-y-1">
          <OpenButton session={session} action={action} label="Choose another file" variant="ghost" />
          <Button variant="ghost" className="text-muted-foreground w-full" onClick={() => session.forget()}>
            Create a new vault
          </Button>
        </div>
      )}
    </div>
  )
}
