import type { ReactNode } from 'react'

// The dark card every side-column section sits in, with an optional small-caps heading.
export function Panel({
  title,
  className = '',
  children,
}: {
  title?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={`flex flex-col gap-3 rounded-2xl border border-white/10 bg-neutral-900/80 p-4 shadow-xl shadow-black/30 backdrop-blur-sm ${className}`}
    >
      {title && (
        <h2 className="px-1 text-xs font-semibold tracking-[0.2em] text-neutral-500 uppercase">
          {title}
        </h2>
      )}
      {children}
    </section>
  )
}
