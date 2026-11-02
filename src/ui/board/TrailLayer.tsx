import { motion } from 'motion/react'
import type { MoveTrail } from './moveTrail'

/** Where a tile is in the board's grid. */
export type CellOf = (index: number) => { row: number; column: number }

/** The way a token is going to take: dots along it and a faded token where it stops. In the same
 * grid as the tiles, so it lines up with them. */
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
    </div>
  )
}
