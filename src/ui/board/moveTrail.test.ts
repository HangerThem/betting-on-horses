import { describe, expect, it } from 'vitest'
import { board } from '@/data/board'
import { newGame, rollDice, rollForTurn } from '@/game/engine'
import type { GameState } from '@/game/gameState'
import { landingNote, moveTrail } from './moveTrail'

function game(): GameState {
  return newGame(1, [
    { id: 'p1', name: 'Eva' },
    { id: 'p2', name: 'Tomáš' },
  ])
}

const at = (id: (typeof board)[number]) => board.indexOf(id)

describe('moveTrail', () => {
  it('has nothing to show when no one is moving', () => {
    const state = game()
    expect(moveTrail(state, { p1: 0, p2: 0 })).toBeNull()
  })

  it('runs from the shown token to where it stops, wrapping past Start', () => {
    const state = game()
    state.players.p1.position = 2
    state.phase = {
      type: 'moving',
      playerId: 'p1',
      diceTotal: 5,
      doublesCount: 0,
      resume: { type: 'awaitingEndTurn', playerId: 'p1' },
      startBonus: 0,
      byCard: false,
      chain: 0,
    }
    const trail = moveTrail(state, { p1: 38, p2: 0 })!

    expect(trail.path).toEqual([39, 0, 1])
    expect(trail.destination).toBe(2)
    expect([...trail.lit]).toEqual([38, 39, 0, 1, 2])
  })

  it('shrinks as the token hops, leaving nothing between once next door', () => {
    const state = rollDice(game())
    const { position } = state.players.p1
    expect(moveTrail(state, { p1: position - 1, p2: 0 })!.path).toEqual([])
  })

  it('shows where three doubles would have gone, with the corner lit', () => {
    const state = game()
    state.players.p1.position = 3
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 2 }
    state.turnRolls = [
      { dice: [1, 1], spaceId: board[1] },
      { dice: [1, 1], spaceId: board[3] },
    ]
    const trail = moveTrail(rollForTurn(state, [5, 5]), { p1: 3, p2: 0 })!

    expect(trail.destination).toBe(at('disqualification'))
    expect(trail.ghost).toBe(13)
    expect(trail.note.key).toBe('landing.sentOff')
  })
})

describe('landingNote', () => {
  it('prices a free space', () => {
    expect(landingNote(game(), 'p1', at('gavora'))).toEqual({
      key: 'landing.free',
      money: { price: 1200 },
    })
  })

  it('names the owner and rent, or says it costs nothing', () => {
    const state = game()
    state.ownership.gavora.ownerId = 'p2'
    expect(landingNote(state, 'p1', at('gavora'))).toEqual({
      key: 'landing.rent',
      params: { name: 'Tomáš' },
      money: { rent: 40 },
    })
    expect(landingNote(state, 'p2', at('gavora')).key).toBe('landing.own')

    state.ownership.gavora.mortgaged = true
    expect(landingNote(state, 'p1', at('gavora')).key).toBe('landing.mortgaged')
  })

  it('warns about Doping and offers cards', () => {
    expect(landingNote(game(), 'p1', at('doping')).key).toBe('landing.doping')
    expect(landingNote(game(), 'p1', at('fortune-1')).key).toBe('landing.card')
  })
})
