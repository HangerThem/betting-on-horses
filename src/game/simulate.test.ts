import { describe, expect, it } from 'vitest'
import { simulateGame } from './simulate'

describe('simulateGame', () => {
  it('plays a game to completion without throwing, given enough steps', () => {
    const result = simulateGame({ seed: 1, playerCount: 2, maxSteps: 200000 })

    expect(result.error).toBeNull()
    expect(result.completed).toBe(true)
    expect(result.winnerId).not.toBeNull()
    expect(result.turnsEnded).toBeGreaterThan(0)
  })

  it('reports an unfinished game as not completed, without throwing, at a small step cap', () => {
    const result = simulateGame({ seed: 1, playerCount: 4, maxSteps: 50 })

    expect(result.error).toBeNull()
    expect(result.completed).toBe(false)
    expect(result.winnerId).toBeNull()
    expect(result.steps).toBe(50)
  })

  it('is deterministic for a given seed', () => {
    const a = simulateGame({ seed: 42, playerCount: 3, maxSteps: 5000 })
    const b = simulateGame({ seed: 42, playerCount: 3, maxSteps: 5000 })
    expect(a).toEqual(b)
  })

  it('reports final money for every original player, even a bankrupt one', () => {
    const result = simulateGame({ seed: 1, playerCount: 2, maxSteps: 200000 })
    expect(Object.keys(result.finalMoney)).toEqual(['p1', 'p2'])
  })
})
