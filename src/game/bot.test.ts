import { describe, expect, it } from 'vitest'
import { horseMap } from '@/data/horses'
import {
  applyBotCommand,
  decideAssetToLiquidate,
  decideBid,
  decideBotCommand,
  decideMortgageLift,
  decidePurchase,
  decideRacePreparation,
} from './bot'
import { newGame } from './engine'
import { createInitialState, type NewGameInput } from './gameState'

const ORANGE_STABLE_HORSES = ['fantome', 'gavora'] as const

function makeState(overrides: Partial<NewGameInput> = {}) {
  const input: NewGameInput = {
    seed: 1,
    config: { startingMoney: 5000, passStartBonus: 4000, auctionOnDecline: true },
    players: [
      { id: 'p1', name: 'Alice' },
      { id: 'p2', name: 'Bob' },
    ],
    ownableIds: ['fantome'],
    fortuneDeck: [],
    financeDeck: [],
    ...overrides,
  }
  return createInitialState(input)
}

describe('decidePurchase', () => {
  it('buys when it can afford the price and still clear the reserve', () => {
    const state = makeState()
    expect(decidePurchase(state, 'p1', 'fantome')).toBe(true)
  })

  it('declines when buying would dip below the reserve', () => {
    const state = makeState({
      config: { startingMoney: 2000, passStartBonus: 4000, auctionOnDecline: true },
    })
    expect(decidePurchase(state, 'p1', 'fantome')).toBe(false)
  })
})

describe('decideBid', () => {
  it('bids a capped increment above the current high bid', () => {
    const state = makeState()
    const decision = decideBid(state, 'p1', 'fantome', 0, null)
    expect(decision).toEqual({ action: 'bid', amount: expect.any(Number) })
  })

  it('never bids above the space face value', () => {
    const state = makeState()
    const price = horseMap.get('fantome')!.buyPrice
    const decision = decideBid(state, 'p1', 'fantome', price, 'p2')
    expect(decision).toEqual({ action: 'pass' })
  })

  it('passes instead of bidding against its own standing bid', () => {
    const state = makeState()
    const decision = decideBid(state, 'p1', 'fantome', 500, 'p1')
    expect(decision).toEqual({ action: 'pass' })
  })

  it('passes once bidding further would dip below the reserve', () => {
    const state = makeState({
      config: { startingMoney: 1000, passStartBonus: 4000, auctionOnDecline: true },
    })
    const decision = decideBid(state, 'p1', 'fantome', 0, null)
    expect(decision).toEqual({ action: 'pass' })
  })
})

describe('decideAssetToLiquidate', () => {
  it('prefers selling a race preparation over mortgaging', () => {
    const state = makeState({ ownableIds: ['fantome', 'gavora'] })
    state.ownership.fantome.ownerId = 'p1'
    state.ownership.fantome.raceLevel = 2
    state.ownership.gavora.ownerId = 'p1'

    expect(decideAssetToLiquidate(state, 'p1')).toEqual({
      type: 'sellRacePreparation',
      horseId: 'fantome',
    })
  })

  it('falls back to mortgaging the first unmortgaged space', () => {
    const state = makeState({ ownableIds: ['fantome', 'gavora'] })
    state.ownership.fantome.ownerId = 'p1'
    state.ownership.gavora.ownerId = 'p1'

    expect(decideAssetToLiquidate(state, 'p1')).toEqual({ type: 'mortgage', spaceId: 'fantome' })
  })

  it('returns null once nothing is left to liquidate', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome.ownerId = 'p1'
    state.ownership.fantome.mortgaged = true

    expect(decideAssetToLiquidate(state, 'p1')).toBeNull()
  })
})

function monopolizedState() {
  const state = makeState({
    ownableIds: [...ORANGE_STABLE_HORSES],
    config: { startingMoney: 50000, passStartBonus: 4000, auctionOnDecline: true },
  })
  for (const id of ORANGE_STABLE_HORSES) {
    state.ownership[id].ownerId = 'p1'
  }
  return state
}

describe('decideRacePreparation', () => {
  it('prepares a horse once the whole stable is owned', () => {
    const state = monopolizedState()
    expect(decideRacePreparation(state, 'p1')).toEqual({ type: 'prepare', horseId: 'fantome' })
  })

  it('does nothing without the full stable monopoly', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome.ownerId = 'p1'
    expect(decideRacePreparation(state, 'p1')).toBeNull()
  })

  it('skips a mortgaged horse even if the stable is owned', () => {
    const state = monopolizedState()
    state.ownership.fantome.mortgaged = true
    expect(decideRacePreparation(state, 'p1')).toEqual({ type: 'prepare', horseId: 'gavora' })
  })

  it('upgrades to the seasonal race once fully prepared', () => {
    const state = monopolizedState()
    state.ownership.fantome.raceLevel = 4
    expect(decideRacePreparation(state, 'p1')).toEqual({
      type: 'prepareSeasonal',
      horseId: 'fantome',
    })
  })

  it('does nothing when the reserve would be broken', () => {
    const state = monopolizedState()
    state.players.p1.money = 500
    expect(decideRacePreparation(state, 'p1')).toBeNull()
  })
})

describe('smarter money decisions', () => {
  it('dips into its cushion to finish a stable, but not for a stray horse', () => {
    const state = makeState({ ownableIds: ['fantome', 'gavora'] })
    state.players.p1.money = horseMap.get('fantome')!.buyPrice + 400
    expect(decidePurchase(state, 'p1', 'fantome')).toBe(false)

    state.ownership.gavora.ownerId = 'p1'
    expect(decidePurchase(state, 'p1', 'fantome')).toBe(true)
  })

  it('bids above face value for a space that finishes its stable', () => {
    const state = makeState({ ownableIds: ['fantome', 'gavora'] })
    state.ownership.gavora.ownerId = 'p1'
    const price = horseMap.get('fantome')!.buyPrice
    expect(decideBid(state, 'p1', 'fantome', price, 'p2').action).toBe('bid')
  })

  it('mortgages a stray space before touching a prepared stable', () => {
    const state = makeState({ ownableIds: ['fantome', 'gavora', 'pasek'] })
    state.ownership.fantome = { ownerId: 'p1', mortgaged: false, raceLevel: 2 }
    state.ownership.gavora = { ownerId: 'p1', mortgaged: false, raceLevel: 0 }
    state.ownership.pasek = { ownerId: 'p1', mortgaged: false, raceLevel: 0 }
    expect(decideAssetToLiquidate(state, 'p1')).toEqual({ type: 'mortgage', spaceId: 'pasek' })
  })

  it('sits out disqualification when the next roll is too dangerous', () => {
    const state = makeState({ ownableIds: ['lady-anne'] })
    state.players.p1.disqualified = { turnsServed: 0 }
    state.players.p1.heldCards = ['cancel-disqualification']
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
    expect(decideBotCommand(state)).toEqual({ type: 'playCard', playerId: 'p1' })

    state.ownership['lady-anne'] = { ownerId: 'p2', mortgaged: false, raceLevel: 5 }
    state.players.p1.position = 0
    state.players.p1.money = 1000
    expect(decideBotCommand(state)).toEqual({ type: 'roll' })
  })
})

describe('decideMortgageLift', () => {
  it('lifts a space in a full stable before a more valuable stray one', () => {
    const state = monopolizedState()
    state.ownership.fantome.mortgaged = true
    state.ownership = {
      ...state.ownership,
      'coach-1': { ownerId: 'p1', mortgaged: true, raceLevel: 0 },
    }
    expect(decideMortgageLift(state, 'p1')).toBe('fantome')
  })

  it('waits while it can not spare the cash', () => {
    const state = monopolizedState()
    state.ownership.fantome.mortgaged = true
    state.players.p1.money = 1000
    expect(decideMortgageLift(state, 'p1')).toBeNull()
  })

  it('comes before preparing or ending the turn', () => {
    const state = monopolizedState()
    state.ownership.fantome.mortgaged = true
    state.phase = { type: 'awaitingEndTurn', playerId: 'p1' }
    expect(decideBotCommand(state)).toEqual({ type: 'lift', playerId: 'p1', spaceId: 'fantome' })
  })
})

describe('decideRacePreparation by return', () => {
  it('prefers the preparation that adds the most rent for the money', () => {
    const state = monopolizedState()
    state.ownership.fantome.raceLevel = 3
    expect(decideRacePreparation(state, 'p1')).toEqual({ type: 'prepare', horseId: 'fantome' })
  })
})

describe('decideBotCommand', () => {
  it('has no move once the game is over', () => {
    const state = makeState()
    state.phase = { type: 'gameOver', winnerId: 'p1' }
    expect(decideBotCommand(state)).toBeNull()
  })

  it('always has a legal move while a game is running', () => {
    let state = newGame(7, [
      { id: 'p1', name: 'A', isBot: true },
      { id: 'p2', name: 'B', isBot: true },
      { id: 'p3', name: 'C', isBot: true },
    ])
    for (let step = 0; step < 3000 && state.phase.type !== 'gameOver'; step++) {
      state = applyBotCommand(state, decideBotCommand(state)!)
    }
    expect(state.phase.type).not.toBe('lobby')
  })
})
