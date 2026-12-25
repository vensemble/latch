import { Check, Copy } from "lucide-react"
import { useEffect, useState, type ComponentProps } from "react"
import { Button } from "@/components/ui/button"
import { copy } from "@/lib/clipboard"

/** Copies and turns into a check mark for a moment. */
export function CopyButton({ value, label, autoClear, children, ...props }: Omit<ComponentProps<typeof Button>, "value"> & {
  value: string
  label: string
  autoClear: boolean
}) {
  const [done, setDone] = useState(0)
  useEffect(() => {
    if (!done) return
    const timer = setTimeout(() => setDone(0), 1400)
    return () => clearTimeout(timer)
  }, [done])
  return (
    <Button {...props} onClick={async () => (await copy(value, label, autoClear)) && setDone(Date.now())}>
      {done ? <Check key={done} className="draw" /> : <Copy className="pop" />}
      {children}
    </Button>
  )
}
