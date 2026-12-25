import { ArrowLeft, Copy, ExternalLink, Eye, EyeOff, Pencil, Star, Trash2 } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { CardArt } from "@/components/card-art"
import { ItemIcon, itemHue } from "@/components/item-icon"
import { StrengthMeter } from "@/components/password-input"
import SpotlightCard from "@/components/SpotlightCard"
import { TagChip } from "@/components/tags"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { BRAND_NAMES, detectBrand } from "@/lib/card"
import { copy } from "@/lib/clipboard"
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
        <div className={cn("mt-1 break-all", secret && "font-mono")}>{secret && !shown ? "••••••••••••" : value}</div>
      </div>
      {children}
      {secret && (
        <Button size="icon" variant="ghost" aria-label={t(shown ? "hideIt" : "showIt", { label })} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff /> : <Eye />}
        </Button>
      )}
      <Button size="icon" variant="ghost" aria-label={t("copyIt", { label })} onClick={() => copy(value, label, autoClear)}>
        <Copy />
      </Button>
    </div>
  )
}

export function ItemDetail({ item, tags, autoClear, onBack, onEdit, onFavorite, onDelete }: {
  item: Item
  tags: Tag[]
  autoClear: boolean
  onBack: () => void
  onEdit: () => void
  onFavorite: () => void
  onDelete: () => void
}) {
  const [cardShown, setCardShown] = useReveal()
  const url = item.type === "login" ? safeUrl(item.url) : null
  const brand = item.type === "card" ? detectBrand(item.number) : null
  const mine = tags.filter((tag) => item.tags.includes(tag.id))
  const main = item.type === "login" ? item.password : item.type === "card" ? item.number.replace(/\D/g, "") : ""
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-75"
        style={{ background: `radial-gradient(75% 100% at 15% 0%, oklch(0.55 0.15 ${itemHue(item)}), transparent), radial-gradient(60% 80% at 95% 0%, oklch(0.42 0.13 ${itemHue(item) + 50}), transparent)` }}
      />
      <div className="relative mx-auto max-w-2xl animate-in space-y-5 p-5 duration-300 fade-in slide-in-from-bottom-2 sm:p-8">
        <Button variant="ghost" size="sm" className="-ml-2 md:hidden" onClick={onBack}>
          <ArrowLeft /> {t("backToList")}
        </Button>
        <div className="flex flex-wrap items-center gap-4">
          <ItemIcon item={item} className="size-18 text-3xl shadow-xl shadow-black/40" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-xl font-medium tracking-tight sm:text-2xl">{item.title}</h2>
            <p className="mt-0.5 truncate text-sm text-foreground/70">{brand ? `${BRAND_NAMES[brand]} ${subtitle(item)}` : item.type === "note" ? t("note") : subtitle(item)}</p>
          </div>
          <div className="flex gap-1">
            <Button size="icon" variant="ghost" aria-pressed={item.favorite} aria-label={t("favorite")} onClick={onFavorite}>
              <Star className={item.favorite ? "fill-primary text-primary" : ""} />
            </Button>
            <Button size="icon" variant="ghost" aria-label={t("edit")} onClick={onEdit}>
              <Pencil />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="icon" variant="ghost" aria-label={t("delete")} className="hover:text-destructive">
                  <Trash2 />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl bg-card">
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("deleteTitle", { title: item.title })}</AlertDialogTitle>
                  <AlertDialogDescription>{t("deleteText")}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={onDelete}>
                    {t("delete")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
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
            className="mx-auto block w-full max-w-[25rem] rounded-3xl transition-transform outline-none hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CardArt card={item} revealed={cardShown} />
          </button>
        )}
        {main && (
          <Button size="lg" className="h-12 w-full rounded-2xl" onClick={() => copy(main, t(item.type === "card" ? "cardNumber" : "password"), autoClear)}>
            <Copy /> {t(item.type === "card" ? "copyNumber" : "copyPassword")}
          </Button>
        )}

        <SpotlightCard
          className="!rounded-3xl !px-5 !py-2"
          spotlightColor="#ff9468"
          intensity={0.1}
          style={{ "--spotlight-card-surface": "#ffffff0a" } as React.CSSProperties}
        >
          {/* Wrapper needed for first: because SpotlightCard inserts its own layers before the content */}
          <div>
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
        </SpotlightCard>
        <p className="text-xs text-muted-foreground">{t("dates", { created: date(item.createdAt), updated: date(item.updatedAt) })}</p>
      </div>
    </div>
  )
}
