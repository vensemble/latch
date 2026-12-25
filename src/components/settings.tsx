import { Archive, Download, FolderInput, FolderOpen, LockKeyhole, TriangleAlert, Upload } from "lucide-react"
import { useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { Busy } from "@/components/busy"
import { ExportDialog } from "@/components/export-dialog"
import { PageHeader } from "@/components/hero"
import { ImportDialog, type ImportSource } from "@/components/import-dialog"
import { LangSwitch } from "@/components/lang-switch"
import { TwoStep } from "@/components/two-step"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { KEEP, type Backup } from "@/lib/backup"
import { canUseDisk, fileBytes, isAbort, readBytes } from "@/lib/file"
import { getLang, t } from "@/lib/i18n"
import { setMotion, useMotion } from "@/lib/motion"
import type { SessionState, VaultSession } from "@/lib/session"
import type { Settings as Prefs, VaultData } from "@/lib/vault"

const when = (time: number) => new Date(time).toLocaleString(getLang(), { dateStyle: "medium", timeStyle: "short" })

const Panel = ({ title, text, className = "", children }: { title: string; text?: string; className?: string; children: ReactNode }) => (
  <section className={`panel flex flex-col gap-4 rounded-2xl p-5 sm:p-6 ${className}`}>
    <div>
      <h2 className="font-medium">{title}</h2>
      {text && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>}
    </div>
    {children}
  </section>
)

export function Settings({ session, state, data }: { session: VaultSession; state: SessionState; data: VaultData }) {
  const file = useRef<HTMLInputElement>(null)
  const [exporting, setExporting] = useState(false)
  const [source, setSource] = useState<ImportSource | null>(null)
  const motion = useMotion()
  const prefs = data.settings
  const setPrefs = (patch: Partial<Prefs>) => session.mutate((d) => ({ ...d, settings: { ...d.settings, ...patch } }))

  /** Runs an action and reports a failure once, in words. Closing a system dialog is not a failure. */
  const attempt = async (run: () => Promise<void>, message: string) => {
    try {
      await run()
    } catch (e) {
      if (!isAbort(e)) toast.error(message)
    }
  }
  const toggle = (id: string, label: string, key: "clearClipboard" | "lockOnHide") => (
    <div className="flex items-center justify-between gap-4">
      <Label htmlFor={id} className="leading-snug font-normal">
        {label}
      </Label>
      <Switch id={id} checked={prefs[key]} onCheckedChange={(v) => setPrefs({ [key]: v })} />
    </div>
  )

  return (
    <div className="stagger mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <PageHeader title={t("settings")} text={`${state.fileName}, ${t("itemsCount", { count: data.items.length })}`} />
      <TwoStep session={session} state={state} />
      <div className="stagger grid gap-4 lg:grid-cols-2">
        {canUseDisk && <Backups session={session} state={state} attempt={attempt} onRestore={setSource} />}

        <Panel title={t("transfer")} text={t("transferText")}>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setExporting(true)}>
              <Upload /> {t("exportAll")}
            </Button>
            <Button variant="secondary" onClick={() => file.current?.click()}>
              <Download /> {t("importFile")}
            </Button>
            <input
              ref={file}
              type="file"
              accept=".latch,.json,.csv"
              hidden
              data-testid="import"
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ""
                if (f) void attempt(async () => setSource({ name: f.name, bytes: await fileBytes(f) }), t("errRead"))
              }}
            />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">{t("importFormats")}</p>
        </Panel>

        <Panel title={t("security")}>
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="autolock" className="leading-snug font-normal">
              {t("autoLock")}
            </Label>
            <Select value={String(prefs.autoLockMinutes)} onValueChange={(v) => setPrefs({ autoLockMinutes: Number(v) })}>
              <SelectTrigger id="autolock" className="w-32 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 5, 15, 30, 60].map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {t("minutes", { n: m })}
                  </SelectItem>
                ))}
                <SelectItem value="0">{t("never")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {toggle("hide", t("lockOnHide"), "lockOnHide")}
          {toggle("clip", t("clearClipboard"), "clearClipboard")}
        </Panel>

        <Panel title={t("vaultFile")} text={t("vaultFileText")}>
          <div className="flex flex-wrap gap-2">
            {canUseDisk && (
              <Button
                variant="secondary"
                onClick={() =>
                  attempt(async () => {
                    await session.moveTo()
                    toast.success(t("moved"), { description: t("movedText") })
                  }, t("errMove"))
                }
              >
                <FolderInput /> {t("moveVault")}
              </Button>
            )}
            <Button variant="secondary" onClick={() => attempt(() => session.downloadCopy(), t("errSave"))}>
              <Download /> {t("downloadCopy")}
            </Button>
          </div>
        </Panel>

        <Panel title={t("appearance")}>
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm">{t("language")}</span>
            <LangSwitch />
          </div>
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="motion" className="leading-snug font-normal">
              {t("animations")}
            </Label>
            <Switch id="motion" checked={motion} onCheckedChange={setMotion} />
          </div>
        </Panel>

        <section className="panel flex gap-4 rounded-2xl p-5 sm:p-6">
          <LockKeyhole className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
          <div>
            <h2 className="font-medium">{t("masterPassword")}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("masterText")}</p>
          </div>
        </section>
      </div>
      {exporting && <ExportDialog session={session} data={data} onClose={() => setExporting(false)} />}
      {source && <ImportDialog session={session} data={data} source={source} onClose={() => setSource(null)} />}
    </div>
  )
}

function Backups({ session, state, attempt, onRestore }: {
  session: VaultSession
  state: SessionState
  attempt: (run: () => Promise<void>, message: string) => Promise<void>
  onRestore: (source: ImportSource) => void
}) {
  const [busy, setBusy] = useState(false)
  const [list, setList] = useState<Backup[] | null>(null)
  const { backup } = state
  const run = async (job: () => Promise<void>) => {
    setBusy(true)
    await attempt(job, t("backupFailed"))
    setBusy(false)
  }
  const now = () =>
    run(async () => {
      if (!(await session.backup(true))) throw new Error()
      toast.success(t("backupDone"))
    })
  return (
    <Panel title={t("backups")} text={`${t("backupsText", { n: KEEP })} ${backup ? "" : t("backupsTip")}`}>
      {!backup ? (
        <Button className="self-start" disabled={busy} onClick={() => run(() => session.chooseBackupFolder())}>
          <FolderOpen /> {t("chooseFolder")}
        </Button>
      ) : (
        <>
          <div className="space-y-1 rounded-xl bg-background/50 px-4 py-3 text-sm">
            <p className="truncate">{t("backupFolder", { name: backup.folder })}</p>
            <p className="text-muted-foreground">{backup.last ? t("backupLast", { date: when(backup.last) }) : t("backupNone")}</p>
            {!backup.ok && (
              <p className="flex gap-2 pt-1 text-warn">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {t("backupPaused")}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={busy} onClick={now}>
              {busy ? <Busy /> : <Archive />} {t(backup.ok ? "backUpNow" : "allowAccess")}
            </Button>
            <Button variant="secondary" onClick={() => attempt(async () => setList(await session.backups()), t("errAccess"))}>
              {t("restoreBackup")}
            </Button>
            <Button variant="ghost" onClick={() => session.stopBackups()}>
              {t("stopBackups")}
            </Button>
          </div>
        </>
      )}
      {list && (
        <Dialog open onOpenChange={(open) => !open && setList(null)}>
          <DialogContent className="rounded-2xl bg-card sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("restoreBackup")}</DialogTitle>
              <DialogDescription>{list.length ? t("backupFolder", { name: backup?.folder ?? "" }) : t("backupsNone")}</DialogDescription>
            </DialogHeader>
            <ul className="max-h-80 divide-y overflow-y-auto">
              {list.map((b) => (
                <li key={b.name}>
                  <button
                    className="w-full rounded-lg px-2 py-3 text-left transition-colors outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    onClick={() =>
                      attempt(async () => {
                        onRestore({ name: b.name, bytes: await readBytes(b.handle) })
                        setList(null)
                      }, t("errRead"))
                    }
                  >
                    <span className="block font-medium">{when(b.time)}</span>
                    <span className="block truncate font-mono text-xs text-muted-foreground">{b.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </DialogContent>
        </Dialog>
      )}
    </Panel>
  )
}
