import { Sparkles } from "lucide-react"
import { useState, type FormEvent, type ReactNode } from "react"
import { Generator } from "@/components/generator"
import { PasswordInput, StrengthMeter } from "@/components/password-input"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { Item } from "@/lib/vault"

const NAMES = { login: "login", card: "card", note: "note" }

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}

export function ItemDialog({ item, isNew, onSave, onClose }: {
  item: Item
  isNew: boolean
  onSave: (item: Item) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(item)
  const [generating, setGenerating] = useState(false)
  const set = (patch: Record<string, string>) => setDraft({ ...draft, ...patch } as Item)
  const bind = (key: string) => ({
    id: `f-${key}`,
    value: (draft as unknown as Record<string, string>)[key],
    autoComplete: "off",
    onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }),
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const now = Date.now()
    const next = { ...draft, title: draft.title.trim(), updatedAt: now }
    if (next.type === "login" && item.type === "login" && next.password !== item.password) next.passwordChangedAt = now
    onSave(next)
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="bg-card rounded-3xl max-h-[92dvh] overflow-y-auto sm:max-w-md"
        onInteractOutside={(e) => draft !== item && e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{isNew ? `New ${NAMES[item.type]}` : "Edit item"}</DialogTitle>
          <DialogDescription className="sr-only">Item fields</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field id="f-title" label="Title">
            <Input {...bind("title")} required autoFocus />
          </Field>
          {draft.type === "login" && (
            <>
              <Field id="f-username" label="Username or email">
                <Input {...bind("username")} />
              </Field>
              <Field id="f-password" label="Password">
                <div className="flex gap-2">
                  <div className="flex-1">
                    <PasswordInput {...bind("password")} />
                  </div>
                  <Button type="button" variant="secondary" aria-expanded={generating} onClick={() => setGenerating(!generating)}>
                    <Sparkles /> Generate
                  </Button>
                </div>
                <StrengthMeter password={draft.password} />
              </Field>
              {generating && (
                <div className="animate-in fade-in slide-in-from-top-2 rounded-xl border p-4">
                  <Generator
                    autoClear
                    onUse={(password) => {
                      set({ password })
                      setGenerating(false)
                    }}
                  />
                </div>
              )}
              <Field id="f-url" label="Website">
                <Input {...bind("url")} placeholder="example.com" inputMode="url" />
              </Field>
            </>
          )}
          {draft.type === "card" && (
            <>
              <Field id="f-number" label="Card number">
                <Input {...bind("number")} inputMode="numeric" className="font-mono" />
              </Field>
              <Field id="f-holder" label="Cardholder">
                <Input {...bind("holder")} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field id="f-expiry" label="Expires">
                  <Input {...bind("expiry")} placeholder="MM/YY" className="font-mono" />
                </Field>
                <Field id="f-cvv" label="CVV">
                  <PasswordInput {...bind("cvv")} inputMode="numeric" />
                </Field>
              </div>
            </>
          )}
          <Field id="f-notes" label={draft.type === "note" ? "Text" : "Notes"}>
            <Textarea {...bind("notes")} rows={draft.type === "note" ? 8 : 3} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
