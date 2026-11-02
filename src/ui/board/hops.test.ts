import { describe, expect, it } from 'vitest'
import { newGame } from '@/game/engine'
import type { GameState } from '@/game/gameState'
import { hopTowards, shownPositionsOf, type ShownPositions } from './hops'

const BOARD = 40

function game(): GameState {
  return newGame(1, [
    { id: 'p1', name: 'Eva' },
    { id: 'p2', name: 'Tom' },
  ])
}

function moved(state: GameState, id: string, position: number): GameState {
  return { ...state, players: { ...state.players, [id]: { ...state.players[id], position } } }
}

// Hops until nothing changes, returning every position p1 passed through.
function path(shown: ShownPositions, state: GameState): number[] {
  const steps: number[] = []
  for (let next = hopTowards(shown, state, BOARD); next !== shown; ) {
    shown = next
    steps.push(shown.positions.p1)
    next = hopTowards(shown, state, BOARD)
  }
  return steps
}

describe('hopTowards', () => {
  it('returns the same object once every token has arrived', () => {
    const state = game()
    const shown = shownPositionsOf(state)
    expect(hopTowards(shown, state, BOARD)).toBe(shown)
  })

  it('hops forward one tile at a time', () => {
    const state = game()
    expect(path(shownPositionsOf(state), moved(state, 'p1', 4))).toEqual([1, 2, 3, 4])
  })

  it('wraps past Start', () => {
    const before = moved(game(), 'p1', 38)
    expect(path(shownPositionsOf(before), moved(before, 'p1', 2))).toEqual([39, 0, 1, 2])
  })

  it('hops backwards when that is the shorter way, as for "go back" cards', () => {
    const before = moved(game(), 'p1', 10)
    expect(path(shownPositionsOf(before), moved(before, 'p1', 7))).toEqual([9, 8, 7])
  })

  it('jumps straight to disqualification', () => {
    const before = moved(game(), 'p1', 25)
    const after = moved(before, 'p1', 10)
    after.players.p1.disqualified = { turnsServed: 0 }
    expect(path(shownPositionsOf(before), after)).toEqual([10])
  })

  it('jumps everyone back when a new game starts', () => {
    const before = { ...moved(game(), 'p1', 25), round: 6 }
    expect(path(shownPositionsOf(before), game())).toEqual([0])
  })
})
