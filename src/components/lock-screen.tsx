import { ArrowLeft, FilePlus2, FolderOpen, Info, LoaderCircle, LockKeyhole, LockKeyholeOpen, ShieldAlert, ShieldCheck } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useRef, useState, type FormEvent } from "react"
import Aurora from "@/components/Aurora"
import DecryptedText from "@/components/DecryptedText"
import { Dial } from "@/components/dial"
import { Logo } from "@/components/logo"
import { PasswordInput, StrengthMeter } from "@/components/password-input"
import { SealingPortal, type SealingState } from "@/components/sealing"
import { BorderBeam } from "@/components/ui/border-beam"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { CHECKS, lastResults } from "@/lib/checks"
import { canUseDisk, isAbort } from "@/lib/file"
import { masterProblem, strength } from "@/lib/password"
import type { SessionState, VaultSession } from "@/lib/session"

const AURORA = ["#ff9468", "#e0648f", "#5b4bb3"]

export function LockScreen({ session, state }: { session: VaultSession; state: SessionState }) {
  const [creating, setCreating] = useState(false)
  const [password, setPassword] = useState("")
  const [shake, setShake] = useState(0)
  const action = useAction(() => setShake((n) => n + 1))
  const view = state.status === "locked" ? "unlock" : creating ? "create" : "start"
  const passed = CHECKS.filter((c) => lastResults()[c.id]).length

  const type = (value: string) => {
    setPassword(value)
    action.setError("")
  }
  const go = (create: boolean) => {
    type("")
    setCreating(create)
  }
  const shared = { session, action, password, setPassword: type }
  // While you choose a password the rings show its strength; otherwise they turn as you type.
  const progress = view === "create" && password ? strength(password).score + 1 : 0

  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden">
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <Aurora colorStops={AURORA} amplitude={1.1} blend={0.65} speed={0.45} />
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-[#0f0c1299] via-45% to-background to-90%" />
      </div>

      <header className="flex items-center gap-3 px-6 py-6 sm:px-10">
        <Logo />
        <span className="flex-1 font-display text-base font-medium">Latch</span>
        <span className="flex items-center gap-2 rounded-full border bg-background/40 px-3.5 py-1.5 text-xs backdrop-blur-md">
          {passed === CHECKS.length ? <ShieldCheck className="size-4 text-good" /> : <ShieldAlert className="size-4 text-warn" />}
          {passed} of {CHECKS.length} checks passed
        </span>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 content-center items-center gap-8 px-6 pb-12 sm:px-10 lg:grid-cols-2 lg:gap-20">
        <motion.div
          key={shake}
          animate={shake ? { x: [0, -14, 12, -8, 5, 0] } : {}}
          transition={{ duration: 0.45 }}
          className="mx-auto w-44 sm:w-60 lg:w-full lg:max-w-[29rem]"
        >
          <Dial progress={progress} spin={password.length} busy={action.busy}>
            {progress === 5 ? (
              <LockKeyholeOpen className="size-[13%] text-primary" />
            ) : (
              <LockKeyhole className="size-[13%] text-foreground/80" />
            )}
          </Dial>
        </motion.div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={view}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.2 }}
            className="mx-auto w-full max-w-md lg:mx-0"
          >
            {view === "start" && <Start {...shared} onCreate={() => go(true)} />}
            {view === "create" && <Create {...shared} onBack={() => go(false)} />}
            {view === "unlock" && <Unlock {...shared} state={state} />}
          </motion.section>
        </AnimatePresence>
      </div>
    </main>
  )
}

/** Shared wrapper for actions: busy state and error text. Cancelling a system dialog is not an error. */
function useAction(onFail: () => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const fail = (message: string) => {
    setError(message)
    onFail()
  }
  const run = async (fn: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError("")
    try {
      await fn()
    } catch (e) {
      if (!isAbort(e)) fail(e instanceof Error && e.message ? e.message : "That didn't work. Please try again")
    }
    setBusy(false)
  }
  return { busy, error, setError, fail, run }
}
type Action = ReturnType<typeof useAction>
interface ViewProps {
  session: VaultSession
  action: Action
  password: string
  setPassword: (value: string) => void
}

const Title = ({ children }: { children: React.ReactNode }) => (
  <h1 className="font-display text-3xl leading-[1.15] font-medium tracking-tight text-balance sm:text-4xl">{children}</h1>
)

function ErrorText({ children }: { children: string }) {
  if (!children) return null
  return (
    <p role="alert" className="animate-in text-sm text-[#ff9dab] fade-in slide-in-from-top-1">
      {children}
    </p>
  )
}

function OpenButton({ session, action, label, variant }: Pick<ViewProps, "session" | "action"> & {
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
        className="h-13 w-full"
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

function Start({ session, action, onCreate }: ViewProps & { onCreate: () => void }) {
  return (
    <>
      <Title>
        Your passwords
        <br />
        <DecryptedText
          text="stay with you"
          animateOn="view"
          sequential
          speed={35}
          characters="#%&*+=?@$abcdefghik"
          className="text-primary"
          encryptedClassName="text-rose"
        />
      </Title>
      <p className="mt-5 text-lg leading-relaxed text-pretty text-foreground/80">
        One encrypted file, in a folder you choose. Only your master password opens it.
      </p>
      <div className="mt-8 space-y-3">
        <Button size="lg" className="h-13 w-full" onClick={onCreate}>
          <FilePlus2 /> Create a vault
        </Button>
        <OpenButton session={session} action={action} label="Open an existing one" variant="secondary" />
        <ErrorText>{action.error}</ErrorText>
      </div>
      {!canUseDisk && (
        <p className="mt-5 flex gap-2 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" />
          This browser can't save straight to a file, so you'll need to download the vault after making changes. Chrome, Edge
          and other desktop Chromium browsers save automatically.
        </p>
      )}
    </>
  )
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

function Create({ session, action, password, setPassword, onBack }: ViewProps & { onBack: () => void }) {
  const [repeat, setRepeat] = useState("")
  const [sealing, setSealing] = useState<SealingState | null>(null)
  const open = useRef<() => void>(() => {})
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const problem = masterProblem(password) ?? (password !== repeat ? "Passwords don't match" : null)
    if (problem) return action.fail(problem)
    void action.run(async () => {
      try {
        let name = ""
        open.current = await session.create(password, async (step, fileName) => {
          name = fileName
          setSealing({ step, fileName })
          // Long enough to read the step; also lets the browser paint before the heavy key derivation.
          await pause(750)
        })
        setSealing({ step: "done", fileName: name })
      } catch (e) {
        setSealing(null)
        throw e
      }
    })
  }
  return (
    <>
      <button type="button" onClick={onBack} className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Back
      </button>
      <Title>Choose a master password</Title>
      <form onSubmit={submit} className="panel relative mt-6 flex flex-col gap-4 rounded-3xl p-6 backdrop-blur-xl">
        <div className="space-y-2">
          <Label htmlFor="master">Master password</Label>
          <PasswordInput id="master" autoFocus className="h-12" value={password} onChange={(e) => setPassword(e.target.value)} />
          <StrengthMeter password={password} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="repeat">Repeat it</Label>
          <PasswordInput
            id="repeat"
            className="h-12"
            value={repeat}
            onChange={(e) => {
              setRepeat(e.target.value)
              action.setError("")
            }}
          />
        </div>
        <p className="rounded-xl bg-warn/10 px-4 py-3 text-sm leading-relaxed text-warn">
          This password is permanent: it can't be changed or recovered. Write it down and keep it somewhere safe.
        </p>
        <ErrorText>{action.error}</ErrorText>
        <Button size="lg" className="h-13 w-full" disabled={action.busy}>
          {action.busy ? <LoaderCircle className="animate-spin" /> : <FilePlus2 />}
          {canUseDisk ? "Choose a folder and create" : "Create and download vault"}
        </Button>
        <BorderBeam size={120} duration={9} colorFrom="#ff9468" colorTo="#e0648f" />
      </form>
      {sealing && <SealingPortal {...sealing} onOpen={() => open.current()} />}
    </>
  )
}

function Unlock({ session, state, action, password, setPassword }: ViewProps & { state: SessionState }) {
  return (
    <>
      <Title>Vault is locked</Title>
      <p className="mt-3 truncate font-mono text-sm text-foreground/75">{state.fileName}</p>
      <form
        className="panel relative mt-6 flex flex-col gap-4 rounded-3xl p-6 backdrop-blur-xl"
        onSubmit={(e) => {
          e.preventDefault()
          if (password) void action.run(() => session.unlock(password))
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="unlock">Master password</Label>
          <PasswordInput
            id="unlock"
            autoFocus
            className="h-12"
            value={password}
            aria-invalid={!!action.error}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {state.dirty && (
          <p className="text-sm leading-relaxed text-warn">
            Your latest changes are not in the file yet. Keep this tab open, unlock the vault and save them.
          </p>
        )}
        <ErrorText>{action.error}</ErrorText>
        <Button size="lg" className="h-13 w-full" disabled={action.busy || !password}>
          {action.busy && <LoaderCircle className="animate-spin" />} Unlock
        </Button>
        <BorderBeam size={120} duration={9} colorFrom="#ff9468" colorTo="#e0648f" />
      </form>
      {!state.dirty && (
        <div className="mt-3 grid gap-1 sm:grid-cols-2">
          <OpenButton session={session} action={action} label="Choose another file" variant="ghost" />
          <Button variant="ghost" size="lg" className="h-13" disabled={action.busy} onClick={() => session.forget()}>
            <FilePlus2 /> Create a new vault
          </Button>
        </div>
      )}
    </>
  )
}
