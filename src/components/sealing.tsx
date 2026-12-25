import { CloudOff, HardDrive, KeyRound, LockKeyhole, type LucideIcon } from "lucide-react"
import { createPortal } from "react-dom"
import { Ambient } from "@/components/ambient"
import { CheckList } from "@/components/check-list"
import { DecryptText } from "@/components/decrypt-text"
import { Dial } from "@/components/dial"
import { Button } from "@/components/ui/button"
import { t } from "@/lib/i18n"
import { canUseDisk } from "@/lib/file"
import type { CreateStep } from "@/lib/session"

export interface SealingState {
  step: CreateStep | "done"
  fileName: string
}

const ORDER: SealingState["step"][] = ["key", "encrypt", "write", "verify", "done"]

/** Full-screen progress while the vault file is made, then a confirmation of where the data lives. */
function Sealing({ step, fileName, onOpen }: SealingState & { onOpen: () => void }) {
  const at = ORDER.indexOf(step)
  const done = step === "done"
  const steps: [CreateStep, string][] = [
    ["key", t("stepKey")],
    ["encrypt", t("stepEncrypt")],
    ["write", t(canUseDisk ? "stepWrite" : "stepDownload", { file: fileName })],
    ["verify", t(canUseDisk ? "stepVerify" : "stepVerifyManual")],
  ]
  const facts: [LucideIcon, string, string][] = [
    [CloudOff, t("factSent"), t("factSentText")],
    [HardDrive, t("factStored"), t("factStoredText", { file: fileName })],
    [KeyRound, t("factKey"), t("factKeyText")],
  ]
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="sealing-title"
      className="page dusk isolate fixed inset-0 z-50 overflow-y-auto"
    >
      <Ambient />
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center px-6 py-10">
        <Dial progress={at + (done ? 1 : 0)} className="w-40">
          <LockKeyhole key={String(done)} className={done ? "pop size-7 text-primary" : "size-7 text-muted-foreground"} />
        </Dial>
        <h1 id="sealing-title" role="status" className="mt-7 text-center text-2xl leading-tight font-semibold tracking-tight">
          <DecryptText key={String(done)} text={t(done ? "sealed" : "sealing")} delay={0} />
        </h1>
        {!done ? (
          <CheckList
            className="mt-7"
            rows={steps.map(([id, label], i) => ({ id, label, state: i < at ? "ok" : i === at ? "running" : "waiting" }))}
          />
        ) : (
          <>
            <ul className="stagger mt-7 w-full space-y-3">
              {facts.map(([Icon, title, text]) => (
                <li
                  key={title}
                  className="panel flex gap-4 rounded-xl p-4"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                    <Icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-medium">{title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-7 w-full">
              <Button autoFocus size="lg" className="h-12 w-full" onClick={onOpen}>
                {t("openMyVault")}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/** Rendered on <body>: an ancestor with a transform would otherwise trap the fixed overlay. */
export const SealingPortal = (props: SealingState & { onOpen: () => void }) => createPortal(<Sealing {...props} />, document.body)
