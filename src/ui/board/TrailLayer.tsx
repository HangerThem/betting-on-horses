import { motion } from 'motion/react'
import { getSpace } from '@/data/spaces'
import { board } from '@/data/board'
import { useI18n } from '@/i18n/useI18n'
import type { MoveTrail } from './moveTrail'

/** Where a grid cell is, so each corner and side can open its note towards the centre. */
export type CellOf = (index: number) => { row: number; column: number }

function noteSide(row: number, column: number, last: number): string {
  if (row === 1 || row === last) {
    if (column === 1) return `left-full ml-2 ${row === 1 ? 'top-1/2' : 'bottom-1/2'}`
    if (column === last) return `right-full mr-2 ${row === 1 ? 'top-1/2' : 'bottom-1/2'}`
    return `left-1/2 -translate-x-1/2 ${row === 1 ? 'top-full mt-2' : 'bottom-full mb-2'}`
  }
  return `top-1/2 -translate-y-1/2 ${column === 1 ? 'left-full ml-2' : 'right-full mr-2'}`
}

/** The way a token is going to take: dots along it, a faded token where it stops, and a note on
 * what happens there. In the same grid as the tiles, so it lines up with them. */
export function TrailLayer({
  trail,
  color,
  cell,
  template,
}: {
  trail: MoveTrail
  color: string
  cell: CellOf
  template: string
}) {
  const { t, text, money } = useI18n()
  const { key, params, money: amounts } = trail.note
  const values = { ...params }
  for (const [name, amount] of Object.entries(amounts ?? {})) values[name] = money(amount)
  const { row, column } = cell(trail.destination)

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-1.5 z-20 grid gap-0.5"
      style={{ gridTemplateColumns: template, gridTemplateRows: template }}
    >
      {trail.path.map((index, i) => {
        const at = cell(index)
        return (
          <span
            key={index}
            className="flex items-center justify-center"
            style={{ gridRow: at.row, gridColumn: at.column }}
          >
            <motion.span
              className="size-2.5 rounded-full shadow-sm"
              style={{ backgroundColor: color }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.03, type: 'spring', stiffness: 500, damping: 22 }}
            />
          </span>
        )
      })}

      <span
        className="flex items-center justify-center"
        style={{ gridRow: cell(trail.ghost).row, gridColumn: cell(trail.ghost).column }}
      >
        <motion.span
          className="size-6 rounded-full border-2 border-dashed"
          style={{
            borderColor: color,
            backgroundColor: `color-mix(in oklab, ${color} 25%, white)`,
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        />
      </span>

      <span className="relative z-10" style={{ gridRow: row, gridColumn: column }}>
        <motion.span
          data-trail-note
          className={`absolute flex w-max max-w-56 flex-col rounded-lg border bg-page px-3 py-1.5 text-left shadow-xl shadow-black/50 ${noteSide(row, column, 11)}`}
          style={{ borderColor: color }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2, delay: 0.1 }}
        >
          <span className="type-name text-ink">
            {text(getSpace(board[trail.destination]).name)}
          </span>
          <span className="text-xs text-ink/80">{t(key, values)}</span>
        </motion.span>
      </span>
    </div>
  )
}
