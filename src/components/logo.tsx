export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--primary)" />
      <path d="M10 8v11a4 4 0 0 0 4 4h8" fill="none" stroke="var(--primary-foreground)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="21" cy="12" r="3" fill="var(--primary-foreground)" />
    </svg>
  )
}
