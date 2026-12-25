import { Download, FolderInput, LockKeyhole, Upload } from "lucide-react"
import { useRef } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { importCsv } from "@/lib/csv"
import { canUseDisk, isAbort } from "@/lib/file"
import type { SessionState, VaultSession } from "@/lib/session"
import type { Settings as Prefs, VaultData } from "@/lib/vault"

export function Settings({ session, state, data }: { session: VaultSession; state: SessionState; data: VaultData }) {
  const file = useRef<HTMLInputElement>(null)
  const prefs = data.settings
  const setPrefs = (patch: Partial<Prefs>) => session.mutate((d) => ({ ...d, settings: { ...d.settings, ...patch } }))

  const move = async () => {
    try {
      await session.moveTo()
      toast.success("Vault saved to the new location", { description: "The old file is still there; you can delete it yourself" })
    } catch (e) {
      if (!isAbort(e)) toast.error("Couldn't write the file to that folder")
    }
  }
  const load = async (f: File) => {
    try {
      const { items, skipped } = importCsv(await f.text())
      session.mutate((d) => ({ ...d, items: [...d.items, ...items] }))
      toast.success(`Items added: ${items.length}${skipped ? `, skipped: ${skipped}` : ""}`, {
        description: "Delete the CSV file: the passwords in it are not encrypted",
        duration: 12_000,
      })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't read the file")
    }
  }

  return (
    <div className="animate-in fade-in mx-auto max-w-2xl slide-in-from-bottom-3 space-y-4 p-5 duration-500 sm:p-8">
      <h2 className="font-display pb-2 text-2xl font-medium tracking-tight">Settings</h2>

      <section className="panel space-y-4 rounded-2xl p-5">
        <h3 className="font-medium">Vault file</h3>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Currently open: <span className="text-foreground font-mono">{state.fileName}</span>. Keep a copy on a USB stick or
          another drive in case something happens to this file.
        </p>
        <div className="flex flex-wrap gap-2">
          {canUseDisk && (
            <Button variant="secondary" onClick={move}>
              <FolderInput /> Store somewhere else
            </Button>
          )}
          <Button variant="secondary" onClick={() => session.downloadCopy()}>
            <Download /> Download encrypted copy
          </Button>
          <Button variant="secondary" onClick={() => file.current?.click()}>
            <Upload /> Import CSV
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
        <p className="text-muted-foreground text-xs">Supports exports from Chrome, Edge, Firefox, NordPass and Bitwarden.</p>
      </section>

      <section className="panel space-y-4 rounded-2xl p-5">
        <h3 className="font-medium">Security</h3>
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="autolock" className="font-normal">
            Lock the vault after inactivity
          </Label>
          <Select value={String(prefs.autoLockMinutes)} onValueChange={(v) => setPrefs({ autoLockMinutes: Number(v) })}>
            <SelectTrigger id="autolock" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 5, 15, 30, 60].map((m) => (
                <SelectItem key={m} value={String(m)}>
                  {m} min
                </SelectItem>
              ))}
              <SelectItem value="0">Never</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="clip" className="font-normal">
            Clear the clipboard after 30 seconds
          </Label>
          <Switch id="clip" checked={prefs.clearClipboard} onCheckedChange={(v) => setPrefs({ clearClipboard: v })} />
        </div>
      </section>

      <section className="panel flex gap-4 rounded-2xl p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
          <LockKeyhole className="size-5" />
        </span>
        <div>
          <h3 className="font-medium">Master password</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            It was set when you created this vault and is permanent. Latch has no way to change, reset or recover it.
          </p>
        </div>
      </section>
    </div>
  )
}

