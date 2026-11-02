import { horseMap, horses, type HorseId } from '@/data/horses'
import { board } from '@/data/board'
import { getSpace, type SpaceId } from '@/data/spaces'
import { ownableBuyPrice, rentQuote } from './engine'
import type { GameState, OwnableId, PlayerId } from './gameState'

/** How a bot weighs risk against opportunity. Fixed by seat, so bots at one table play
 * differently while a seed still replays the same game. */
export interface Temperament {
  /** Cash kept on hand no matter what. */
  baseReserve: number
  /** Share of the worst rent on the next roll also kept on hand. */
  caution: number
  /** Multiple of its own valuation it will pay at auction. */
  bidFactor: number
  /** How much better than even a trade must be before it accepts. */
  tradeMargin: number
  /** Rounds to wait between its own trade offers. */
  tradeCooldown: number
}

const BALANCED: Temperament = {
  baseReserve: 1000,
  caution: 0.5,
  bidFactor: 1,
  tradeMargin: 1.1,
  tradeCooldown: 3,
}
const AGGRESSIVE: Temperament = {
  baseReserve: 600,
  caution: 0.25,
  bidFactor: 1.25,
  tradeMargin: 1.05,
  tradeCooldown: 2,
}
const CAUTIOUS: Temperament = {
  baseReserve: 1500,
  caution: 0.8,
  bidFactor: 0.85,
  tradeMargin: 1.2,
  tradeCooldown: 5,
}
const TEMPERAMENTS = [BALANCED, AGGRESSIVE, CAUTIOUS]

export function temperamentOf(state: GameState, playerId: PlayerId): Temperament {
  const seat = Object.keys(state.players).indexOf(playerId)
  return TEMPERAMENTS[Math.max(seat, 0) % TEMPERAMENTS.length]
}

// What finishing or blocking a set adds to a space, as a share of its price.
const COMPLETES_STABLE_BONUS = 1
const BLOCKS_RIVAL_BONUS = 0.5
const BUILDS_STABLE_BONUS = 0.25
const PER_COACH_BONUS = 0.25
const PAIRS_UTILITY_BONUS = 0.5

/** The other horses in a space's stable; empty for anything that isn't a horse. */
function stablemates(spaceId: OwnableId): HorseId[] {
  const horse = horseMap.get(spaceId as HorseId)
  if (!horse) return []
  return horses.filter((h) => h.stableId === horse.stableId && h.id !== horse.id).map((h) => h.id)
}

/** True when `playerId` holds every other horse in this horse's stable. */
export function completesStable(state: GameState, playerId: PlayerId, spaceId: OwnableId): boolean {
  const mates = stablemates(spaceId)
  return mates.length > 0 && mates.every((id) => state.ownership[id]?.ownerId === playerId)
}

/** True when one rival holds every other horse in this horse's stable. */
export function blocksRival(state: GameState, playerId: PlayerId, spaceId: OwnableId): boolean {
  const owners = new Set(stablemates(spaceId).map((id) => state.ownership[id]?.ownerId))
  const [owner] = owners
  return owners.size === 1 && owner !== undefined && owner !== null && owner !== playerId
}

/** What a space is worth to this player specifically, in cash: its price, plus what it does
 * for the player's sets. Finishing a stable is worth far more than the horse alone, since
 * only a full stable can be prepared. */
export function spaceValue(state: GameState, playerId: PlayerId, spaceId: OwnableId): number {
  const price = ownableBuyPrice(spaceId)
  const space = getSpace(spaceId as SpaceId)
  let bonus = 0

  if (space.type === 'horse') {
    if (completesStable(state, playerId, spaceId)) bonus = COMPLETES_STABLE_BONUS
    else if (blocksRival(state, playerId, spaceId)) bonus = BLOCKS_RIVAL_BONUS
    else if (stablemates(spaceId).some((id) => state.ownership[id]?.ownerId === playerId)) {
      bonus = BUILDS_STABLE_BONUS
    }
  } else if (space.type === 'coach') {
    const held = Object.keys(state.ownership).filter(
      (id) =>
        id !== spaceId &&
        state.ownership[id as OwnableId].ownerId === playerId &&
        getSpace(id as SpaceId).type === 'coach',
    ).length
    bonus = held * PER_COACH_BONUS
  } else if (space.type === 'utility') {
    if (state.ownership[space.pairedWith]?.ownerId === playerId) bonus = PAIRS_UTILITY_BONUS
  }

  return Math.round(price * (1 + bonus))
}

/** What the next roll could cost this player. */
export interface Danger {
  /** Probability-weighted cost across all eleven dice totals. */
  expected: number
  /** The most any single total could cost. */
  worst: number
}

/** Looks one roll ahead: every space two dice can reach from here, by its chance of being hit
 * and what landing there would charge right now. */
export function dangerAhead(state: GameState, playerId: PlayerId): Danger {
  const { position } = state.players[playerId]
  let expected = 0
  let worst = 0

  for (let total = 2; total <= 12; total++) {
    const chance = (6 - Math.abs(7 - total)) / 36
    const cost = landingCost(state, playerId, board[(position + total) % board.length], total)
    expected += chance * cost
    worst = Math.max(worst, cost)
  }
  return { expected, worst }
}

function landingCost(
  state: GameState,
  playerId: PlayerId,
  spaceId: SpaceId,
  diceTotal: number,
): number {
  const space = getSpace(spaceId)
  if (space.type === 'veterinary') return space.price
  if (space.type !== 'horse' && space.type !== 'coach' && space.type !== 'utility') return 0

  const ownership = state.ownership[spaceId as OwnableId]
  if (!ownership?.ownerId || ownership.ownerId === playerId || ownership.mortgaged) return 0
  const quote = rentQuote(state, spaceId as OwnableId)
  return quote.type === 'flat' ? quote.amount : diceTotal * quote.multiplier
}

/** Cash this player wants to still hold after spending: their usual cushion plus a share of
 * what the board could charge them next. */
export function cashReserve(state: GameState, playerId: PlayerId): number {
  const { baseReserve, caution } = temperamentOf(state, playerId)
  return baseReserve + Math.round(caution * dangerAhead(state, playerId).worst)
}
