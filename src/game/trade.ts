import type { FortuneCardId } from '@/data/fortune'
import { horseMap, type HorseId } from '@/data/horses'
import type {
  GameState,
  OwnableId,
  PlayerId,
  TradeOffer,
  TradeResult,
  TradeSide,
} from './gameState'

/**
 * Trading between players. On their own turn, before rolling or before ending it, or to raise
 * cash for a debt, a player
 * offers another player spaces, money and held cards in exchange for theirs. The game waits
 * in a `trade` phase for the recipient to accept or decline, then picks the turn back up
 * where it was, the same way auctions and debts resume.
 *
 * Rules, Monopoly-style:
 * - A horse can't change hands while any horse in its stable has race preparations; sell
 *   them first (the same rule that stops trading a colour group with houses on it).
 * - Mortgaged spaces can be traded and stay mortgaged.
 * - Each side only gives what it actually has, and the offer can't be empty.
 */

export const EMPTY_TRADE_SIDE: TradeSide = { spaceIds: [], money: 0, cards: [] }

function sideIsEmpty(side: TradeSide): boolean {
  return side.spaceIds.length === 0 && side.money === 0 && side.cards.length === 0
}

/** True when `spaceId` is a horse whose stable has race preparations on any horse, which
 * keeps it from being traded. */
export function lockedByRacePreparations(state: GameState, spaceId: OwnableId): boolean {
  const horse = horseMap.get(spaceId as HorseId)
  if (!horse) return false
  return Array.from(horseMap.values()).some(
    (other) =>
      other.stableId === horse.stableId && state.ownership[other.id as HorseId].raceLevel > 0,
  )
}

function countOf<T>(items: readonly T[], item: T): number {
  return items.filter((other) => other === item).length
}

/** Why `ownerId` can't hand over `side`, or null if they can. */
function sideProblem(state: GameState, ownerId: PlayerId, side: TradeSide): string | null {
  const owner = state.players[ownerId]

  if (!Number.isInteger(side.money) || side.money < 0) {
    return 'Money in a trade must be a whole, non-negative amount'
  }
  if (side.money > owner.money) {
    return `${owner.name} doesn't have that much money`
  }

  if (new Set(side.spaceIds).size !== side.spaceIds.length) {
    return 'The same space is offered twice'
  }
  for (const spaceId of side.spaceIds) {
    const ownership = state.ownership[spaceId]
    if (!ownership || ownership.ownerId !== ownerId) {
      return `${owner.name} doesn't own ${spaceId}`
    }
    if (lockedByRacePreparations(state, spaceId)) {
      return `Sell the race preparations in ${spaceId}'s stable before trading it`
    }
  }

  for (const cardId of new Set<FortuneCardId>(side.cards)) {
    if (countOf(side.cards, cardId) > countOf(owner.heldCards, cardId)) {
      return `${owner.name} isn't holding that card`
    }
  }

  return null
}

/**
 * Why `offer` can't be made or accepted right now, or null if it can. Doesn't check the phase,
 * so the UI can use it to explain a locked "Propose" button while the offer is being built.
 */
export function tradeProblem(state: GameState, offer: TradeOffer): string | null {
  const { fromId, toId } = offer
  if (fromId === toId) return "You can't trade with yourself"
  if (!state.turnOrder.includes(fromId) || !state.turnOrder.includes(toId)) {
    return 'Both players must still be in the game'
  }
  if (sideIsEmpty(offer.give) && sideIsEmpty(offer.receive)) {
    return 'The trade is empty'
  }
  return sideProblem(state, fromId, offer.give) ?? sideProblem(state, toId, offer.receive)
}

/** The current player offers a trade. Allowed on their own turn, before rolling or before
 * ending it; the game then waits for `offer.toId` to accept or decline. */
export function proposeTrade(state: GameState, offer: TradeOffer): GameState {
  const { phase } = state
  if (phase.type === 'debt') {
    if (phase.debtorId !== offer.fromId) {
      throw new Error('Only the player in debt can propose a trade now')
    }
  } else if (phase.type === 'awaitingRoll' || phase.type === 'awaitingEndTurn') {
    if (phase.playerId !== offer.fromId) {
      throw new Error('Only the player whose turn it is can propose a trade')
    }
  } else {
    throw new Error('Trades can only be proposed before rolling or before ending the turn')
  }
  const problem = tradeProblem(state, offer)
  if (problem) throw new Error(problem)

  const proposer = state.players[offer.fromId]
  const memory = proposer.offers[offer.toId] ?? { round: state.round, declined: [] }
  const offers = { ...proposer.offers, [offer.toId]: { ...memory, round: state.round } }
  return {
    ...state,
    players: { ...state.players, [offer.fromId]: { ...proposer, offers } },
    phase: { type: 'trade', offer, resume: phase },
  }
}

/** The recipient answers with different terms: the offer goes back the other way and the game
 * waits on the original proposer. The turn still resumes where it was. */
export function counterTrade(state: GameState, counter: TradeOffer): GameState {
  const { phase } = state
  if (phase.type !== 'trade') throw new Error('No trade is waiting for an answer')
  if (counter.fromId !== phase.offer.toId || counter.toId !== phase.offer.fromId) {
    throw new Error('Only the recipient can counter, and only to the proposer')
  }
  const problem = tradeProblem(state, counter)
  if (problem) throw new Error(problem)

  return { ...state, phase: { ...phase, offer: counter } }
}

/** Identifies an offer by its terms, whatever order they were listed in. */
export function offerSignature({ fromId, toId, give, receive }: TradeOffer): string {
  return JSON.stringify([fromId, toId, sideTerms(give), sideTerms(receive)])
}

function sideTerms({ spaceIds, money, cards }: TradeSide) {
  return [spaceIds.toSorted(), money, cards.toSorted()]
}

/** Moves one side's spaces, money and cards from `fromId` to `toId`. */
function transfer(state: GameState, fromId: PlayerId, toId: PlayerId, side: TradeSide): GameState {
  const from = state.players[fromId]
  const to = state.players[toId]

  const heldCards = [...from.heldCards]
  for (const cardId of side.cards) heldCards.splice(heldCards.indexOf(cardId), 1)

  const ownership = { ...state.ownership }
  for (const spaceId of side.spaceIds) {
    ownership[spaceId] = { ...ownership[spaceId], ownerId: toId }
  }

  return {
    ...state,
    ownership,
    players: {
      ...state.players,
      [fromId]: { ...from, money: from.money - side.money, heldCards },
      [toId]: { ...to, money: to.money + side.money, heldCards: [...to.heldCards, ...side.cards] },
    },
  }
}

/** What to tell the proposer. Bots don't need telling. */
function tradeResult(state: GameState, offer: TradeOffer, accepted: boolean): TradeResult | null {
  const proposer = state.players[offer.fromId]
  return proposer.isBot ? null : { offer, accepted, cashBefore: proposer.money }
}

/** The proposer has seen how their offer went. */
export function acknowledgeTrade(state: GameState): GameState {
  return { ...state, lastTradeResult: null }
}

/** The recipient accepts: both sides change hands at once and the turn resumes. */
export function acceptTrade(state: GameState): GameState {
  if (state.phase.type !== 'trade') throw new Error('No trade is waiting for an answer')
  const { offer, resume } = state.phase
  const problem = tradeProblem(state, offer)
  if (problem) throw new Error(problem)

  const given = transfer(state, offer.fromId, offer.toId, offer.give)
  const traded = transfer(given, offer.toId, offer.fromId, offer.receive)
  return { ...traded, phase: resume, lastTradeResult: tradeResult(state, offer, true) }
}

/** The recipient declines, or the proposer withdraws: nothing changes hands and the turn
 * resumes. */
export function declineTrade(state: GameState): GameState {
  if (state.phase.type !== 'trade') throw new Error('No trade is waiting for an answer')
  const { offer, resume } = state.phase
  const proposer = state.players[offer.fromId]
  const memory = proposer.offers[offer.toId] ?? { round: state.round, declined: [] }
  const declined = [...memory.declined, offerSignature(offer)]
  const offers = { ...proposer.offers, [offer.toId]: { ...memory, declined } }
  return {
    ...state,
    players: { ...state.players, [offer.fromId]: { ...proposer, offers } },
    phase: resume,
    lastTradeResult: tradeResult(state, offer, false),
  }
}
