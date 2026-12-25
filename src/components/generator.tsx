import { Copy, RefreshCw } from "lucide-react"
import { useState } from "react"
import { StrengthMeter } from "@/components/password-input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { t, type Key } from "@/lib/i18n"
import { copy } from "@/lib/clipboard"
import { defaultGenerator, generatePassword, type GeneratorOptions } from "@/lib/password"

const TOGGLES: [Exclude<keyof GeneratorOptions, "length">, Key][] = [
  ["upper", "genUpper"],
  ["digits", "genDigits"],
  ["symbols", "genSymbols"],
  ["avoidAmbiguous", "genAmbiguous"],
]

export function Generator({ onUse, autoClear }: { onUse?: (password: string) => void; autoClear: boolean }) {
  const [options, setOptions] = useState(defaultGenerator)
  const [password, setPassword] = useState(() => generatePassword(defaultGenerator))
  const update = (patch: Partial<GeneratorOptions>) => {
    const next = { ...options, ...patch }
    setOptions(next)
    setPassword(generatePassword(next))
  }
  return (
    <div className="space-y-5">
      <div className="bg-background/60 rounded-xl border p-4">
        <output data-testid="generated" className="block min-h-14 font-mono text-lg leading-7 break-all">
          {[...password].map((c, i) => (
            <span key={i} className={/\d/.test(c) ? "text-primary" : /[a-z]/i.test(c) ? "" : "text-rose"}>
              {c}
            </span>
          ))}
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
        {onUse ? (
          <Button type="button" className="flex-1" onClick={() => onUse(password)}>
            {t("useThis")}
          </Button>
        ) : (
          <Button type="button" className="flex-1" onClick={() => copy(password, t("password"), autoClear)}>
            <Copy /> {t("copy")}
          </Button>
        )}
      </div>
    </div>
  )
}
