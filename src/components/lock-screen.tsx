import {
  ArrowLeft, Check, FilePlus2, FolderOpen, Info, KeyRound, LoaderCircle, LockKeyhole, LockKeyholeOpen, ShieldAlert,
  ShieldCheck, TriangleAlert,
} from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import Aurora from "@/components/Aurora"
import DecryptedText from "@/components/DecryptedText"
import { Dial } from "@/components/dial"
import { LangSwitch } from "@/components/lang-switch"
import { Logo } from "@/components/logo"
import { PasswordInput, StrengthMeter } from "@/components/password-input"
import { SealingPortal, type SealingState } from "@/components/sealing"
import { BorderBeam } from "@/components/ui/border-beam"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { CHECKS, lastResults } from "@/lib/checks"
import { WrongPasswordError } from "@/lib/crypto"
import { canUseDisk, isAbort } from "@/lib/file"
import { getLang, t } from "@/lib/i18n"
import { MASTER_MIN_LENGTH, masterProblem, strength } from "@/lib/password"
import type { SessionState, VaultSession } from "@/lib/session"
import { cn } from "@/lib/utils"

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
        <Aurora colorStops={AURORA} amplitude={1.2} blend={0.7} speed={0.45} />
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-[#0f0c1280] via-50% to-background" />
        <div className="absolute -bottom-1/3 -left-1/4 size-[70vw] rounded-full bg-[#5b4bb3] opacity-20 blur-[120px]" />
        <div className="grain absolute inset-0" />
      </div>

      <header className="relative z-10 flex items-center gap-3 px-5 py-5 sm:px-10 sm:py-7">
        <Logo />
        <span className="flex-1 font-display text-base font-medium">Latch</span>
        <span className="flex items-center gap-2 rounded-full border bg-background/40 px-3 py-1.5 text-xs backdrop-blur-md" title={t("checksPassed", { n: passed, total: CHECKS.length })}>
          {passed === CHECKS.length ? <ShieldCheck className="size-4 text-good" /> : <ShieldAlert className="size-4 text-warn" />}
          <span className="hidden sm:inline">{t("checksPassed", { n: passed, total: CHECKS.length })}</span>
          <span className="sm:hidden">
            {passed}/{CHECKS.length}
          </span>
        </span>
        <LangSwitch />
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 content-center items-center gap-6 px-5 pb-10 sm:px-10 lg:grid-cols-[1.2fr_1fr] lg:gap-12">
        <motion.div
          key={shake}
          animate={shake ? { x: [0, -16, 13, -9, 5, 0] } : {}}
          transition={{ duration: 0.45 }}
          className="mx-auto w-44 sm:w-60 lg:mx-0 lg:w-[min(50vw,82dvh,44rem)] lg:justify-self-center"
        >
          <Dial tilt progress={progress} spin={password.length} busy={action.busy}>
            {progress === 5 ? (
              <LockKeyholeOpen className="size-[12%] text-primary" />
            ) : (
              <LockKeyhole className="size-[12%] text-foreground/85" />
            )}
          </Dial>
        </motion.div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={view}
            initial={{ opacity: 0, y: 22, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="relative mx-auto w-full max-w-[27rem] rounded-[2rem] border bg-[#17121dd9] p-6 shadow-[inset_0_1px_0_#ffffff1f,0_50px_100px_-30px_#000] backdrop-blur-2xl sm:p-9"
          >
            {view === "start" && <Start {...shared} onCreate={() => go(true)} />}
            {view === "create" && <Create {...shared} onBack={() => go(false)} />}
            {view === "unlock" && <Unlock {...shared} state={state} onCreate={() => go(true)} />}
            <BorderBeam size={170} duration={10} colorFrom="#ff9468" colorTo="#b18cf5" />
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
      if (!isAbort(e)) fail(e instanceof Error && e.message ? e.message : t("errGeneric"))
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

const Title = ({ children }: { children: ReactNode }) => (
  <h1 className="font-display text-[1.7rem] leading-[1.18] font-medium tracking-tight text-balance sm:text-[2rem]">{children}</h1>
)

function ErrorText({ children }: { children: string }) {
  if (!children) return null
  return (
    <p role="alert" className="flex animate-in gap-2 rounded-xl bg-destructive/15 px-3.5 py-2.5 text-sm text-[#ffb3bd] fade-in slide-in-from-top-1">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  )
}

/** Main call to action, with light sliding across on hover. */
const Primary = ({ className, children, ...props }: React.ComponentProps<typeof Button>) => (
  <Button
    size="lg"
    className={cn(
      "group relative h-13 w-full overflow-hidden rounded-2xl bg-linear-to-r from-[#ffa57c] to-[#ff8465] text-[0.95rem] shadow-[0_14px_34px_-14px_#ff9468b0,inset_0_1px_0_#ffffff70] hover:brightness-105",
      className,
    )}
    {...props}
  >
    <span aria-hidden="true" className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-20 bg-white/35 blur-md transition-transform duration-700 group-hover:translate-x-[520%]" />
    {children}
  </Button>
)

function OpenButton({ session, action, label, variant, className }: Pick<ViewProps, "session" | "action"> & {
  label: string
  variant: "secondary" | "ghost"
  className?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button
        type="button"
        size="lg"
        variant={variant}
        className={cn("h-13 w-full rounded-2xl", className)}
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
        {t("hero1")}
        <br />
        <DecryptedText
          key={getLang()}
          text={t("hero2")}
          animateOn="view"
          sequential
          speed={35}
          characters="#%&*+=?@$abcdefghik"
          className="text-primary"
          encryptedClassName="text-rose"
        />
      </Title>
      <p className="mt-4 leading-relaxed text-pretty text-foreground/75">{t("heroText")}</p>
      <div className="mt-8 space-y-3">
        <Primary onClick={onCreate}>
          <FilePlus2 /> {t("createVault")}
        </Primary>
        <OpenButton session={session} action={action} label={t("openExisting")} variant="secondary" />
        <ErrorText>{action.error}</ErrorText>
      </div>
      {!canUseDisk && (
        <p className="mt-5 flex gap-2 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" />
          {t("manualNote")}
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
  const rules: [boolean, string][] = [
    [password.length >= MASTER_MIN_LENGTH, t("ruleLength", { count: MASTER_MIN_LENGTH })],
    [strength(password).score >= 2, t("ruleStrong")],
    [!!password && password === repeat, t("ruleMatch")],
  ]
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const problem = masterProblem(password) ?? (password !== repeat ? t("errMismatch") : null)
    if (problem) return action.fail(problem)
    void action.run(async () => {
      try {
        let name = ""
        open.current = await session.create(password, async (step, fileName) => {
          name = fileName
          setSealing({ step, fileName })
          // Long enough to read each step.
          await pause(700)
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
      <button type="button" onClick={onBack} className="mb-4 flex items-center gap-1.5 rounded text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowLeft className="size-4" /> {t("back")}
      </button>
      <Title>{t("chooseMaster")}</Title>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        <div className="space-y-2">
          <Label htmlFor="master">{t("masterPassword")}</Label>
          <PasswordInput id="master" autoFocus className="h-12 rounded-xl" value={password} onChange={(e) => setPassword(e.target.value)} />
          <StrengthMeter password={password} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="repeat">{t("repeat")}</Label>
          <PasswordInput
            id="repeat"
            className="h-12 rounded-xl"
            value={repeat}
            onChange={(e) => {
              setRepeat(e.target.value)
              action.setError("")
            }}
          />
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
          {rules.map(([ok, label]) => (
            <li key={label} className={cn("flex items-center gap-1.5 transition-colors", ok ? "text-good" : "text-muted-foreground")}>
              <span className={cn("grid size-4 place-items-center rounded-full border transition-colors", ok && "border-transparent bg-good/25")}>
                {ok && <Check className="size-2.5" strokeWidth={4} />}
              </span>
              {label}
            </li>
          ))}
        </ul>
        <p className="flex gap-2.5 rounded-xl bg-warn/10 px-3.5 py-3 text-sm leading-relaxed text-warn">
          <KeyRound className="mt-0.5 size-4 shrink-0" />
          {t("permanent")}
        </p>
        <ErrorText>{action.error}</ErrorText>
        <Primary disabled={action.busy}>
          {action.busy ? <LoaderCircle className="animate-spin" /> : <FilePlus2 />}
          {t(canUseDisk ? "createHere" : "createDownload")}
        </Primary>
      </form>
      {sealing && <SealingPortal {...sealing} onOpen={() => open.current()} />}
    </>
  )
}

/** Wrong guesses in a row, kept while the tab is open. From the third one each guess costs a growing wait. */
let misses = 0
let blockedUntil = 0

function Unlock({ session, state, action, password, setPassword, onCreate }: ViewProps & { state: SessionState; onCreate: () => void }) {
  const [now, setNow] = useState(Date.now)
  const wait = Math.max(0, Math.ceil((blockedUntil - now) / 1000))
  useEffect(() => {
    if (!wait) return
    const timer = setTimeout(() => setNow(Date.now()), 250)
    return () => clearTimeout(timer)
  }, [wait, now])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!password || Date.now() < blockedUntil) return
    void action.run(async () => {
      try {
        await session.unlock(password)
        misses = 0
      } catch (error) {
        if (error instanceof WrongPasswordError && ++misses >= 3) {
          blockedUntil = Date.now() + Math.min(60, 5 * 2 ** (misses - 3)) * 1000
          setNow(Date.now())
        }
        throw error
      }
    })
  }
  return (
    <>
      <Title>{t("lockedTitle")}</Title>
      <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border bg-background/40 px-3 py-1 font-mono text-xs text-foreground/80">
        <LockKeyhole className="size-3.5 shrink-0 text-primary" />
        <span className="truncate">{state.fileName}</span>
      </p>
      <form className="mt-7 flex flex-col gap-4" onSubmit={submit}>
        <div className="space-y-2">
          <Label htmlFor="unlock">{t("masterPassword")}</Label>
          <PasswordInput
            id="unlock"
            autoFocus
            className="h-13 rounded-xl"
            value={password}
            aria-invalid={!!action.error}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {state.dirty && <p className="text-sm leading-relaxed text-warn">{t("unsavedLocked")}</p>}
        <ErrorText>{action.error}</ErrorText>
        <Primary disabled={action.busy || !password || wait > 0}>
          {action.busy ? <LoaderCircle className="animate-spin" /> : <LockKeyholeOpen />}
          {wait ? t("waitSeconds", { n: wait }) : t("unlock")}
        </Primary>
      </form>
      {!state.dirty && (
        <div className="mt-4 grid grid-cols-2 gap-2 border-t pt-4">
          <OpenButton session={session} action={action} label={t("otherFile")} variant="ghost" className="h-11 px-2" />
          <Button
            variant="ghost"
            size="lg"
            className="h-11 rounded-2xl px-2"
            disabled={action.busy}
            onClick={() => {
              void session.forget()
              onCreate()
            }}
          >
            <FilePlus2 /> {t("newVault")}
          </Button>
        </div>
      )}
    </>
  )
}
