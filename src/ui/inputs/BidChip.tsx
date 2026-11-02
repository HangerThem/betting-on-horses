import type { ReactNode } from 'react'

/** One player around an auction: the one to bid is lit, the ones out are struck through. */
export function BidChip({
  color,
  state = 'in',
  children,
}: {
  color: string
  state?: 'in' | 'current' | 'out' | 'quiet'
  children: ReactNode
}) {
  const tone = {
    in: 'bg-felt-deepest/60 text-ink',
    current: 'bg-ink text-page',
    out: 'bg-felt-deepest/60 text-ink line-through opacity-60',
    quiet: 'text-felt-text',
  }[state]
  return (
    <li
      aria-current={state === 'current' || undefined}
      className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}
    >
      <span className="size-2 rounded-full" style={{ backgroundColor: color }} aria-hidden />
      {children}
    </li>
  )
}
