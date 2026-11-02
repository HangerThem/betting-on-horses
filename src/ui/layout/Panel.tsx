import type { ReactNode } from 'react'
import { twMerge } from 'tailwind-merge'

// The dark card every side-column section sits in, with an optional small-caps heading.
export function Panel({
  title,
  className = '',
  dataHeldCards = false,
  children,
}: {
  title?: string
  className?: string
  /** Marks where a kept card flies to. */
  dataHeldCards?: boolean
  children: ReactNode
}) {
  return (
    <section
      data-held-cards={dataHeldCards || undefined}
      className={twMerge(
        'flex flex-col gap-3 rounded-2xl border border-white/10 bg-panel/80 p-4 shadow-xl shadow-black/30 backdrop-blur-sm',
        className,
      )}
    >
      {title && <h2 className="px-1 type-label text-muted">{title}</h2>}
      {children}
    </section>
  )
}
