import { describe, expect, it } from 'vitest'
import { raisableCash } from './assets'
import { newGame } from './engine'
import type { GameState } from './gameState'

function game(): GameState {
  return newGame(1, [
    { id: 'p1', name: 'A' },
    { id: 'p2', name: 'B' },
  ])
}

describe('raisableCash', () => {
  it('is nothing for a player with no spaces', () => {
    expect(raisableCash(game(), 'p1')).toBe(0)
  })

  it('counts every preparation sold and every space mortgaged', () => {
    const state = game()
    state.ownership['lady-anne'] = { ownerId: 'p1', mortgaged: false, raceLevel: 2 }
    state.ownership.pasek = { ownerId: 'p1', mortgaged: false, raceLevel: 2 }
    state.ownership.koran = { ownerId: 'p1', mortgaged: false, raceLevel: 1 }
    state.ownership['coach-1'] = { ownerId: 'p1', mortgaged: false, raceLevel: 0 }
    expect(raisableCash(state, 'p1')).toBe(7700)
  })

  it('refunds the seasonal race at its own price', () => {
    const state = game()
    state.ownership['lady-anne'] = { ownerId: 'p1', mortgaged: false, raceLevel: 5 }
    expect(raisableCash(state, 'p1')).toBe(1000 + 4 * 500 + 550)
  })

  it('counts nothing for a space that is already mortgaged', () => {
    const state = game()
    state.ownership['coach-1'] = { ownerId: 'p1', mortgaged: true, raceLevel: 0 }
    expect(raisableCash(state, 'p1')).toBe(0)
  })
})
