import { describe, expect, it } from 'vitest'
import { horseMap } from '@/data/horses'
import { createInitialState, type NewGameInput } from './gameState'
import {
  countRacePreparations,
  countSeasonalRacePreparations,
  horseRent,
  ownsStable,
  prepareForRace,
  prepareForSeasonalRace,
  sellRacePreparation,
  seasonalRacePreparationPrice,
  SEASONAL_RACE_PREPARATION_PRICE_MODIFIER,
} from './race'

// The orange stable is the board's smallest (fantome + gavora), which keeps the
// own-the-whole-stable setup in these tests minimal.
const ORANGE_STABLE_HORSES = ['fantome', 'gavora'] as const

function makeState(overrides: Partial<NewGameInput> = {}) {
  const input: NewGameInput = {
    seed: 1,
    config: { startingMoney: 10000, passStartBonus: 4000, auctionOnDecline: true },
    players: [
      { id: 'p1', name: 'Alice' },
      { id: 'p2', name: 'Bob' },
    ],
    ownableIds: [...ORANGE_STABLE_HORSES],
    fortuneDeck: [],
    financeDeck: [],
    ...overrides,
  }
  return createInitialState(input)
}

describe('seasonalRacePreparationPrice', () => {
  it('calculates the seasonal race preparation price correctly', () => {
    const horseId = 'fantome'
    const horse = horseMap.get(horseId)
    if (!horse) {
      throw new Error(`Horse with ID ${horseId} not found`)
    }
    const expectedPrice =
      horse.racePreparationPrice * (1 + SEASONAL_RACE_PREPARATION_PRICE_MODIFIER)
    expect(seasonalRacePreparationPrice(horseId)).toBeCloseTo(expectedPrice)
  })

  it('throws an error for an unknown horse ID', () => {
    const unknownHorseId = 'unknownHorse'
    expect(() => seasonalRacePreparationPrice(unknownHorseId)).toThrow(
      `Horse with ID ${unknownHorseId} not found`,
    )
  })
})

describe('horseRent', () => {
  it('charges the flat base rent when unprepared', () => {
    expect(horseRent('fantome', 0)).toBe(horseMap.get('fantome')!.horseRentPrice)
  })

  it('charges the matching race-profit tier for levels 1-4', () => {
    const horse = horseMap.get('fantome')!
    expect(horseRent('fantome', 1)).toBe(horse.raceProfits[0])
    expect(horseRent('fantome', 4)).toBe(horse.raceProfits[3])
  })

  it('charges the seasonal race profit at level 5', () => {
    expect(horseRent('fantome', 5)).toBe(horseMap.get('fantome')!.raceProfits[4])
  })
})

describe('ownsStable', () => {
  it('is false until every horse in the stable is owned by the same player', () => {
    const state = makeState()
    state.ownership.fantome.ownerId = 'p1'
    expect(ownsStable(state, 'p1', 'orange')).toBe(false)

    state.ownership.gavora.ownerId = 'p1'
    expect(ownsStable(state, 'p1', 'orange')).toBe(true)
  })
})

function ownedOrangeStableState() {
  const state = makeState()
  for (const id of ORANGE_STABLE_HORSES) {
    state.ownership[id].ownerId = 'p1'
  }
  return state
}

describe('prepareForRace', () => {
  it('charges the preparation price and raises the level by one', () => {
    const state = ownedOrangeStableState()
    const next = prepareForRace(state, 'p1', 'fantome')
    const price = horseMap.get('fantome')!.racePreparationPrice

    expect(next.ownership.fantome.raceLevel).toBe(1)
    expect(next.players.p1.money).toBe(state.players.p1.money - price)
  })

  it('throws if the player does not own every horse in the stable', () => {
    const state = makeState()
    state.ownership.fantome.ownerId = 'p1'
    // gavora stays unowned, so the orange stable isn't a full monopoly yet.

    expect(() => prepareForRace(state, 'p1', 'fantome')).toThrow(
      'You must own every horse in the stable before preparing it for a race',
    )
  })

  it('throws if the horse is mortgaged', () => {
    const state = ownedOrangeStableState()
    state.ownership.fantome.mortgaged = true

    expect(() => prepareForRace(state, 'p1', 'fantome')).toThrow(
      'This horse is mortgaged; lift the mortgage before preparing it',
    )
  })

  it('throws once already at the maximum level', () => {
    const state = ownedOrangeStableState()
    state.ownership.fantome.raceLevel = 4

    expect(() => prepareForRace(state, 'p1', 'fantome')).toThrow(
      'This horse is already fully prepared; enter the seasonal race instead',
    )
  })

  it('throws if the player cannot afford it', () => {
    const state = ownedOrangeStableState()
    state.players.p1.money = 0

    expect(() => prepareForRace(state, 'p1', 'fantome')).toThrow(
      'Not enough money to prepare this horse',
    )
  })
})

describe('prepareForSeasonalRace', () => {
  it('upgrades a fully prepared horse to the seasonal level', () => {
    const state = makeState()
    for (const id of ORANGE_STABLE_HORSES) {
      state.ownership[id].ownerId = 'p1'
    }
    state.ownership.fantome.raceLevel = 4

    const next = prepareForSeasonalRace(state, 'p1', 'fantome')
    const price = seasonalRacePreparationPrice('fantome')

    expect(next.ownership.fantome.raceLevel).toBe(5)
    expect(next.players.p1.money).toBe(state.players.p1.money - price)
  })

  it('throws if the horse is not yet fully prepared', () => {
    const state = makeState()
    for (const id of ORANGE_STABLE_HORSES) {
      state.ownership[id].ownerId = 'p1'
    }
    state.ownership.fantome.raceLevel = 2

    expect(() => prepareForSeasonalRace(state, 'p1', 'fantome')).toThrow(
      'This horse must be fully prepared before entering the seasonal race',
    )
  })
})

describe('sellRacePreparation', () => {
  it('refunds half the preparation price and lowers the level by one', () => {
    const state = makeState()
    state.ownership.fantome.ownerId = 'p1'
    state.ownership.fantome.raceLevel = 2

    const next = sellRacePreparation(state, 'p1', 'fantome')
    const refund = Math.floor(horseMap.get('fantome')!.racePreparationPrice * 0.5)

    expect(next.ownership.fantome.raceLevel).toBe(1)
    expect(next.players.p1.money).toBe(state.players.p1.money + refund)
  })

  it('steps down from the seasonal level back to fully prepared', () => {
    const state = makeState()
    state.ownership.fantome.ownerId = 'p1'
    state.ownership.fantome.raceLevel = 5

    const next = sellRacePreparation(state, 'p1', 'fantome')
    const refund = Math.floor(seasonalRacePreparationPrice('fantome') * 0.5)

    expect(next.ownership.fantome.raceLevel).toBe(4)
    expect(next.players.p1.money).toBe(state.players.p1.money + refund)
  })

  it('throws if there is nothing to sell', () => {
    const state = makeState()
    state.ownership.fantome.ownerId = 'p1'

    expect(() => sellRacePreparation(state, 'p1', 'fantome')).toThrow(
      'This horse has no race preparation to sell',
    )
  })
})

describe('countRacePreparations / countSeasonalRacePreparations', () => {
  it('counts race preparations and seasonal races per player', () => {
    const state = makeState()
    state.ownership.fantome.ownerId = 'p1'
    state.ownership.fantome.raceLevel = 2
    state.ownership.gavora.ownerId = 'p1'
    state.ownership.gavora.raceLevel = 5

    expect(countRacePreparations(state, 'p1')).toBe(1)
    expect(countSeasonalRacePreparations(state, 'p1')).toBe(1)
    expect(countRacePreparations(state, 'p2')).toBe(0)
  })
})
