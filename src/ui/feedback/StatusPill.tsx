import type { ReactNode } from 'react'
import { tv, type VariantProps } from 'tailwind-variants'

const pill = tv({
  base: 'inline-flex max-w-full items-center truncate rounded-full px-2 py-0.5 text-xs font-medium',
  variants: {
    tone: {
      neutral: 'bg-white/10 text-ink',
      complete: 'bg-gain/15 text-gain',
      warning: 'bg-warning/15 text-warning',
      danger: 'bg-loss/15 text-loss',
      muted: 'border border-white/15 text-muted',
    },
  },
  defaultVariants: { tone: 'neutral' },
})

export type StatusTone = NonNullable<VariantProps<typeof pill>['tone']>

/** What a player or a group is doing or is right now, in a word or two. */
export function StatusPill({ tone, children }: { tone?: StatusTone; children: ReactNode }) {
  return <span className={pill({ tone })}>{children}</span>
}
