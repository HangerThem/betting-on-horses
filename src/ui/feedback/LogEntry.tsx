import type { ReactNode } from 'react'
import { useI18n } from '@/i18n/useI18n'

interface LogEntryProps {
  // The colour of the player the line is about.
  color: string
  children: ReactNode
  // Money gained (positive) or paid (negative), if any.
  amount?: number
}

// One line of the table log. Gains and losses tint the border and the amount.
export function LogEntry({ color, children, amount }: LogEntryProps) {
  const { money } = useI18n()
  const tone =
    amount === undefined || amount === 0
      ? { border: 'border-white/10', text: 'text-ink' }
      : amount > 0
        ? { border: 'border-gain/35', text: 'text-gain' }
        : { border: 'border-loss/35', text: 'text-loss' }

  return (
    <div
      className={`flex items-center gap-3 rounded-xl border bg-panel px-4 py-2.5 type-body ${tone.border}`}
    >
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="min-w-0 flex-1 text-ink">{children}</span>
      {amount !== undefined && amount !== 0 && (
        <span className={`type-money text-lg ${tone.text}`}>
          {amount > 0 ? '+' : '−'}
          {money(Math.abs(amount))}
        </span>
      )}
    </div>
  )
}
