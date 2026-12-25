import { RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Ambient } from "@/components/ambient"
import { CheckList } from "@/components/check-list"
import { Dial } from "@/components/dial"
import { LangSwitch } from "@/components/lang-switch"
import { t } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { CHECKS, runChecks, type Results } from "@/lib/checks"

export function SecurityCheck({ onDone }: { onDone: () => void }) {
  const [results, setResults] = useState<Results>({})
  const started = useRef(false)
  const count = Object.keys(results).length
  const passed = CHECKS.filter((c) => results[c.id]).length
  const failed = CHECKS.filter((c) => results[c.id] === false)
  const finished = count === CHECKS.length

  const run = useCallback(async () => {
    setResults({})
    const all = await runChecks(80, setResults)
    if (Object.values(all).every(Boolean)) setTimeout(onDone, 350)
  }, [onDone])

  useEffect(() => {
    if (started.current) return
    started.current = true
    void run()
  }, [run])

  return (
    <main
      className="dusk relative isolate grid min-h-dvh place-items-center px-6 py-10"
    >
      <Ambient />
      <LangSwitch className="absolute top-6 right-6 sm:right-10" />
      <div className="flex w-full max-w-sm flex-col items-center">
        <Dial progress={passed} className="w-48 sm:w-56">
          {finished && failed.length ? (
            <ShieldAlert className="size-9 text-[#ff8b9a]" />
          ) : (
            <ShieldCheck key={String(finished)} className={finished ? "pop size-9 text-primary" : "size-9 text-muted-foreground"} />
          )}
        </Dial>
        <h1 role="status" className="mt-8 text-center text-2xl font-semibold tracking-tight">
          {!finished ? t("checking") : failed.length ? t("checkFail") : t("checkOk")}
        </h1>
        <CheckList
          className="mt-7"
          rows={CHECKS.map((c, i) => ({
            id: c.id,
            label: t(c.label),
            state: c.id in results ? (results[c.id] ? "ok" : "failed") : i === count ? "running" : "waiting",
          }))}
        />
        {finished && failed.length > 0 && (
          <div className="mt-7 w-full space-y-3">
            {failed.map((c) => (
              <p key={c.id} className="rounded-xl bg-destructive/15 px-4 py-3 text-sm leading-relaxed text-[#ffb3bd]">
                {t(c.problem)}
              </p>
            ))}
            <Button className="w-full" onClick={run}>
              <RefreshCw /> {t("checkAgain")}
            </Button>
            <Button variant="ghost" className="w-full text-muted-foreground" onClick={onDone}>
              {t("continueAnyway")}
            </Button>
          </div>
        )}
      </div>
    </main>
  )
}
