import { Copy, RefreshCw } from "lucide-react"
import { useState } from "react"
import { Hero } from "@/components/hero"
import { StrengthMeter } from "@/components/password-input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { t, type Key } from "@/lib/i18n"
import { copy } from "@/lib/clipboard"
import { defaultGenerator, generatePassword, strength, type GeneratorOptions } from "@/lib/password"
import { cn } from "@/lib/utils"

const TOGGLES: [Exclude<keyof GeneratorOptions, "length">, Key][] = [
  ["upper", "genUpper"],
  ["digits", "genDigits"],
  ["symbols", "genSymbols"],
  ["avoidAmbiguous", "genAmbiguous"],
]

/** `onUse` makes it the compact version inside the item dialog; without it, it is a page of its own. */
export function Generator({ onUse, autoClear }: { onUse?: (password: string) => void; autoClear: boolean }) {
  const [options, setOptions] = useState(defaultGenerator)
  const [password, setPassword] = useState(() => generatePassword(defaultGenerator))
  const update = (patch: Partial<GeneratorOptions>) => {
    const next = { ...options, ...patch }
    setOptions(next)
    setPassword(generatePassword(next))
  }
  const letters = [...password].map((c, i) => (
    <span key={i} className={/\d/.test(c) ? (onUse ? "text-primary" : "text-[#ffd0a8]") : /[a-z]/i.test(c) ? "" : onUse ? "text-rose" : "text-[#ffa3c4]"}>
      {c}
    </span>
  ))
  if (!onUse)
    return (
      <div className="mx-auto max-w-5xl animate-in space-y-4 p-3 duration-300 fade-in slide-in-from-bottom-2 sm:p-5">
        <Hero className="sm:p-10">
          <h1 className="font-medium text-foreground/85">{t("genTitle")}</h1>
          <output data-testid="generated" className="mt-6 flex min-h-32 items-center font-mono text-[clamp(1.5rem,4.2vw,2.9rem)] leading-tight break-all">
            <span>{letters}</span>
          </output>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Button size="lg" className="rounded-xl bg-white text-[#2a1330] hover:bg-white/90" onClick={() => copy(password, t("password"), autoClear)}>
              <Copy /> {t("copy")}
            </Button>
            <Button size="lg" variant="secondary" className="rounded-xl bg-white/15 hover:bg-white/25" onClick={() => update({})}>
              <RefreshCw /> {t("another")}
            </Button>
            <span className="ml-auto text-sm text-foreground/85">{t("bits", { n: strength(password).bits })}</span>
          </div>
        </Hero>
        <section className="panel rounded-3xl p-5 sm:p-7">
          <div className="mb-5 flex items-end justify-between">
            <span id="length-label" className="font-medium">{t("length")}</span>
            <span className="font-display text-3xl font-medium text-primary">{options.length}</span>
          </div>
          <Slider aria-labelledby="length-label" min={8} max={64} value={[options.length]} onValueChange={([length]) => update({ length })} />
        </section>
        <div className="grid gap-3 sm:grid-cols-2">
          {TOGGLES.map(([key, label]) => (
            <Label
              key={key}
              htmlFor={`gen-${key}`}
              className={cn("flex cursor-pointer items-center justify-between rounded-3xl border p-5 leading-snug font-normal transition-colors", options[key] ? "border-primary/30 bg-linear-145 from-primary/15 to-rose/5" : "bg-card/40 text-muted-foreground")}
            >
              {t(label)}
              <Switch id={`gen-${key}`} checked={options[key]} onCheckedChange={(v) => update({ [key]: v })} />
            </Label>
          ))}
        </div>
        <p className="px-2 text-sm text-muted-foreground">{t("genText")}</p>
      </div>
    )
  return (
    <div className="space-y-5">
      <div className="rounded-xl border bg-background/60 p-4">
        <output data-testid="generated" className="block min-h-14 font-mono text-lg leading-7 break-all">
          {letters}
        </output>
        <div className="mt-3">
          <StrengthMeter password={password} />
        </div>
      </div>
      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span id="length-label">{t("length")}</span>
          <span className="font-mono">{options.length}</span>
        </div>
        <Slider aria-labelledby="length-label" min={8} max={64} value={[options.length]} onValueChange={([length]) => update({ length })} />
      </div>
      <div className="space-y-3">
        {TOGGLES.map(([key, label]) => (
          <div key={key} className="flex items-center justify-between">
            <Label htmlFor={`gen-${key}`} className="font-normal">
              {t(label)}
            </Label>
            <Switch id={`gen-${key}`} checked={options[key]} onCheckedChange={(v) => update({ [key]: v })} />
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="secondary" className="flex-1" onClick={() => update({})}>
          <RefreshCw /> {t("another")}
        </Button>
        <Button type="button" className="flex-1" onClick={() => onUse(password)}>
          {t("useThis")}
        </Button>
      </div>
    </div>
  )
}
