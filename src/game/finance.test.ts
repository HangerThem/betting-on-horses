import { describe, expect, it } from 'vitest'
import { applyFinanceCard, drawFinanceCard } from './finance'
import { createInitialState, type NewGameInput } from './gameState'

function makeState(overrides: Partial<NewGameInput> = {}) {
  const input: NewGameInput = {
    seed: 12345,
    config: { startingMoney: 1000, passStartBonus: 200, auctionOnDecline: true },
    players: [
      { id: 'p1', name: 'Alice' },
      { id: 'p2', name: 'Bob' },
      { id: 'p3', name: 'Carol' },
    ],
    ownableIds: [],
    fortuneDeck: [],
    financeDeck: ['contribution', 'lottery-win', 'birthday', 'race-tax'],
    ...overrides,
  }
  return createInitialState(input)
}

describe('drawFinanceCard', () => {
  it('moves the drawn card from the deck to the discard pile', () => {
    const state = makeState()
    const { cardId, state: next } = drawFinanceCard(state)

    expect(state.finance.deck).toContain(cardId)
    expect(next.finance.deck).not.toContain(cardId)
    expect(next.finance.deck.length).toBe(state.finance.deck.length - 1)
    expect(next.finance.discardPile).toEqual([cardId])
  })

  it('is deterministic for a given rng state', () => {
    const state = makeState()
    const a = drawFinanceCard(state)
    const b = drawFinanceCard(state)
    expect(a.cardId).toBe(b.cardId)
  })

  it('reshuffles the discard pile once the deck is empty', () => {
    let state = makeState({ financeDeck: ['contribution'] })
    ;({ state } = drawFinanceCard(state))
    expect(state.finance.deck).toHaveLength(0)
    expect(state.finance.discardPile).toEqual(['contribution'])

    const { cardId, state: next } = drawFinanceCard(state)
    expect(cardId).toBe('contribution')
    expect(next.finance.discardPile).toEqual(['contribution'])
  })
})

describe('applyFinanceCard', () => {
  it('returns a negative amount for a payment card', () => {
    const state = makeState()
    const { amount } = applyFinanceCard(state, 'p1', 'contribution')
    expect(amount).toBe(-4000)
  })

  it('returns a positive amount for an income card', () => {
    const state = makeState()
    const { amount } = applyFinanceCard(state, 'p1', 'lottery-win')
    expect(amount).toBe(1000)
  })

  it('collects a birthday gift from every other player, capped at what they have', () => {
    const state = makeState()
    state.players.p2.money = 50

    const { state: next, amount } = applyFinanceCard(state, 'p1', 'birthday')

    // p2 can only afford 50 of the 200 owed; p3 pays the full 200.
    expect(amount).toBe(250)
    expect(next.players.p2.money).toBe(0)
    expect(next.players.p3.money).toBe(state.players.p3.money - 200)
    expect(next.players.p1.money).toBe(state.players.p1.money)
  })

  it('charges race-tax per occupied race and per occupied seasonal race', () => {
    const state = makeState({ ownableIds: ['fantome', 'gavora'] })
    state.ownership.fantome.ownerId = 'p1'
    state.ownership.fantome.raceLevel = 2 // an "occupied race"
    state.ownership.gavora.ownerId = 'p1'
    state.ownership.gavora.raceLevel = 5 // an "occupied seasonal race"

    const { amount } = applyFinanceCard(state, 'p1', 'race-tax')

    expect(amount).toBe(-(1600 * 1 + 4800 * 1))
  })

  it('throws for an unknown card id', () => {
    const state = makeState()
    expect(() => applyFinanceCard(state, 'p1', 'nonexistent' as never)).toThrow(
      'Finance card with ID nonexistent not found',
    )
  })
})
