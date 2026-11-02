import { board } from '@/data/board'
import type { FinanceCardId } from '@/data/finance'
import type { FortuneCardId } from '@/data/fortune'
import type { SpaceId } from '@/data/spaces'
import type { GameState, OwnableId, PlayerId } from './gameState'

/** One line of the table log. Facts only: the UI words them for the current language. */
export type LogEvent =
  | { type: 'landed'; playerId: PlayerId; spaceId: SpaceId }
  | { type: 'card'; playerId: PlayerId; deck: 'finance'; cardId: FinanceCardId }
  | { type: 'card'; playerId: PlayerId; deck: 'fortune'; cardId: FortuneCardId }
  | { type: 'charged'; playerId: PlayerId; amount: number }
  | { type: 'owes'; playerId: PlayerId; amount: number }
  | { type: 'bought'; playerId: PlayerId; spaceId: OwnableId; amount: number }
  | { type: 'declined'; playerId: PlayerId; spaceId: OwnableId }
  | { type: 'auctionWon'; playerId: PlayerId; spaceId: OwnableId; amount: number }
  | { type: 'mortgaged'; playerId: PlayerId; spaceId: OwnableId }
  | { type: 'lifted'; playerId: PlayerId; spaceId: OwnableId }
  | { type: 'prepared'; playerId: PlayerId; spaceId: OwnableId }
  | { type: 'preparationSold'; playerId: PlayerId; spaceId: OwnableId }
  | { type: 'debtPaid'; playerId: PlayerId; amount: number }
  | { type: 'tradeOffered'; playerId: PlayerId; toId: PlayerId }
  | { type: 'tradeAccepted'; playerId: PlayerId; fromId: PlayerId }
  | { type: 'tradeDeclined'; playerId: PlayerId; fromId: PlayerId }
  | { type: 'bankrupt'; playerId: PlayerId }
  | { type: 'won'; playerId: PlayerId }

function assetEvents(prev: GameState, next: GameState): LogEvent[] {
  const events: LogEvent[] = []
  for (const spaceId of Object.keys(next.ownership) as OwnableId[]) {
    const before = prev.ownership[spaceId]
    const after = next.ownership[spaceId]
    const playerId = after.ownerId
    if (!playerId || before.ownerId !== playerId) continue
    if (!before.mortgaged && after.mortgaged) events.push({ type: 'mortgaged', playerId, spaceId })
    if (before.mortgaged && !after.mortgaged) events.push({ type: 'lifted', playerId, spaceId })
    if (after.raceLevel > before.raceLevel) events.push({ type: 'prepared', playerId, spaceId })
    if (after.raceLevel < before.raceLevel) {
      events.push({ type: 'preparationSold', playerId, spaceId })
    }
  }
  return events
}

function rollEvents(prev: GameState, next: GameState, playerId: PlayerId): LogEvent[] {
  const before = prev.players[playerId]
  const after = next.players[playerId]
  const events: LogEvent[] = []

  if (after.position !== before.position) {
    events.push({ type: 'landed', playerId, spaceId: board[after.position] })
  }
  const drawn = next.lastDrawnCard
  if (drawn?.type === 'finance') {
    events.push({ type: 'card', playerId, deck: 'finance', cardId: drawn.cardId })
  } else if (drawn?.type === 'fortune') {
    events.push({ type: 'card', playerId, deck: 'fortune', cardId: drawn.cardId })
  }
  const change = after.money - before.money
  if (change !== 0) events.push({ type: 'charged', playerId, amount: change })
  if (next.phase.type === 'debt') {
    events.push({ type: 'owes', playerId: next.phase.debtorId, amount: next.phase.amount })
  }
  return events
}

/** What happened between two game states, for the table log. The engine stays free of logging;
 * this reads the same facts off the states every player can see. */
export function describeTransition(prev: GameState, next: GameState): LogEvent[] {
  const { phase } = prev
  const events: LogEvent[] = []

  switch (phase.type) {
    case 'awaitingRoll':
      if (next.rng !== prev.rng) events.push(...rollEvents(prev, next, phase.playerId))
      break
    case 'awaitingPurchase': {
      const { playerId, spaceId } = phase
      if (next.ownership[spaceId].ownerId === playerId) {
        const amount = prev.players[playerId].money - next.players[playerId].money
        events.push({ type: 'bought', playerId, spaceId, amount })
      } else if (next.phase.type !== 'awaitingPurchase') {
        events.push({ type: 'declined', playerId, spaceId })
      }
      break
    }
    case 'auction': {
      const owner = next.ownership[phase.spaceId].ownerId
      if (owner) {
        events.push({
          type: 'auctionWon',
          playerId: owner,
          spaceId: phase.spaceId,
          amount: phase.highBid,
        })
      }
      break
    }
    case 'debt':
      if (next.turnOrder.length < prev.turnOrder.length) {
        events.push({ type: 'bankrupt', playerId: phase.debtorId })
      } else if (next.phase.type !== 'debt') {
        events.push({ type: 'debtPaid', playerId: phase.debtorId, amount: phase.amount })
      }
      break
    case 'trade':
      if (next.phase.type !== 'trade') {
        const { fromId, toId } = phase.offer
        const changed =
          next.players[toId].money !== prev.players[toId].money ||
          next.players[toId].heldCards.length !== prev.players[toId].heldCards.length ||
          (Object.keys(next.ownership) as OwnableId[]).some(
            (id) => next.ownership[id].ownerId !== prev.ownership[id].ownerId,
          )
        events.push({ type: changed ? 'tradeAccepted' : 'tradeDeclined', playerId: toId, fromId })
      }
      break
    default:
      break
  }

  if (next.phase.type === 'trade' && phase.type !== 'trade') {
    events.push({
      type: 'tradeOffered',
      playerId: next.phase.offer.fromId,
      toId: next.phase.offer.toId,
    })
  }
  events.push(...assetEvents(prev, next))
  if (next.phase.type === 'gameOver' && phase.type !== 'gameOver') {
    events.push({ type: 'won', playerId: next.phase.winnerId })
  }
  return events
}
