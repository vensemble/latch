import { CreditCard, KeyRound, Sparkles, StickyNote } from "lucide-react"
import { useState, type FormEvent, type ReactNode } from "react"
import { CardArt } from "@/components/card-art"
import { Generator } from "@/components/generator"
import { PasswordInput, StrengthMeter } from "@/components/password-input"
import { TagPicker } from "@/components/tags"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatExpiry, formatNumber, validNumber } from "@/lib/card"
import { t } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { newItem, type Item, type ItemType, type Tag } from "@/lib/vault"

const TYPES = [
  ["login", KeyRound],
  ["card", CreditCard],
  ["note", StickyNote],
] as const

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}

export function ItemDialog({ item, isNew, tags, onSave, onClose }: {
  item: Item
  isNew: boolean
  tags: Tag[]
  onSave: (item: Item, newTags: Tag[]) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(item)
  const [newTags, setNewTags] = useState<Tag[]>([])
  const [generating, setGenerating] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [checkNumber, setCheckNumber] = useState(!isNew)
  const set = (patch: Record<string, unknown>) => setDraft((d) => ({ ...d, ...patch }) as Item)
  const bind = (key: string) => ({
    id: `f-${key}`,
    value: (draft as unknown as Record<string, string>)[key],
    autoComplete: "off",
    onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }),
  })
  /** Formats while typing at the end; edits in the middle are left alone so the cursor doesn't jump. */
  const bindFormatted = (key: string, format: (s: string) => string) => ({
    ...bind(key),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const { value, selectionStart } = e.target
      set({ [key]: selectionStart === value.length ? format(value) : value })
    },
  })
  const switchType = (type: ItemType) =>
    setDraft({ ...newItem(type), id: draft.id, title: draft.title, notes: draft.notes, tags: draft.tags })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = { ...draft, title: draft.title.trim() || t("untitled") }
    onSave(next, newTags.filter((tag) => next.tags.includes(tag.id)))
  }
  const typo = draft.type === "card" && checkNumber && !!draft.number && !validNumber(draft.number)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[94dvh] overflow-y-auto rounded-2xl bg-card sm:max-w-md"
        onInteractOutside={(e) => draft !== item && e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="font-semibold">{t(isNew ? "newItem" : "editItem")}</DialogTitle>
          <DialogDescription className="sr-only">{t(draft.type)}</DialogDescription>
        </DialogHeader>
        {isNew && (
          <div role="group" aria-label={t("newItem")} className="relative grid grid-cols-3 rounded-xl bg-background/60 p-1">
            <span
              aria-hidden="true"
              className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-xl bg-accent transition-transform duration-300 ease-out"
              style={{ transform: `translateX(${TYPES.findIndex(([type]) => type === draft.type) * 100}%)` }}
            />
            {TYPES.map(([type, Icon]) => (
              <button
                key={type}
                type="button"
                aria-pressed={draft.type === type}
                onClick={() => draft.type !== type && switchType(type)}
                className={cn(
                  "relative flex items-center justify-center gap-2 rounded-xl py-2 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  draft.type === type ? "font-medium" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className={cn("size-4", draft.type === type && "text-primary")} /> {t(type)}
              </button>
            ))}
          </div>
        )}
        <form key={draft.type} onSubmit={submit} className="stagger space-y-4">
          {draft.type === "card" && <CardArt card={draft} revealed flipped={flipped} className="mx-auto max-w-80" />}
          <Field id="f-title" label={t("title")}>
            <Input {...bind("title")} required autoFocus key={draft.type} />
          </Field>
          {draft.type === "login" && (
            <>
              <Field id="f-username" label={t("usernameOrEmail")}>
                <Input {...bind("username")} />
              </Field>
              <Field id="f-password" label={t("password")}>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <PasswordInput {...bind("password")} />
                  </div>
                  <Button type="button" variant="secondary" aria-expanded={generating} onClick={() => setGenerating(!generating)}>
                    <Sparkles /> {t("generate")}
                  </Button>
                </div>
                <StrengthMeter password={draft.password} />
              </Field>
              {generating && (
                <div className="page rounded-xl border p-4">
                  <Generator
                    autoClear
                    onUse={(password) => {
                      set({ password })
                      setGenerating(false)
                    }}
                  />
                </div>
              )}
              <Field id="f-url" label={t("website")}>
                <Input {...bind("url")} placeholder="example.com" inputMode="url" />
              </Field>
            </>
          )}
          {draft.type === "card" && (
            <>
              <Field id="f-number" label={t("cardNumber")}>
                <Input
                  {...bindFormatted("number", formatNumber)}
                  inputMode="numeric"
                  className="font-mono"
                  aria-invalid={typo}
                  onBlur={() => {
                    set({ number: formatNumber(draft.number) })
                    setCheckNumber(true)
                  }}
                />
                {typo && <p className="text-xs text-warn">{t("cardTypo")}</p>}
              </Field>
              <Field id="f-holder" label={t("cardholder")}>
                <Input {...bind("holder")} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field id="f-expiry" label={t("expires")}>
                  <Input {...bindFormatted("expiry", formatExpiry)} inputMode="numeric" placeholder={t("expiryHint")} className="font-mono" />
                </Field>
                <Field id="f-cvv" label="CVV">
                  <PasswordInput {...bind("cvv")} maxLength={4} inputMode="numeric" onFocus={() => setFlipped(true)} onBlur={() => setFlipped(false)} />
                </Field>
              </div>
            </>
          )}
          <Field id="f-notes" label={t(draft.type === "note" ? "text" : "notes")}>
            <Textarea {...bind("notes")} rows={draft.type === "note" ? 8 : 2} />
          </Field>
          <div className="space-y-2">
            <div className="text-sm font-medium">{t("tags")}</div>
            <TagPicker
              tags={[...tags, ...newTags]}
              value={draft.tags}
              onChange={(ids) => set({ tags: ids })}
              onCreate={(tag) => setNewTags((list) => [...list, tag])}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button type="submit">{t("save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
