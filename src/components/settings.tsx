import { Download, FolderInput, LoaderCircle, Upload } from "lucide-react"
import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { PasswordInput, StrengthMeter } from "@/components/password-input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { importCsv } from "@/lib/csv"
import { canUseDisk, isAbort } from "@/lib/file"
import { masterProblem } from "@/lib/password"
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
    <div className="animate-in fade-in mx-auto max-w-2xl space-y-10 p-5 duration-300 sm:p-8">
      <h2 className="text-2xl font-semibold tracking-tight">Settings</h2>

      <section className="space-y-4">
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

      <section className="space-y-4">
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

      <ChangePassword session={session} />
    </div>
  )
}

function ChangePassword({ session }: { session: VaultSession }) {
  const empty = { current: "", next: "", repeat: "" }
  const [form, setForm] = useState(empty)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = masterProblem(form.next) ?? (form.next !== form.repeat ? "The new passwords don't match" : "")
    setError(problem)
    if (problem) return
    setBusy(true)
    try {
      await session.changePassword(form.current, form.next)
      setForm(empty)
      if (session.getState().dirty) toast.warning("Password changed, but the file isn't saved yet")
      else toast.success("Master password changed", { description: "Older copies of the vault still open with the old password" })
    } catch {
      setError("The current master password is wrong")
    }
    setBusy(false)
  }
  const field = (key: keyof typeof empty, label: string) => (
    <div className="space-y-2">
      <Label htmlFor={`cp-${key}`}>{label}</Label>
      <PasswordInput id={`cp-${key}`} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </div>
  )
  return (
    <form onSubmit={submit} className="max-w-sm space-y-4">
      <h3 className="font-medium">Change master password</h3>
      {field("current", "Current")}
      {field("next", "New")}
      <StrengthMeter password={form.next} />
      {field("repeat", "Repeat new")}
      {error && (
        <p role="alert" className="text-sm text-[#ff8b9a]">
          {error}
        </p>
      )}
      <Button disabled={busy || !form.current || !form.next}>
        {busy && <LoaderCircle className="animate-spin" />} Change password
      </Button>
    </form>
  )
}
