import { board } from '@/data/board'
import { getSpace } from '@/data/spaces'
import { useI18n } from '@/i18n/useI18n'
import type { MoveTrail } from './moveTrail'

/** Where a move stops and what happens there, in a line. */
export function LandingLine({ trail }: { trail: MoveTrail }) {
  const { t, text, money } = useI18n()
  const { key, params, money: amounts } = trail.note
  const values = { ...params }
  for (const [name, amount] of Object.entries(amounts ?? {})) values[name] = money(amount)

  return (
    <span className="block max-w-88 text-center text-sm">
      <strong className="font-semibold">{text(getSpace(board[trail.destination]).name)}</strong>
      {' · '}
      {t(key, values)}
    </span>
  )
}
