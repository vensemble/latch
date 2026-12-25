import { ChevronDown, Eye, EyeOff, RotateCcw } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { getLang, t, type Key } from "@/lib/i18n"
import { FIELDS, type Change, type Item } from "@/lib/vault"

const LABELS: Record<string, Key> = {
  title: "title", username: "username", password: "password", url: "website", notes: "notes",
  number: "cardNumber", holder: "cardholder", expiry: "expires",
}
const SECRET = new Set(["password", "number", "cvv"])
const label = (field: string) => (LABELS[field] ? t(LABELS[field]) : "CVV")

/** Earlier values of the item. Restoring one is itself a change, so nothing gets lost on the way. */
export function ItemHistory({ item, onRestore }: { item: Item; onRestore?: (was: Record<string, string>) => void }) {
  if (!item.history.length) return null
  return (
    <details className="group panel rounded-2xl">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-2xl px-5 py-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="flex-1 font-medium">{t("history")}</span>
        <span className="text-sm text-muted-foreground tabular-nums">{item.history.length}</span>
        <ChevronDown className="size-4 text-muted-foreground transition-transform duration-300 group-open:-scale-y-100" />
      </summary>
      <ol className="divide-y border-t px-5">
        {item.history.map((change, i) => (
          <Entry key={`${change.at}-${i}`} item={item} change={change} onRestore={onRestore} />
        ))}
      </ol>
    </details>
  )
}

function Entry({ item, change, onRestore }: { item: Item; change: Change; onRestore?: (was: Record<string, string>) => void }) {
  const [shown, setShown] = useState(false)
  const fields = FIELDS[item.type].filter((f) => f in change.was)
  return (
    <li className="py-4">
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">{new Date(change.at).toLocaleString(getLang(), { dateStyle: "medium", timeStyle: "short" })}</div>
          <div className="text-sm text-muted-foreground">{t("historyChanged", { fields: fields.map((f) => label(f).toLowerCase()).join(", ") })}</div>
        </div>
        <Button size="icon" variant="ghost" aria-label={t(shown ? "hideIt" : "showIt", { label: t("history") })} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff /> : <Eye />}
        </Button>
        {onRestore && (
          <Button size="icon" variant="ghost" aria-label={t("historyRestore")} title={t("historyRestore")} onClick={() => onRestore(change.was)}>
            <RotateCcw />
          </Button>
        )}
      </div>
      {shown && (
        <dl className="unblur mt-3 space-y-2 rounded-xl bg-background/50 p-3 text-sm">
          {fields.map((f) => (
            <div key={f}>
              <dt className="text-xs text-muted-foreground">{label(f)}</dt>
              <dd className={SECRET.has(f) ? "font-mono break-all" : "break-words whitespace-pre-wrap"}>{change.was[f] || "\u2013"}</dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  )
}
