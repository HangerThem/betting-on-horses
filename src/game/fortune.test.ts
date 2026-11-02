import { describe, expect, it } from 'vitest'
import { board } from '@/data/board'
import {
  applyFortuneCard,
  disqualifyPlayer,
  drawFortuneCard,
  spendCancelDisqualificationCard,
} from './fortune'
import { createInitialState, type NewGameInput } from './gameState'

function makeState(overrides: Partial<NewGameInput> = {}) {
  const input: NewGameInput = {
    seed: 42,
    config: { startingMoney: 1000, passStartBonus: 4000, auctionOnDecline: true },
    players: [
      { id: 'p1', name: 'Alice' },
      { id: 'p2', name: 'Bob' },
    ],
    ownableIds: [],
    fortuneDeck: [
      'back-to-free-parking',
      'skip-two-turns',
      'coaching-course',
      'back-three-spaces',
      'back-to-start-without-money',
      'back-to-start-with-money',
      'disqualified',
      'cancel-disqualification',
    ],
    financeDeck: [],
    ...overrides,
  }
  return createInitialState(input)
}

describe('drawFortuneCard', () => {
  it('moves the drawn card from the deck to the discard pile', () => {
    const state = makeState()
    const { cardId, state: next } = drawFortuneCard(state)

    expect(state.fortune.deck).toContain(cardId)
    expect(next.fortune.deck).not.toContain(cardId)
    expect(next.fortune.discardPile).toEqual([cardId])
  })
})

describe('applyFortuneCard', () => {
  it('moves backward to a named space, collecting the Start bonus if it crosses Start', () => {
    const state = makeState()
    state.players.p1.position = board.indexOf('fantome') // just past Start

    const { state: next, amount } = applyFortuneCard(state, 'p1', 'back-to-free-parking')

    expect(next.players.p1.position).toBe(board.indexOf('free-parking'))
    expect(amount).toBe(0)
    expect(next.players.p1.money).toBe(state.players.p1.money + state.config.passStartBonus)
  })

  it('does not collect the Start bonus when passStart is skip, even landing exactly on Start', () => {
    const state = makeState()
    state.players.p1.position = board.indexOf('fantome')

    const { state: next } = applyFortuneCard(state, 'p1', 'back-to-start-without-money')

    expect(next.players.p1.position).toBe(board.indexOf('start'))
    expect(next.players.p1.money).toBe(state.players.p1.money)
  })

  it('collects the Start bonus by default when landing exactly on Start', () => {
    const state = makeState()
    state.players.p1.position = board.indexOf('fantome')

    const { state: next } = applyFortuneCard(state, 'p1', 'back-to-start-with-money')

    expect(next.players.p1.position).toBe(board.indexOf('start'))
    expect(next.players.p1.money).toBe(state.players.p1.money + state.config.passStartBonus)
  })

  it('moves by a relative step count', () => {
    const state = makeState()
    state.players.p1.position = board.indexOf('koran')

    const { state: next } = applyFortuneCard(state, 'p1', 'back-three-spaces')

    expect(next.players.p1.position).toBe(board.indexOf('koran') - 3)
  })

  it('moves forward to the nearest space of a type', () => {
    const state = makeState()
    state.players.p1.position = board.indexOf('start')

    const { state: next } = applyFortuneCard(state, 'p1', 'coaching-course')

    expect(next.players.p1.position).toBe(board.indexOf('coach-1'))
  })

  it('accumulates skip-turns on the player', () => {
    const state = makeState()
    const { state: next, amount } = applyFortuneCard(state, 'p1', 'skip-two-turns')

    expect(next.players.p1.skipTurns).toBe(2)
    expect(amount).toBe(0)
  })

  it('nets a positive amount for an income effect', () => {
    const state = makeState()
    const { state: next, amount } = applyFortuneCard(state, 'p1', 'lucky-find')

    expect(amount).toBe(400)
    expect(next.players.p1.position).toBe(state.players.p1.position)
  })

  it('nets a negative amount for a payment effect', () => {
    const state = makeState()
    const { amount } = applyFortuneCard(state, 'p1', 'vet-fine')

    expect(amount).toBe(-500)
  })

  it('combines a move effect with an income effect on the same card', () => {
    const state = makeState()
    const { state: next, amount } = applyFortuneCard(state, 'p1', 'prize-ceremony')

    expect(next.players.p1.position).toBe(board.indexOf('fantome'))
    expect(amount).toBe(300)
  })

  it('disqualifies the player without ever collecting the Start bonus', () => {
    const state = makeState()
    state.players.p1.position = board.indexOf('fantome')

    const { state: next } = applyFortuneCard(state, 'p1', 'disqualified')

    expect(next.players.p1.position).toBe(board.indexOf('disqualification'))
    expect(next.players.p1.disqualified).toEqual({ turnsServed: 0 })
    expect(next.players.p1.money).toBe(state.players.p1.money)
  })

  it('adds a keep card to the hand instead of applying effects', () => {
    const state = makeState()
    const { state: next, amount } = applyFortuneCard(state, 'p1', 'cancel-disqualification')

    expect(next.players.p1.heldCards).toEqual(['cancel-disqualification'])
    expect(next.players.p1.position).toBe(state.players.p1.position)
    expect(amount).toBe(0)
  })

  it('throws for an unknown card id', () => {
    const state = makeState()
    expect(() => applyFortuneCard(state, 'p1', 'nonexistent' as never)).toThrow(
      'Fortune card with ID nonexistent not found',
    )
  })
})

describe('disqualifyPlayer', () => {
  it('sends the player to Disqualification and marks them disqualified', () => {
    const state = makeState()
    const next = disqualifyPlayer(state, 'p1')

    expect(next.players.p1.position).toBe(board.indexOf('disqualification'))
    expect(next.players.p1.disqualified).toEqual({ turnsServed: 0 })
  })
})

describe('spendCancelDisqualificationCard', () => {
  it('clears disqualification and discards the card', () => {
    let state = makeState()
    state.players.p1.disqualified = { turnsServed: 1 }
    state.players.p1.heldCards = ['cancel-disqualification']

    const next = spendCancelDisqualificationCard(state, 'p1')

    expect(next.players.p1.disqualified).toBeNull()
    expect(next.players.p1.heldCards).toEqual([])
    expect(next.fortune.discardPile).toEqual(['cancel-disqualification'])
  })

  it('throws if the player does not hold the card', () => {
    const state = makeState()
    expect(() => spendCancelDisqualificationCard(state, 'p1')).toThrow(
      'Player p1 does not hold a cancel-disqualification card',
    )
  })
})
