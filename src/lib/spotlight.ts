/** Soft light that follows the pointer over panels. One listener for the page, at most one update per frame. */
export function startSpotlight() {
  let frame = 0
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      const panel = (e.target as Element | null)?.closest?.<HTMLElement>("[class*=panel], .dawn")
      if (!panel) return
      const box = panel.getBoundingClientRect()
      panel.style.setProperty("--mx", `${Math.round(e.clientX - box.left)}px`)
      panel.style.setProperty("--my", `${Math.round(e.clientY - box.top)}px`)
    })
  }
  window.addEventListener("pointermove", move, { passive: true })
  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener("pointermove", move)
  }
}
