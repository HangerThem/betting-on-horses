import { board } from '@/data/board'
import type { FinanceCardId } from '@/data/finance'
import type { FortuneCardId } from '@/data/fortune'
import { getSpace, type SpaceId } from '@/data/spaces'
import { cardToShow, doublesThisTurn, drawDice, MAX_CONSECUTIVE_DOUBLES } from './engine'
import type { GamePhase, GameState, OwnableId, PlayerId, TradeOffer } from './gameState'

/** One line of the table log. Facts only: the UI words them for the current language. */
export type LogEvent =
  | { type: 'passedStart'; playerId: PlayerId; amount: number }
  | {
      type: 'rolled'
      playerId: PlayerId
      dice: number[]
      spaceId: SpaceId
      own: boolean
      /** Which doubles of the turn this roll was, if it was. */
      doubles?: number
    }
  | { type: 'sentOff'; playerId: PlayerId; dice: number[] }
  | { type: 'servedTurn'; playerId: PlayerId; dice: number[] }
  | { type: 'card'; playerId: PlayerId; deck: 'finance'; cardId: FinanceCardId; amount: number }
  | { type: 'card'; playerId: PlayerId; deck: 'fortune'; cardId: FortuneCardId; amount: number }
  | { type: 'moved'; playerId: PlayerId; spaceId: SpaceId }
  | { type: 'disqualified'; playerId: PlayerId }
  | { type: 'doped'; playerId: PlayerId }
  | { type: 'cardPlayed'; playerId: PlayerId }
  | { type: 'paidRent'; playerId: PlayerId; toId: PlayerId; spaceId: SpaceId; amount: number }
  | { type: 'paidFee'; playerId: PlayerId; spaceId: SpaceId; amount: number }
  | { type: 'owes'; playerId: PlayerId; toId: PlayerId | 'bank'; amount: number }
  | { type: 'debtPaid'; playerId: PlayerId; toId: PlayerId | 'bank'; amount: number }
  | { type: 'bought'; playerId: PlayerId; spaceId: OwnableId; amount: number }
  | { type: 'declined'; playerId: PlayerId; spaceId: OwnableId }
  | { type: 'bid'; playerId: PlayerId; spaceId: OwnableId; amount: number }
  | { type: 'auctionWon'; playerId: PlayerId; spaceId: OwnableId; amount: number }
  | { type: 'auctionUnsold'; playerId: PlayerId; spaceId: OwnableId }
  | { type: 'mortgaged'; playerId: PlayerId; spaceId: OwnableId; amount: number }
  | { type: 'lifted'; playerId: PlayerId; spaceId: OwnableId; amount: number }
  | { type: 'prepared'; playerId: PlayerId; spaceId: OwnableId; level: number; amount: number }
  | { type: 'preparationSold'; playerId: PlayerId; spaceId: OwnableId; amount: number }
  | { type: 'tradeOffered'; playerId: PlayerId; offer: TradeOffer }
  | { type: 'tradeAccepted'; playerId: PlayerId; offer: TradeOffer }
  | { type: 'tradeDeclined'; playerId: PlayerId; offer: TradeOffer }
  | { type: 'tradeCountered'; playerId: PlayerId; offer: TradeOffer }
  | { type: 'skippedTurn'; playerId: PlayerId; left: number }
  | { type: 'raiseUndone'; playerId: PlayerId; spaceId: OwnableId; amount: number }
  | { type: 'bankrupt'; playerId: PlayerId; toId: PlayerId | 'bank' }
  | { type: 'won'; playerId: PlayerId }

type MovingPhase = Extract<GamePhase, { type: 'moving' }>

function moneyChange(prev: GameState, next: GameState, playerId: PlayerId): number {
  return next.players[playerId].money - prev.players[playerId].money
}

function assetEvents(prev: GameState, next: GameState): LogEvent[] {
  const events: LogEvent[] = []
  for (const spaceId of Object.keys(next.ownership) as OwnableId[]) {
    const before = prev.ownership[spaceId]
    const after = next.ownership[spaceId]
    const playerId = after.ownerId
    if (!playerId || before.ownerId !== playerId) continue
    const amount = Math.abs(moneyChange(prev, next, playerId))
    if (!before.mortgaged && after.mortgaged) {
      events.push({ type: 'mortgaged', playerId, spaceId, amount })
    }
    if (before.mortgaged && !after.mortgaged) {
      events.push({ type: 'lifted', playerId, spaceId, amount })
    }
    if (after.raceLevel > before.raceLevel) {
      events.push({ type: 'prepared', playerId, spaceId, level: after.raceLevel, amount })
    }
    if (after.raceLevel < before.raceLevel) {
      events.push({ type: 'preparationSold', playerId, spaceId, amount })
    }
  }
  return events
}

/** A roll that went nowhere: it kept the player disqualified, or got them disqualified. A roll
 * that moves them is logged when the token lands. */
function rollEvents(prev: GameState, next: GameState, playerId: PlayerId): LogEvent[] {
  const before = prev.players[playerId]
  const after = next.players[playerId]
  const dice = drawDice(prev.rng)[0]
  const doublesCount = prev.phase.type === 'awaitingRoll' ? prev.phase.doublesCount : 0

  if (before.disqualified && after.disqualified) return [{ type: 'servedTurn', playerId, dice }]
  if (before.disqualified && after.position === before.position) {
    return [{ type: 'servedTurn', playerId, dice }]
  }
  if (dice[0] === dice[1] && doublesCount + 1 >= MAX_CONSECUTIVE_DOUBLES) {
    return [{ type: 'sentOff', playerId, dice }]
  }

  return []
}

/** The token arriving: any Start bonus still due, how it got there, then what the space cost. */
function landingEvents(prev: GameState, next: GameState, phase: MovingPhase): LogEvent[] {
  const { playerId, startBonus, byCard } = phase
  const events: LogEvent[] = []
  if (startBonus > 0) events.push({ type: 'passedStart', playerId, amount: startBonus })

  // Where the token arrived, which Doping then sends them on from.
  const spaceId = board[prev.players[playerId].position]
  if (byCard) {
    events.push({ type: 'moved', playerId, spaceId })
  } else {
    const own = next.ownership[spaceId as OwnableId]?.ownerId === playerId
    const doubles = doublesThisTurn(prev)
    const rolled = {
      type: 'rolled' as const,
      playerId,
      dice: [...(prev.lastRoll ?? [])],
      spaceId,
      own,
    }
    events.push(doubles > 0 ? { ...rolled, doubles } : rolled)
  }
  if (spaceId === 'doping') events.push({ type: 'doped', playerId })
  return [...events, ...chargeEvents(next, playerId)]
}

/** A card being played out: what it did, then whatever its move led to. */
function cardEvents(prev: GameState, next: GameState, playerId: PlayerId): LogEvent[] {
  const events: LogEvent[] = []
  const drawn = cardToShow(prev)
  // A Start bonus from the card's move is logged when the token crosses Start.
  const later = next.phase.type === 'moving' ? next.phase.startBonus : 0
  if (drawn?.type === 'finance') {
    const { cardId, amount } = drawn
    events.push({ type: 'card', playerId, deck: 'finance', cardId, amount: amount - later })
  } else if (drawn?.type === 'fortune') {
    const { cardId, amount } = drawn
    events.push({ type: 'card', playerId, deck: 'fortune', cardId, amount: amount - later })
  }

  if (next.players[playerId].disqualified && !prev.players[playerId].disqualified) {
    events.push({ type: 'disqualified', playerId })
  }
  if (next.phase.type === 'debt') events.push(...chargeEvents(next, playerId))
  return events
}

/** What landing cost: a fee, or a debt where it couldn't be paid. Rent is logged when it's paid. */
function chargeEvents(next: GameState, playerId: PlayerId): LogEvent[] {
  const events: LogEvent[] = []
  const spaceId = board[next.players[playerId].position]
  if (next.phase.type === 'debt') {
    const { debtorId, creditorId, amount } = next.phase
    events.push({ type: 'owes', playerId: debtorId, toId: creditorId, amount })
    return events
  }
  return events
}

function tradeWasAccepted(prev: GameState, next: GameState, offer: TradeOffer): boolean {
  return (
    moneyChange(prev, next, offer.toId) !== 0 ||
    moneyChange(prev, next, offer.fromId) !== 0 ||
    next.players[offer.toId].heldCards.length !== prev.players[offer.toId].heldCards.length ||
    (Object.keys(next.ownership) as OwnableId[]).some(
      (id) => next.ownership[id].ownerId !== prev.ownership[id].ownerId,
    )
  )
}

/** What happened between two game states, for the table log. The engine stays free of logging;
 * this reads the same facts off the states every player can see. */
export function describeTransition(prev: GameState, next: GameState): LogEvent[] {
  const { phase } = prev
  const events: LogEvent[] = []

  switch (phase.type) {
    case 'awaitingRoll': {
      const before = prev.players[phase.playerId]
      if (next.rng !== prev.rng) {
        events.push(...rollEvents(prev, next, phase.playerId))
      } else if (next.players[phase.playerId].heldCards.length < before.heldCards.length) {
        if (next.phase.type !== 'trade')
          events.push({ type: 'cardPlayed', playerId: phase.playerId })
      }
      break
    }
    case 'rentDue':
      if (next.phase !== phase) {
        const { payerId, ownerId, spaceId, amount } = phase.payment
        events.push({ type: 'paidRent', playerId: payerId, toId: ownerId, spaceId, amount })
      }
      break
    case 'feeDue':
      if (next.phase !== phase) {
        const { playerId, spaceId, amount } = phase
        events.push({ type: 'paidFee', playerId, spaceId, amount })
      }
      break
    case 'moving':
      if (next.phase.type === 'moving') {
        if (next.phase.startBonus < phase.startBonus) {
          const amount = phase.startBonus
          events.push({ type: 'passedStart', playerId: phase.playerId, amount })
        }
      } else {
        events.push(...landingEvents(prev, next, phase))
      }
      break
    case 'cardDrawn':
      if (next.phase !== phase) {
        events.push(...cardEvents(prev, next, phase.playerId))
      }
      break
    case 'awaitingPurchase': {
      const { playerId, spaceId } = phase
      if (next.ownership[spaceId].ownerId === playerId) {
        const amount = -moneyChange(prev, next, playerId)
        events.push({ type: 'bought', playerId, spaceId, amount })
      } else if (next.phase.type !== 'awaitingPurchase') {
        events.push({ type: 'declined', playerId, spaceId })
      }
      break
    }
    case 'auction': {
      const { spaceId, currentBidderId } = phase
      const owner = next.ownership[spaceId].ownerId
      if (next.phase.type === 'auction') {
        if (next.phase.highBid > phase.highBid) {
          const amount = next.phase.highBid
          events.push({ type: 'bid', playerId: currentBidderId, spaceId, amount })
        }
      } else if (owner) {
        events.push({ type: 'auctionWon', playerId: owner, spaceId, amount: phase.highBid })
      } else {
        events.push({ type: 'auctionUnsold', playerId: currentBidderId, spaceId })
      }
      break
    }
    case 'debt': {
      const { debtorId, creditorId, amount } = phase
      if (next.turnOrder.length < prev.turnOrder.length) {
        events.push({ type: 'bankrupt', playerId: debtorId, toId: creditorId })
      } else if (next.phase.type === 'debt') {
        // Taking back a step isn't a new move: say so rather than read it as buying back.
        const before = phase.raised ?? []
        const after = next.phase.raised ?? []
        const taken = before.find((step) => !after.includes(step))
        if (taken) {
          const spaceId = taken.kind === 'sell' ? taken.horseId : taken.spaceId
          events.push({ type: 'raiseUndone', playerId: debtorId, spaceId, amount: taken.amount })
          return events
        }
      } else if (next.phase.type !== 'trade') {
        events.push({ type: 'debtPaid', playerId: debtorId, toId: creditorId, amount })
      }
      break
    }
    case 'trade':
      if (next.phase.type === 'trade' && next.phase.offer !== phase.offer) {
        events.push({
          type: 'tradeCountered',
          playerId: next.phase.offer.fromId,
          offer: next.phase.offer,
        })
      } else if (next.phase.type !== 'trade') {
        const { offer } = phase
        const type = tradeWasAccepted(prev, next, offer) ? 'tradeAccepted' : 'tradeDeclined'
        events.push({ type, playerId: offer.toId, offer })
      }
      break
    default:
      break
  }

  if (next.phase.type === 'trade' && phase.type !== 'trade') {
    const { offer } = next.phase
    events.push({ type: 'tradeOffered', playerId: offer.fromId, offer })
  }
  if (phase.type !== 'trade') events.push(...assetEvents(prev, next))
  for (const player of Object.values(next.players)) {
    if (player.skipTurns < prev.players[player.id].skipTurns) {
      events.push({ type: 'skippedTurn', playerId: player.id, left: player.skipTurns })
    }
  }
  if (next.phase.type === 'gameOver' && phase.type !== 'gameOver') {
    events.push({ type: 'won', playerId: next.phase.winnerId })
  }
  return events
}
