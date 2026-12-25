import { toast } from "sonner"
import { getLang, LANGUAGES, setLang, t, type Lang } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const SHORT: Record<Lang, string> = { en: "EN", uk: "UA" }

export function LangSwitch({ className }: { className?: string }) {
  return (
    <div role="group" aria-label={t("language")} className={cn("flex rounded-full border bg-background/40 p-0.5 text-xs font-medium backdrop-blur-md", className)}>
      {(Object.keys(LANGUAGES) as Lang[]).map((id) => (
        <button
          key={id}
          type="button"
          lang={id}
          title={LANGUAGES[id]}
          aria-label={LANGUAGES[id]}
          aria-pressed={getLang() === id}
          onClick={() => {
            toast.dismiss() // Open messages are still in the previous language.
            setLang(id)
          }}
          className={cn(
            "rounded-full px-2.5 py-1 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
            getLang() === id ? "bg-foreground text-background" : "text-foreground/70 hover:text-foreground",
          )}
        >
          {SHORT[id]}
        </button>
      ))}
    </div>
  )
}
