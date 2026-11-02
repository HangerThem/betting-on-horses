import { describe, expect, it } from 'vitest'
import { playerColors } from './playerColors'

describe('playerColors', () => {
  it('gives every colour its own silks pattern', () => {
    const patterns = playerColors.map((color) => color.pattern)
    expect(new Set(patterns).size).toBe(patterns.length)
  })
})
