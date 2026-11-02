import { describe, expect, it } from 'vitest'
import { nearestInDirection, type Box } from './spatial'

const box = (left: number, top: number, w = 100, h = 40): Box => ({
  left,
  top,
  right: left + w,
  bottom: top + h,
})

describe('nearestInDirection', () => {
  // A 2 by 2 grid, like the trade sheet's items.
  const grid = [box(0, 0), box(110, 0), box(0, 50), box(110, 50)]

  it('moves within a grid', () => {
    expect(nearestInDirection(grid[0], grid, 'right')).toBe(1)
    expect(nearestInDirection(grid[0], grid, 'down')).toBe(2)
    expect(nearestInDirection(grid[3], grid, 'left')).toBe(2)
    expect(nearestInDirection(grid[3], grid, 'up')).toBe(1)
  })

  it('stops at the edge', () => {
    expect(nearestInDirection(grid[0], grid, 'up')).toBe(-1)
    expect(nearestInDirection(grid[0], grid, 'left')).toBe(-1)
  })

  it('prefers something in line over something closer diagonally', () => {
    const inLine = box(0, 200)
    const diagonal = box(150, 60)
    expect(nearestInDirection(box(0, 0), [diagonal, inLine], 'down')).toBe(1)
  })

  it('still reaches something only diagonally ahead', () => {
    expect(nearestInDirection(box(0, 0), [box(300, 300)], 'down')).toBe(0)
  })

  it('reaches a wide footer button from a small one above it', () => {
    expect(nearestInDirection(box(50, 0, 20, 20), [box(0, 100, 400, 40)], 'down')).toBe(0)
  })
})
