import { horseMap, type HorseId } from '@/data/horses'
import {
  buySpace,
  declareBankruptcy,
  declinePurchase,
  endTurn,
  mortgageSpace,
  ownableBuyPrice,
  passAuction,
  payDebt,
  placeBid,
  playHeldCard,
  rollDice,
} from './engine'
import {
  ownedBy,
  type GameState,
  type OwnableId,
  type PlayerId,
  type TradeOffer,
  type TradeSide,
} from './gameState'
import {
  ownsStable,
  prepareForRace,
  prepareForSeasonalRace,
  seasonalRacePreparationPrice,
  sellRacePreparation,
} from './race'
import { acceptTrade, declineTrade } from './trade'

/**
 * Cash buffer the bot always tries to keep on hand, so one bad rent roll right after a big
 * purchase doesn't immediately tip it into debt it could have avoided.
 */
const RESERVE = 1000

/** Buys an unowned space whenever it can afford to and still clear the reserve. */
export function decidePurchase(state: GameState, playerId: PlayerId, spaceId: OwnableId): boolean {
  const player = state.players[playerId]
  const price = ownableBuyPrice(spaceId)
  return player.money - price >= RESERVE
}

export type BidDecision = { action: 'bid'; amount: number } | { action: 'pass' }

const BID_INCREMENT_RATE = 0.1

/**
 * Never bids above the space's face value and never raises against its own standing bid, so
 * an all-bot auction is guaranteed to terminate instead of bidding forever.
 */
export function decideBid(
  state: GameState,
  playerId: PlayerId,
  spaceId: OwnableId,
  highBid: number,
  highBidderId: PlayerId | null,
): BidDecision {
  if (highBidderId === playerId) return { action: 'pass' }

  const cap = ownableBuyPrice(spaceId)
  const increment = Math.max(50, Math.round(cap * BID_INCREMENT_RATE))
  const nextBid = highBid + increment
  const player = state.players[playerId]

  if (nextBid > cap || player.money - nextBid < RESERVE) {
    return { action: 'pass' }
  }
  return { action: 'bid', amount: nextBid }
}

/**
 * What to liquidate next to cover a debt: race preparations first (cheapest to unwind, and
 * mortgaging a horse requires it anyway), then the first unmortgaged space still owned.
 * Returns null once nothing is left to sell, which is the bot's bankruptcy trigger.
 */
export function decideAssetToLiquidate(
  state: GameState,
  playerId: PlayerId,
):
  | { type: 'sellRacePreparation'; horseId: HorseId }
  | { type: 'mortgage'; spaceId: OwnableId }
  | null {
  for (const spaceId of ownedBy(state, playerId)) {
    if (horseMap.has(spaceId as HorseId) && state.ownership[spaceId].raceLevel > 0) {
      return { type: 'sellRacePreparation', horseId: spaceId as HorseId }
    }
  }
  for (const spaceId of ownedBy(state, playerId)) {
    if (!state.ownership[spaceId].mortgaged) {
      return { type: 'mortgage', spaceId }
    }
  }
  return null
}

export type RaceDecision =
  | { type: 'prepare'; horseId: HorseId }
  | { type: 'prepareSeasonal'; horseId: HorseId }
  | null

/**
 * Once in a while, spends spare cash improving a fully owned stable — this exists mainly so
 * simulated games actually exercise the race-preparation system instead of leaving it unused.
 */
export function decideRacePreparation(state: GameState, playerId: PlayerId): RaceDecision {
  const player = state.players[playerId]

  for (const spaceId of ownedBy(state, playerId)) {
    if (!horseMap.has(spaceId as HorseId)) continue
    const horseId = spaceId as HorseId
    const ownership = state.ownership[horseId]
    if (ownership.mortgaged) continue

    const horse = horseMap.get(horseId)!
    if (!ownsStable(state, playerId, horse.stableId)) continue

    if (ownership.raceLevel === 4) {
      if (player.money - seasonalRacePreparationPrice(horseId) >= RESERVE) {
        return { type: 'prepareSeasonal', horseId }
      }
      continue
    }
    if (ownership.raceLevel < 4 && player.money - horse.racePreparationPrice >= RESERVE) {
      return { type: 'prepare', horseId }
    }
  }
  return null
}

// What a bot thinks a held card is worth in a trade.
const CARD_VALUE = 500
// A trade has to be this much in the bot's favour before it accepts.
const TRADE_MARGIN = 1.1

/** Rough worth of one side of a trade: cash, spaces at face value (half while mortgaged,
 * since that's what's left to collect) and held cards. */
function tradeValue(state: GameState, side: TradeSide): number {
  const spaces = side.spaceIds.reduce((sum, spaceId) => {
    const price = ownableBuyPrice(spaceId)
    return sum + (state.ownership[spaceId].mortgaged ? price / 2 : price)
  }, 0)
  return side.money + spaces + side.cards.length * CARD_VALUE
}

/**
 * Accepts a trade offered to the bot when it gets clearly more than it gives, never breaks
 * up a stable it already owns in full, and still keeps its cash reserve afterwards.
 */
export function decideTrade(state: GameState, offer: TradeOffer): boolean {
  const botId = offer.toId
  const bot = state.players[botId]

  const breaksStable = offer.receive.spaceIds.some((spaceId) => {
    const horse = horseMap.get(spaceId as HorseId)
    return horse !== undefined && ownsStable(state, botId, horse.stableId)
  })
  if (breaksStable) return false
  if (bot.money - offer.receive.money + offer.give.money < RESERVE) return false

  return tradeValue(state, offer.give) >= tradeValue(state, offer.receive) * TRADE_MARGIN
}

/** One move a bot can make: the same moves a person makes through the action panel. */
export type BotCommand =
  | { type: 'roll' }
  | { type: 'playCard'; playerId: PlayerId }
  | { type: 'buy'; playerId: PlayerId }
  | { type: 'declinePurchase' }
  | { type: 'bid'; playerId: PlayerId; amount: number }
  | { type: 'pass'; playerId: PlayerId }
  | { type: 'payDebt' }
  | { type: 'sellPreparation'; playerId: PlayerId; horseId: HorseId }
  | { type: 'mortgage'; playerId: PlayerId; spaceId: OwnableId }
  | { type: 'bankrupt' }
  | { type: 'prepare'; playerId: PlayerId; horseId: HorseId }
  | { type: 'prepareSeasonal'; playerId: PlayerId; horseId: HorseId }
  | { type: 'acceptTrade' }
  | { type: 'declineTrade' }
  | { type: 'endTurn' }

/** What the player the game is waiting on would do now, if a bot were playing them. Null when
 * the game isn't waiting on anyone. */
export function decideBotCommand(state: GameState): BotCommand | null {
  const { phase } = state
  switch (phase.type) {
    case 'lobby':
    case 'gameOver':
      return null

    case 'awaitingRoll': {
      const player = state.players[phase.playerId]
      return player.disqualified && player.heldCards.includes('cancel-disqualification')
        ? { type: 'playCard', playerId: phase.playerId }
        : { type: 'roll' }
    }

    case 'awaitingPurchase':
      return decidePurchase(state, phase.playerId, phase.spaceId)
        ? { type: 'buy', playerId: phase.playerId }
        : { type: 'declinePurchase' }

    case 'auction': {
      const playerId = phase.currentBidderId
      const bid = decideBid(state, playerId, phase.spaceId, phase.highBid, phase.highBidderId)
      return bid.action === 'bid'
        ? { type: 'bid', playerId, amount: bid.amount }
        : { type: 'pass', playerId }
    }

    case 'debt': {
      const playerId = phase.debtorId
      if (state.players[playerId].money >= phase.amount) return { type: 'payDebt' }
      const asset = decideAssetToLiquidate(state, playerId)
      if (!asset) return { type: 'bankrupt' }
      return asset.type === 'sellRacePreparation'
        ? { type: 'sellPreparation', playerId, horseId: asset.horseId }
        : { type: 'mortgage', playerId, spaceId: asset.spaceId }
    }

    case 'trade':
      return decideTrade(state, phase.offer) ? { type: 'acceptTrade' } : { type: 'declineTrade' }

    case 'awaitingEndTurn': {
      const playerId = phase.playerId
      const preparation = decideRacePreparation(state, playerId)
      if (!preparation) return { type: 'endTurn' }
      return { type: preparation.type, playerId, horseId: preparation.horseId }
    }
  }
}

/** Plays a bot's move on the real engine. */
export function applyBotCommand(state: GameState, command: BotCommand): GameState {
  switch (command.type) {
    case 'roll':
      return rollDice(state)
    case 'playCard':
      return playHeldCard(state, command.playerId)
    case 'buy':
      return buySpace(state, command.playerId)
    case 'declinePurchase':
      return declinePurchase(state)
    case 'bid':
      return placeBid(state, command.playerId, command.amount)
    case 'pass':
      return passAuction(state, command.playerId)
    case 'payDebt':
      return payDebt(state)
    case 'sellPreparation':
      return sellRacePreparation(state, command.playerId, command.horseId)
    case 'mortgage':
      return mortgageSpace(state, command.playerId, command.spaceId)
    case 'bankrupt':
      return declareBankruptcy(state)
    case 'prepare':
      return prepareForRace(state, command.playerId, command.horseId)
    case 'prepareSeasonal':
      return prepareForSeasonalRace(state, command.playerId, command.horseId)
    case 'acceptTrade':
      return acceptTrade(state)
    case 'declineTrade':
      return declineTrade(state)
    case 'endTurn':
      return endTurn(state)
  }
}
