import { describe, it, expect } from 'vitest'
import { createInitialState, ownedBy, type NewGameInput } from './gameState'

const NEW_GAME_INPUT: NewGameInput = {
  seed: 12345,
  config: {
    startingMoney: 1000,
    passStartBonus: 200,
    auctionOnDecline: true,
  },
  players: [
    { id: 'player1', name: 'Alice' },
    { id: 'player2', name: 'Bob' },
  ],
  ownableIds: ['coach-1', 'fantome', 'stable'],
  fortuneDeck: ['back-three-spaces', 'cancel-disqualification'],
  financeDeck: ['birthday', 'tax-refund'],
}

describe('gameState', () => {
  it('creates an initial game state correctly', () => {
    const state = createInitialState(NEW_GAME_INPUT)

    expect(state.rng).toBe(12345)
    expect(state.config.startingMoney).toBe(1000)
    expect(state.turnOrder).toEqual(['player1', 'player2'])
    expect(Object.keys(state.players)).toEqual(['player1', 'player2'])
    expect(state.ownership['coach-1'].ownerId).toBeNull()
    expect(state.fortune.deck).toEqual(['back-three-spaces', 'cancel-disqualification'])
    expect(state.finance.deck).toEqual(['birthday', 'tax-refund'])
    expect(state.phase.type).toBe('lobby')
  })

  it('returns the correct owned ownables for a player', () => {
    const state = createInitialState(NEW_GAME_INPUT)
    state.ownership['coach-1'].ownerId = 'player1'
    state.ownership['fantome'].ownerId = 'player2'

    const player1Owned = ownedBy(state, 'player1')
    const player2Owned = ownedBy(state, 'player2')

    expect(player1Owned).toEqual(['coach-1'])
    expect(player2Owned).toEqual(['fantome'])
  })
  it('keeps chosen player colours', () => {
    const state = createInitialState({
      ...NEW_GAME_INPUT,
      players: [
        { id: 'player1', name: 'Alice', color: 'green' },
        { id: 'player2', name: 'Bob', color: 'blue' },
      ],
    })

    expect(state.players.player1.color).toBe('green')
    expect(state.players.player2.color).toBe('blue')
  })

  it('gives players without a colour the first one nobody has chosen', () => {
    const state = createInitialState({
      ...NEW_GAME_INPUT,
      players: [
        { id: 'player1', name: 'Alice' },
        { id: 'player2', name: 'Bob', color: 'pink' },
        { id: 'player3', name: 'Cleo' },
      ],
    })

    expect(state.players.player1.color).toBe('red')
    expect(state.players.player2.color).toBe('pink')
    expect(state.players.player3.color).toBe('blue')
  })
})
