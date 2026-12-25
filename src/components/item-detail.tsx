import { ArrowLeft, Copy, ExternalLink, Eye, EyeOff, Pencil, Star, Trash2 } from "lucide-react"
import { useState, type ReactNode } from "react"
import { ItemIcon } from "@/components/item-icon"
import { StrengthMeter } from "@/components/password-input"
import SpotlightCard from "@/components/SpotlightCard"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { copy } from "@/lib/clipboard"
import { cn } from "@/lib/utils"
import { safeUrl, subtitle, type CardItem, type Item } from "@/lib/vault"

const date = (t: number) => new Date(t).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })

function Row({ label, value, secret, autoClear, children }: {
  label: string
  value: string
  secret?: boolean
  autoClear: boolean
  children?: ReactNode
}) {
  const [shown, setShown] = useState(false)
  if (!value) return null
  return (
    <div className="flex items-center gap-2 border-t py-3.5 first:border-t-0">
      <div className="min-w-0 flex-1">
        <div className="text-muted-foreground text-xs">{label}</div>
        <div className={cn("mt-1 break-all", secret && "font-mono")}>{secret && !shown ? "••••••••••••" : value}</div>
      </div>
      {children}
      {secret && (
        <Button size="icon" variant="ghost" aria-label={`${shown ? "Hide" : "Show"}: ${label}`} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff /> : <Eye />}
        </Button>
      )}
      <Button size="icon" variant="ghost" aria-label={`Copy: ${label}`} onClick={() => copy(value, label, autoClear)}>
        <Copy />
      </Button>
    </div>
  )
}

/** Drawn card. Shows only the last digits, like the list does. */
function CardArt({ item }: { item: CardItem }) {
  return (
    <div className="relative mx-auto flex aspect-[1.586] w-full max-w-sm flex-col justify-between overflow-hidden rounded-3xl bg-linear-120 from-[#ff9468] via-[#c9527f] to-[#4a3c9c] p-6 text-white shadow-2xl shadow-black/50">
      <div aria-hidden="true" className="absolute -right-16 -bottom-24 size-72 rounded-full border-[26px] border-white/10" />
      <div aria-hidden="true" className="absolute -right-4 -bottom-12 size-48 rounded-full border-[26px] border-white/10" />
      <span className="truncate font-display font-medium">{item.title}</span>
      <span className="relative font-mono text-lg tracking-widest sm:text-xl">•••• •••• •••• {item.number.replace(/\D/g, "").slice(-4) || "••••"}</span>
      <span className="relative flex justify-between gap-4 text-sm">
        <span className="truncate">{item.holder}</span>
        <span className="font-mono">{item.expiry}</span>
      </span>
    </div>
  )
}

export function ItemDetail({ item, autoClear, onBack, onEdit, onFavorite, onDelete }: {
  item: Item
  autoClear: boolean
  onBack: () => void
  onEdit: () => void
  onFavorite: () => void
  onDelete: () => void
}) {
  const url = item.type === "login" ? safeUrl(item.url) : null
  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 mx-auto max-w-2xl space-y-5 p-5 duration-300 sm:p-8">
      <Button variant="ghost" size="sm" className="-ml-2 md:hidden" onClick={onBack}>
        <ArrowLeft /> Back to list
      </Button>
      <div className="flex flex-wrap items-center gap-4">
        <ItemIcon item={item} className="size-14 rounded-2xl text-xl" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-xl font-medium tracking-tight sm:text-2xl">{item.title}</h2>
          <p className="text-muted-foreground truncate text-sm">{subtitle(item)}</p>
        </div>
        <div className="flex gap-1">
          <Button size="icon" variant="ghost" aria-pressed={item.favorite} aria-label="Favorite" onClick={onFavorite}>
            <Star className={item.favorite ? "fill-primary text-primary" : ""} />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Edit" onClick={onEdit}>
            <Pencil />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="icon" variant="ghost" aria-label="Delete" className="hover:text-destructive">
                <Trash2 />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-card">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete “{item.title}”?</AlertDialogTitle>
                <AlertDialogDescription>The item will be removed from your vault file. Only a backup can bring it back later.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={onDelete}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {item.type === "card" && <CardArt item={item} />}
      {item.type === "login" && item.password && (
        <Button size="lg" className="h-12 w-full" onClick={() => copy(item.password, "Password", autoClear)}>
          <Copy /> Copy password
        </Button>
      )}

      <SpotlightCard
        className="!rounded-2xl !px-5 !py-2"
        spotlightColor="#ff9468"
        intensity={0.1}
        style={{ "--spotlight-card-surface": "#ffffff08" } as React.CSSProperties}
      >
        {/* Wrapper needed for first: because SpotlightCard inserts its own layers before the content */}
        <div>
        {item.type === "login" && (
          <>
            <Row label="Username" value={item.username} autoClear={autoClear} />
            <Row label="Password" value={item.password} secret autoClear={autoClear} />
            {item.password && (
              <div className="pb-4">
                <StrengthMeter password={item.password} />
              </div>
            )}
            <Row label="Website" value={item.url} autoClear={autoClear}>
              {url && (
                <Button size="icon" variant="ghost" asChild>
                  <a href={url.href} target="_blank" rel="noopener noreferrer" aria-label="Open website">
                    <ExternalLink />
                  </a>
                </Button>
              )}
            </Row>
          </>
        )}
        {item.type === "card" && (
          <>
            <Row label="Card number" value={item.number} secret autoClear={autoClear} />
            <Row label="Cardholder" value={item.holder} autoClear={autoClear} />
            <Row label="Expires" value={item.expiry} autoClear={autoClear} />
            <Row label="CVV" value={item.cvv} secret autoClear={autoClear} />
          </>
        )}
        {item.notes ? (
          <div className="border-t py-4 first:border-t-0">
            {item.type !== "note" && <div className="text-muted-foreground mb-1 text-xs">Notes</div>}
            <p className="leading-relaxed break-words whitespace-pre-wrap">{item.notes}</p>
          </div>
        ) : (
          item.type === "note" && <p className="text-muted-foreground py-4">Empty note</p>
        )}
        </div>
      </SpotlightCard>
      <p className="text-muted-foreground text-xs">
        Created {date(item.createdAt)}, updated {date(item.updatedAt)}
      </p>
    </div>
  )
}
