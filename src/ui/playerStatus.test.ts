import { describe, expect, it } from 'vitest'
import { newGame } from '@/game/engine'
import type { GameState } from '@/game/gameState'
import { isRowLit, playerStatus } from './playerStatus'

function game(): GameState {
  return newGame(1, [
    { id: 'p1', name: 'Eva' },
    { id: 'p2', name: 'Tomáš' },
    { id: 'p3', name: 'Karel', isBot: true },
  ])
}

const resume = { type: 'awaitingEndTurn' as const, playerId: 'p1' }

describe('playerStatus', () => {
  it('says a person is rolling, and has nothing for the others', () => {
    const state = game()
    expect(playerStatus(state, 'p1')?.key).toBe('players.rolling')
    expect(playerStatus(state, 'p2')).toBeNull()
  })

  it('says a bot on the move is thinking', () => {
    const state = game()
    state.phase = { type: 'awaitingRoll', playerId: 'p3', doublesCount: 0 }
    expect(playerStatus(state, 'p3')).toMatchObject({ tone: 'muted', key: 'players.thinking' })
  })

  it('puts debt ahead of being disqualified', () => {
    const state = game()
    state.players.p1.disqualified = { turnsServed: 1 }
    expect(playerStatus(state, 'p1')).toMatchObject({
      tone: 'danger',
      params: { turn: 2, max: 3 },
    })

    state.phase = { type: 'debt', debtorId: 'p1', creditorId: 'p2', amount: 3500, resume }
    expect(playerStatus(state, 'p1')).toMatchObject({
      tone: 'warning',
      key: 'players.owes',
      params: { amount: 3500, name: 'Tomáš' },
    })
  })

  it('says who is bidding and who declined', () => {
    const state = game()
    state.phase = {
      type: 'auction',
      spaceId: 'gavora',
      currentBidderId: 'p2',
      highBid: 0,
      highBidderId: null,
      passed: [],
      resume,
    }
    expect(playerStatus(state, 'p2')?.key).toBe('players.bidding')
    expect(playerStatus(state, 'p1')?.key).toBe('players.declined')
    expect(isRowLit(state, 'p1')).toBe(true)
    expect(isRowLit(state, 'p2')).toBe(true)
    expect(isRowLit(state, 'p3')).toBe(false)
  })

  it('keeps saying when a bankrupt player went out, above anything else', () => {
    const state = game()
    state.turnOrder = ['p1', 'p3']
    state.eliminations = [{ playerId: 'p2', round: 12, creditorId: 'bank', raceLevel: 0 }]
    state.players.p2.skipTurns = 2
    expect(playerStatus(state, 'p2')).toEqual({
      tone: 'muted',
      key: 'players.out',
      params: { round: 12 },
    })
  })

  it('follows a move and the run of doubles', () => {
    const state = game()
    state.phase = {
      type: 'moving',
      playerId: 'p1',
      diceTotal: 4,
      doublesCount: 1,
      resume: { type: 'awaitingEndTurn', playerId: 'p1' },
      startBonus: 0,
      byCard: false,
      chain: 0,
    }
    state.lastRoll = [1, 3]
    state.turnRolls = [{ dice: [1, 3], spaceId: 'gavora' }]
    expect(playerStatus(state, 'p1')).toMatchObject({
      key: 'players.moving',
      params: { dice: '1 + 3' },
    })

    state.turnRolls = [{ dice: [2, 2], spaceId: 'gavora' }]
    expect(playerStatus(state, 'p1')?.key).toBe('players.doublesAgain')

    state.turnRolls = [
      { dice: [2, 2], spaceId: 'gavora' },
      { dice: [3, 3], spaceId: 'pasek' },
    ]
    expect(playerStatus(state, 'p1')).toMatchObject({ tone: 'warning', params: { doubles: 2 } })
  })

  it('says why after three doubles', () => {
    const state = game()
    state.players.p1.disqualified = { turnsServed: 0 }
    state.phase = { type: 'awaitingEndTurn', playerId: 'p1' }
    state.turnRolls = [
      { dice: [2, 2], spaceId: 'gavora' },
      { dice: [3, 3], spaceId: 'pasek' },
      { dice: [5, 5], spaceId: 'japan' },
    ]
    expect(playerStatus(state, 'p1')).toMatchObject({ tone: 'danger', key: 'players.threeDoubles' })
  })

  it('shows rent to both sides until it clears', () => {
    const state = game()
    state.lastRent = {
      payerId: 'p1',
      ownerId: 'p2',
      spaceId: 'gavora',
      amount: 40,
      payerBefore: 100,
      ownerBefore: 100,
    }
    expect(playerStatus(state, 'p1')?.key).toBe('players.paidRent')
    expect(playerStatus(state, 'p2')?.key).toBe('players.receivedRent')
  })
})
