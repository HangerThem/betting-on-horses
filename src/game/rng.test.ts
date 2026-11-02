import { describe, it, expect } from 'vitest'
import { rng } from './rng'

describe('rng', () => {
  it('generates numbers in the range [0, 1)', () => {
    for (let i = 0; i < 1000; i++) {
      const [value] = rng()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('produces a deterministic sequence with the same seed', () => {
    const seed = 67890
    const [value1, seed1] = rng(seed)
    const [value2, seed2] = rng(seed)

    expect(seed1).toBe(seed2)

    for (let i = 0; i < 100; i++) {
      expect(value1).toBe(value2)
    }
  })

  it('produces different sequences with different seeds', () => {
    const [value1, seed1] = rng(11111)
    const [value2, seed2] = rng(22222)

    expect(seed1).not.toBe(seed2)

    let identicalCount = 0
    for (let i = 0; i < 100; i++) {
      if (value1 === value2) {
        identicalCount++
      }
    }

    expect(identicalCount).toBeLessThan(10)
  })
})
