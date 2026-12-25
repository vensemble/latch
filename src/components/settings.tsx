import { Download, FolderInput, LockKeyhole, Upload } from "lucide-react"
import { useRef, type ReactNode } from "react"
import { toast } from "sonner"
import { Hero, HeroTitle } from "@/components/hero"
import { LangSwitch } from "@/components/lang-switch"
import { findTag, makeTag } from "@/components/tags"
import { TwoStep } from "@/components/two-step"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { importCsv } from "@/lib/csv"
import { canUseDisk, isAbort } from "@/lib/file"
import { t } from "@/lib/i18n"
import type { SessionState, VaultSession } from "@/lib/session"
import type { Settings as Prefs, VaultData } from "@/lib/vault"

const MAX_CSV = 20 * 1024 * 1024

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="panel space-y-4 rounded-3xl p-5 sm:p-6">
    <h3 className="font-medium">{title}</h3>
    {children}
  </section>
)

export function Settings({ session, state, data }: { session: VaultSession; state: SessionState; data: VaultData }) {
  const file = useRef<HTMLInputElement>(null)
  const prefs = data.settings
  const setPrefs = (patch: Partial<Prefs>) => session.mutate((d) => ({ ...d, settings: { ...d.settings, ...patch } }))

  const move = async () => {
    try {
      await session.moveTo()
      toast.success(t("moved"), { description: t("movedText") })
    } catch (e) {
      if (!isAbort(e)) toast.error(t("errMove"))
    }
  }
  const load = async (f: File) => {
    try {
      if (f.size > MAX_CSV) throw new Error(t("errCsvBig"))
      const { items, skipped, folders } = importCsv(await f.text())
      session.mutate((d) => {
        const tags = [...d.tags]
        const tagged = items.map((item) => {
          const folder = folders.get(item.id)
          if (!folder) return item
          let tag = findTag(folder.slice(0, 40), tags)
          if (!tag) tags.push((tag = makeTag(folder, tags)))
          return { ...item, tags: [tag.id] }
        })
        return { ...d, tags, items: [...d.items, ...tagged] }
      })
      toast.success(t(skipped ? "importedSkipped" : "imported", { n: items.length, skipped }), {
        description: t("importedText"),
        duration: 12_000,
      })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("errRead"))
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
    <div className="mx-auto grid max-w-5xl animate-in gap-4 p-3 duration-300 fade-in slide-in-from-bottom-2 sm:p-5 lg:grid-cols-2">
      <Hero className="flex flex-wrap items-end justify-between gap-6 pt-14 sm:pt-20 lg:col-span-2">
        <div className="min-w-0">
          <HeroTitle>{t("settings")}</HeroTitle>
          <p className="mt-2 truncate font-mono text-sm text-foreground/85">
            {state.fileName}, {t("itemsCount", { count: data.items.length })}
          </p>
        </div>
        <LangSwitch />
      </Hero>
      <div className="lg:col-span-2">
        <TwoStep session={session} state={state} />
      </div>

      <Panel title={t("vaultFile")}>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("vaultFileText")}
        </p>
        <div className="flex flex-wrap gap-2">
          {canUseDisk && (
            <Button variant="secondary" onClick={move}>
              <FolderInput /> {t("moveVault")}
            </Button>
          )}
          <Button variant="secondary" onClick={() => session.downloadCopy()}>
            <Download /> {t("downloadCopy")}
          </Button>
          <Button variant="secondary" onClick={() => file.current?.click()}>
            <Upload /> {t("importCsv")}
          </Button>
          <input
            ref={file}
            type="file"
            accept=".csv,text/csv"
            hidden
            data-testid="csv"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ""
              if (f) void load(f)
            }}
          />
        </div>
        <p className="text-xs text-muted-foreground">{t("importHint")}</p>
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

      <section className="panel flex gap-4 rounded-3xl p-5 sm:p-6 lg:col-span-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
          <LockKeyhole className="size-5" />
        </span>
        <div>
          <h3 className="font-medium">{t("masterPassword")}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("masterText")}</p>
        </div>
      </section>
    </div>
  )
}
