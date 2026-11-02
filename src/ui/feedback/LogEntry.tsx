import type { ReactNode } from 'react'
import { useI18n } from '@/i18n/useI18n'

interface LogEntryProps {
  // The colour of the player the line is about.
  color: string
  children: ReactNode
  // Money gained (positive) or paid (negative), if any.
  amount?: number
}

// One line of the table log. Gains and losses tint the amount.
export function LogEntry({ color, children, amount }: LogEntryProps) {
  const { money } = useI18n()
  const hasAmount = amount !== undefined && amount !== 0

  return (
    <div className="flex items-start gap-3 type-body">
      <span
        className="mt-[0.45em] size-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="min-w-0 flex-1 text-ink">{children}</span>
      {hasAmount && (
        <span className={`shrink-0 type-money ${amount > 0 ? 'text-gain' : 'text-loss'}`}>
          {amount > 0 ? '+' : '−'}
          {money(Math.abs(amount))}
        </span>
      )}
    </div>
  )
}
