import { CloudOff, HardDrive, KeyRound, LockKeyhole, type LucideIcon } from "lucide-react"
import { motion } from "motion/react"
import { createPortal } from "react-dom"
import { CheckList } from "@/components/check-list"
import { Dial } from "@/components/dial"
import { Button } from "@/components/ui/button"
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
    ["key", "Turning your password into a key"],
    ["encrypt", "Encrypting the vault"],
    ["write", canUseDisk ? `Writing ${fileName} to your disk` : `Downloading ${fileName}`],
    ["verify", canUseDisk ? "Reading it back to be sure it opens" : "Making sure it opens"],
  ]
  const facts: [LucideIcon, string, string][] = [
    [CloudOff, "It is never sent anywhere", "There is no server, and your browser blocks this page from sending data."],
    [HardDrive, "It is stored only on your computer", `Everything is in ${fileName}, in the folder you chose. Latch keeps no other copy.`],
    [KeyRound, "Nobody opens it without your password", "The file is unreadable without it. Latch can't open it, reset it or change it."],
  ]
  return (
    <motion.div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="sealing-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="dusk fixed inset-0 z-50 overflow-y-auto"
    >
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center px-6 py-10">
        <motion.div layout transition={{ duration: 0.5 }} className={done ? "w-40" : "w-64 sm:w-72"}>
          <Dial progress={at + (done ? 1 : 0)} busy={!done}>
            <LockKeyhole className={done ? "size-7 text-primary" : "size-10 text-muted-foreground"} />
          </Dial>
        </motion.div>
        <h1 id="sealing-title" role="status" className="mt-7 text-center font-display text-2xl leading-tight font-medium tracking-tight">
          {done ? "This vault is yours alone" : "Sealing your vault"}
        </h1>
        {!done ? (
          <CheckList
            className="mt-7"
            rows={steps.map(([id, label], i) => ({ id, label, state: i < at ? "ok" : i === at ? "running" : "waiting" }))}
          />
        ) : (
          <>
            <ul className="mt-7 w-full space-y-3">
              {facts.map(([Icon, title, text], i) => (
                <motion.li
                  key={title}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 + i * 0.28, type: "spring", stiffness: 160, damping: 20 }}
                  className="panel flex gap-4 rounded-2xl p-4"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                    <Icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-medium">{title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{text}</span>
                  </span>
                </motion.li>
              ))}
            </ul>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }} className="mt-7 w-full">
              <Button autoFocus size="lg" className="h-12 w-full" onClick={onOpen}>
                Open my vault
              </Button>
            </motion.div>
          </>
        )}
      </div>
    </motion.div>
  )
}

/** Rendered on <body>: an ancestor with a transform would otherwise trap the fixed overlay. */
export const SealingPortal = (props: SealingState & { onOpen: () => void }) => createPortal(<Sealing {...props} />, document.body)
