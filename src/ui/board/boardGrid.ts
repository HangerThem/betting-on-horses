import { board } from '@/data/board'
import type { SpaceId } from '@/data/spaces'
import type { Direction } from '@/input/spatial'
import type { Side } from './Tile'

export const SPACES_PER_SIDE = board.length / 4
// A side's spaces plus the corner that starts the next side.
export const GRID_SIZE = SPACES_PER_SIDE + 1

// Places a board index on the grid, starting at the bottom-right corner and moving
// clockwise: left along the bottom, up the left side, right along the top, down the right.
export function position(index: number): { row: number; column: number; side: Side } {
  const side = Math.floor(index / SPACES_PER_SIDE)
  const step = index % SPACES_PER_SIDE
  const last = GRID_SIZE

  switch (side) {
    case 0:
      return { row: last, column: last - step, side: 'bottom' }
    case 1:
      return { row: last - step, column: 1, side: 'left' }
    case 2:
      return { row: 1, column: 1 + step, side: 'top' }
    default:
      return { row: 1 + step, column: last, side: 'right' }
  }
}

/** The tile a stick pointing this way lands on: the next in that direction, keeping to the same
 * row or column where it can, so it can cross the board. Stays put at the edge. */
export function tileInDirection(from: SpaceId, dir: Direction): SpaceId {
  const here = position(board.indexOf(from))
  let best = from
  let bestScore = Infinity
  board.forEach((id, index) => {
    const there = position(index)
    const ahead =
      dir === 'left'
        ? here.column - there.column
        : dir === 'right'
          ? there.column - here.column
          : dir === 'up'
            ? here.row - there.row
            : there.row - here.row
    if (ahead <= 0) return
    const aside =
      dir === 'left' || dir === 'right'
        ? Math.abs(there.row - here.row)
        : Math.abs(there.column - here.column)
    const score = ahead + aside * 100
    if (score < bestScore) {
      bestScore = score
      best = id
    }
  })
  return best
}
