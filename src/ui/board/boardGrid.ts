import { board } from '@/data/board'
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
