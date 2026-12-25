const MOTES = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37 + 9) % 100}%`,
  size: 2 + (i % 3),
  duration: `${17 + ((i * 5) % 12)}s`,
  delay: `${-((i * 7) % 24)}s`,
}))

/** Slow light behind the lock screen. Only transforms and opacity move, so the graphics card does the work. */
/** The same light, dimmer and without sparks, behind the open vault. */
export const VaultLight = () => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
    <div className="drift absolute -top-1/3 -left-1/6 size-[60rem] max-w-none bg-[radial-gradient(closest-side,#ff94681c,transparent)]" />
    <div className="drift absolute -right-1/6 -bottom-1/2 size-[60rem] max-w-none bg-[radial-gradient(closest-side,#5b4bb333,transparent)] [animation-delay:-11s] [animation-duration:33s]" />
  </div>
)

export const Ambient = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
    <div className="drift absolute -top-1/3 -left-1/4 size-[70rem] max-w-none bg-[radial-gradient(closest-side,#ff94682e,transparent)]" />
    <div className="drift absolute -right-1/4 -bottom-1/2 size-[70rem] max-w-none bg-[radial-gradient(closest-side,#5b4bb34d,transparent)] [animation-delay:-9s] [animation-duration:31s]" />
    <div className="drift absolute -right-1/6 -top-1/2 size-[52rem] max-w-none bg-[radial-gradient(closest-side,#e0648f26,transparent)] [animation-delay:-17s] [animation-duration:37s]" />
    {MOTES.map(({ left, size, duration, delay }) => (
      <span key={left} className="mote absolute -bottom-2 rounded-full bg-[#ffc9ab]" style={{ left, width: size, height: size, animationDuration: duration, animationDelay: delay }} />
    ))}
  </div>
)
