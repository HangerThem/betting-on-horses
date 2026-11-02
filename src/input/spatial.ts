// Spatial navigation: which focusable is next in a pressed direction. No DOM, only rectangles.

export type Direction = 'up' | 'down' | 'left' | 'right'

export type Box = { left: number; top: number; right: number; bottom: number }

/** Far past the distance, and a good deal for sitting off to the side: a neighbour in line beats a
 * closer one diagonally. Returns the index of the best candidate, or -1. */
export function nearestInDirection(from: Box, candidates: readonly Box[], dir: Direction): number {
  let best = -1
  let bestScore = Infinity
  candidates.forEach((box, i) => {
    const score = directionScore(from, box, dir)
    if (score !== null && score < bestScore) {
      bestScore = score
      best = i
    }
  })
  return best
}

function directionScore(from: Box, to: Box, dir: Direction): number | null {
  const horizontal = dir === 'left' || dir === 'right'
  const fromCentre = horizontal ? (from.top + from.bottom) / 2 : (from.left + from.right) / 2
  const toCentre = horizontal ? (to.top + to.bottom) / 2 : (to.left + to.right) / 2

  let gap: number
  if (dir === 'right') gap = to.left - from.right
  else if (dir === 'left') gap = from.left - to.right
  else if (dir === 'down') gap = to.top - from.bottom
  else gap = from.top - to.bottom
  // A little overlap counts as ahead: rows and rings often touch.
  if (gap < -4) return null

  const overlaps = horizontal
    ? to.top < from.bottom && to.bottom > from.top
    : to.left < from.right && to.right > from.left
  const offset = Math.abs(toCentre - fromCentre)
  return Math.max(gap, 0) + (overlaps ? offset * 0.2 : offset * 2 + 1000)
}
