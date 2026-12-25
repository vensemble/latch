import { ArrowLeft, ExternalLink, Eye, EyeOff, Pencil, RotateCcw, Star, Trash2 } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { CardArt } from "@/components/card-art"
import { CopyButton } from "@/components/copy-button"
import { ItemHistory } from "@/components/item-history"
import { ItemIcon } from "@/components/item-icon"
import { StrengthMeter } from "@/components/password-input"
import { TagChip } from "@/components/tags"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { BRAND_NAMES, detectBrand } from "@/lib/card"
import { getLang, t } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { safeUrl, subtitle, type Item, type Tag } from "@/lib/vault"

const date = (time: number) => new Date(time).toLocaleDateString(getLang(), { day: "numeric", month: "long", year: "numeric" })

/** Secrets hide themselves again, in case you walk away from the screen. */
function useReveal(seconds = 20) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!shown) return
    const timer = setTimeout(() => setShown(false), seconds * 1000)
    return () => clearTimeout(timer)
  }, [shown, seconds])
  return [shown, setShown] as const
}

function Row({ label, value, secret, autoClear, children }: {
  label: string
  value: string
  secret?: boolean
  autoClear: boolean
  children?: ReactNode
}) {
  const [shown, setShown] = useReveal()
  if (!value) return null
  return (
    <div className="flex items-center gap-1 border-t py-3.5 first:border-t-0">
      <div className="min-w-0 flex-1">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div key={String(shown)} className={cn("mt-1 break-all", secret && "unblur font-mono")}>{secret && !shown ? "••••••••••••" : value}</div>
      </div>
      {children}
      {secret && (
        <Button size="icon" variant="ghost" aria-label={t(shown ? "hideIt" : "showIt", { label })} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff className="pop" /> : <Eye className="pop" />}
        </Button>
      )}
      <CopyButton size="icon" variant="ghost" aria-label={t("copyIt", { label })} value={value} label={label} autoClear={autoClear} />
    </div>
  )
}

export function ItemDetail({ item, tags, autoClear, onBack, onEdit, onFavorite, onDelete, onRecover, onRestoreVersion }: {
  item: Item
  tags: Tag[]
  autoClear: boolean
  onBack: () => void
  onEdit: () => void
  onFavorite: () => void
  /** Moves the item to the trash, or erases it when it is already there. */
  onDelete: () => void
  onRecover: () => void
  onRestoreVersion: (was: Record<string, string>) => void
}) {
  const [cardShown, setCardShown] = useReveal()
  const url = item.type === "login" ? safeUrl(item.url) : null
  const brand = item.type === "card" ? detectBrand(item.number) : null
  const mine = tags.filter((tag) => item.tags.includes(tag.id))
  const main = item.type === "login" ? item.password : item.type === "card" ? item.number.replace(/\D/g, "") : ""
  return (
    <div className="stagger mx-auto max-w-2xl space-y-5 p-5 sm:p-8">
        <Button variant="ghost" size="sm" className="-ml-2 lg:hidden" onClick={onBack}>
          <ArrowLeft /> {t("backToList")}
        </Button>
        <div className="flex flex-wrap items-center gap-4">
          <ItemIcon item={item} className="size-14 text-2xl" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">{item.title}</h2>
            <p className="mt-0.5 truncate text-sm text-foreground/70">{brand ? `${BRAND_NAMES[brand]} ${subtitle(item)}` : item.type === "note" ? t("note") : subtitle(item)}</p>
          </div>
          <div className="flex gap-1">
            {item.deletedAt ? (
              <>
                <Button variant="secondary" onClick={onRecover}>
                  <RotateCcw /> {t("restore")}
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="icon" variant="ghost" aria-label={t("deleteForever")} className="hover:text-destructive">
                      <Trash2 />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="rounded-2xl bg-card">
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t("deleteTitle", { title: item.title })}</AlertDialogTitle>
                      <AlertDialogDescription>{t("deleteForeverText")}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={onDelete}>
                        {t("deleteForever")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            ) : (
              <>
                <Button size="icon" variant="ghost" aria-pressed={item.favorite} aria-label={t("favorite")} onClick={onFavorite}>
                  <Star key={String(item.favorite)} className={item.favorite ? "pop fill-primary text-primary" : ""} />
                </Button>
                <Button size="icon" variant="ghost" aria-label={t("edit")} onClick={onEdit}>
                  <Pencil />
                </Button>
                <Button size="icon" variant="ghost" aria-label={t("moveToTrash")} title={t("moveToTrash")} className="hover:text-destructive" onClick={onDelete}>
                  <Trash2 />
                </Button>
              </>
            )}
          </div>
        </div>
        {mine.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {mine.map((tag) => (
              <TagChip key={tag.id} tag={tag} />
            ))}
          </div>
        )}

        {item.type === "card" && (
          <button
            type="button"
            aria-label={t(cardShown ? "hideCard" : "showCard")}
            aria-pressed={cardShown}
            onClick={() => setCardShown(!cardShown)}
            className="mx-auto block w-full max-w-[25rem] rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CardArt card={item} revealed={cardShown} />
          </button>
        )}
        {main && (
          <CopyButton size="lg" className="h-12 w-full rounded-xl" value={main} label={t(item.type === "card" ? "cardNumber" : "password")} autoClear={autoClear}>
            {t(item.type === "card" ? "copyNumber" : "copyPassword")}
          </CopyButton>
        )}

        <div className="panel rounded-2xl px-5 py-2">
            {item.type === "login" && (
              <>
                <Row label={t("username")} value={item.username} autoClear={autoClear} />
                <Row label={t("password")} value={item.password} secret autoClear={autoClear} />
                {item.password && (
                  <div className="pb-4">
                    <StrengthMeter password={item.password} />
                  </div>
                )}
                <Row label={t("website")} value={item.url} autoClear={autoClear}>
                  {url && (
                    <Button size="icon" variant="ghost" asChild>
                      <a href={url.href} target="_blank" rel="noopener noreferrer" aria-label={t("openWebsite")}>
                        <ExternalLink />
                      </a>
                    </Button>
                  )}
                </Row>
              </>
            )}
            {item.type === "card" && (
              <>
                <Row label={t("cardNumber")} value={item.number} secret autoClear={autoClear} />
                <Row label={t("cardholder")} value={item.holder} autoClear={autoClear} />
                <Row label={t("expires")} value={item.expiry} autoClear={autoClear} />
                <Row label="CVV" value={item.cvv} secret autoClear={autoClear} />
              </>
            )}
            {item.notes ? (
              <div className="border-t py-4 first:border-t-0">
                {item.type !== "note" && <div className="mb-1 text-xs text-muted-foreground">{t("notes")}</div>}
                <p className="leading-relaxed break-words whitespace-pre-wrap">{item.notes}</p>
              </div>
            ) : (
              item.type === "note" && <p className="py-4 text-muted-foreground">{t("emptyNoteText")}</p>
            )}
        </div>
        <ItemHistory item={item} onRestore={item.deletedAt ? undefined : onRestoreVersion} />
        <p className="text-xs text-muted-foreground">{t("dates", { created: date(item.createdAt), updated: date(item.updatedAt) })}</p>
    </div>
  )
}
