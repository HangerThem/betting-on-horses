import { horseMap, type HorseId } from '@/data/horses'
import { ownedBy, type GameState, type OwnableId, type PlayerId, type RaceLevel } from './gameState'

export const SEASONAL_RACE_PREPARATION_PRICE_MODIFIER = 0.1

const MAX_RACE_LEVEL = 4
const SEASONAL_RACE_LEVEL = 5

export function seasonalRacePreparationPrice(horseId: string): number {
  const horse = horseMap.get(horseId as HorseId)
  if (!horse) {
    throw new Error(`Horse with ID ${horseId} not found`)
  }
  return horse.racePreparationPrice * (1 + SEASONAL_RACE_PREPARATION_PRICE_MODIFIER)
}

function isHorse(id: OwnableId): id is HorseId {
  return horseMap.has(id as HorseId)
}

/**
 * Rent for landing on a horse: base rent unprepared, then the matching race-profit tier.
 * This is the same role houses/hotels play in Monopoly, just named after race preparations.
 */
export function horseRent(horseId: HorseId, raceLevel: RaceLevel): number {
  const horse = horseMap.get(horseId)
  if (!horse) {
    throw new Error(`Horse with ID ${horseId} not found`)
  }
  if (raceLevel === 0) return horse.horseRentPrice
  return horse.raceProfits[raceLevel - 1]
}

/**
 * True once a player owns every horse in a stable — required before preparing any of them,
 * mirroring Monopoly's full-color-group requirement for building houses.
 */
export function ownsStable(state: GameState, playerId: PlayerId, stableId: string): boolean {
  const stableHorses = Array.from(horseMap.values()).filter((horse) => horse.stableId === stableId)
  return stableHorses.every((horse) => state.ownership[horse.id as HorseId]?.ownerId === playerId)
}

function requireOwnedUnmortgagedHorse(state: GameState, playerId: PlayerId, horseId: HorseId) {
  const horse = horseMap.get(horseId)
  if (!horse) {
    throw new Error(`Horse with ID ${horseId} not found`)
  }
  const ownership = state.ownership[horseId]
  if (ownership.ownerId !== playerId) {
    throw new Error('You do not own this horse')
  }
  if (ownership.mortgaged) {
    throw new Error('This horse is mortgaged; lift the mortgage before preparing it')
  }
  if (!ownsStable(state, playerId, horse.stableId)) {
    throw new Error('You must own every horse in the stable before preparing it for a race')
  }
  return horse
}

/** Buys the next race preparation level (1-4) for a horse, like adding a house. */
export function prepareForRace(state: GameState, playerId: PlayerId, horseId: HorseId): GameState {
  const horse = requireOwnedUnmortgagedHorse(state, playerId, horseId)
  const ownership = state.ownership[horseId]
  if (ownership.raceLevel >= MAX_RACE_LEVEL) {
    throw new Error('This horse is already fully prepared; enter the seasonal race instead')
  }

  const player = state.players[playerId]
  if (player.money < horse.racePreparationPrice) {
    throw new Error('Not enough money to prepare this horse')
  }

  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: { ...player, money: player.money - horse.racePreparationPrice },
    },
    ownership: {
      ...state.ownership,
      [horseId]: { ...ownership, raceLevel: (ownership.raceLevel + 1) as RaceLevel },
    },
  }
}

/** Upgrades a fully prepared horse (level 4) to the seasonal race, like swapping houses for a hotel. */
export function prepareForSeasonalRace(
  state: GameState,
  playerId: PlayerId,
  horseId: HorseId,
): GameState {
  requireOwnedUnmortgagedHorse(state, playerId, horseId)
  const ownership = state.ownership[horseId]
  if (ownership.raceLevel !== MAX_RACE_LEVEL) {
    throw new Error('This horse must be fully prepared before entering the seasonal race')
  }

  const price = seasonalRacePreparationPrice(horseId)
  const player = state.players[playerId]
  if (player.money < price) {
    throw new Error('Not enough money for the seasonal race')
  }

  return {
    ...state,
    players: { ...state.players, [playerId]: { ...player, money: player.money - price } },
    ownership: { ...state.ownership, [horseId]: { ...ownership, raceLevel: SEASONAL_RACE_LEVEL } },
  }
}

/** What selling back the top preparation on a horse at this level refunds. */
export function preparationRefund(horseId: HorseId, raceLevel: RaceLevel): number {
  const horse = horseMap.get(horseId)
  if (!horse) {
    throw new Error(`Horse with ID ${horseId} not found`)
  }
  const price =
    raceLevel === SEASONAL_RACE_LEVEL
      ? seasonalRacePreparationPrice(horseId)
      : horse.racePreparationPrice
  return Math.floor(price * 0.5)
}

/**
 * Sells back one level of preparation at half its price — the same escape hatch Monopoly
 * gives for houses, and the only way to clear a horse for mortgaging.
 */
export function sellRacePreparation(
  state: GameState,
  playerId: PlayerId,
  horseId: HorseId,
): GameState {
  const horse = horseMap.get(horseId)
  if (!horse) {
    throw new Error(`Horse with ID ${horseId} not found`)
  }
  const ownership = state.ownership[horseId]
  if (ownership.ownerId !== playerId) {
    throw new Error('You do not own this horse')
  }
  if (ownership.raceLevel === 0) {
    throw new Error('This horse has no race preparation to sell')
  }

  const isSeasonal = ownership.raceLevel === SEASONAL_RACE_LEVEL
  const refund = preparationRefund(horseId, ownership.raceLevel)
  const nextLevel: RaceLevel = isSeasonal
    ? MAX_RACE_LEVEL
    : ((ownership.raceLevel - 1) as RaceLevel)
  const player = state.players[playerId]

  return {
    ...state,
    players: { ...state.players, [playerId]: { ...player, money: player.money + refund } },
    ownership: { ...state.ownership, [horseId]: { ...ownership, raceLevel: nextLevel } },
  }
}

/** Horses with 1-4 preparations — "occupied races" in the finance cards' wording. */
export function countRacePreparations(state: GameState, playerId: PlayerId): number {
  return ownedBy(state, playerId).filter((id) => {
    if (!isHorse(id)) return false
    const level = state.ownership[id].raceLevel
    return level >= 1 && level <= MAX_RACE_LEVEL
  }).length
}

/** Horses at the seasonal race level — "occupied seasonal races" in the finance cards' wording. */
export function countSeasonalRacePreparations(state: GameState, playerId: PlayerId): number {
  return ownedBy(state, playerId).filter(
    (id) => isHorse(id) && state.ownership[id].raceLevel === SEASONAL_RACE_LEVEL,
  ).length
}
