import { horseMap, type HorseId } from '@/data/horses'
import {
  blocksRival,
  cashReserve,
  completesStable,
  dangerAhead,
  spaceValue,
  temperamentOf,
} from './botValue'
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
  unmortgageCost,
  unmortgageSpace,
} from './engine'
import {
  ownedBy,
  type GameState,
  type OwnableId,
  type PlayerId,
  type RaceLevel,
  type TradeOffer,
  type TradeSide,
} from './gameState'
import {
  horseRent,
  ownsStable,
  prepareForRace,
  prepareForSeasonalRace,
  seasonalRacePreparationPrice,
  sellRacePreparation,
} from './race'
import { acceptTrade, declineTrade } from './trade'

/** Share of its usual cushion a bot will keep when a space is too good to pass up. */
const COMPLETING_RESERVE_SHARE = 0.25
const BLOCKING_RESERVE_SHARE = 0.5

/** The cash a bot insists on keeping after paying for this particular space: less for one that
 * finishes its stable or stops a rival finishing theirs. */
function reserveFor(state: GameState, playerId: PlayerId, spaceId: OwnableId): number {
  const { baseReserve } = temperamentOf(state, playerId)
  if (completesStable(state, playerId, spaceId)) return baseReserve * COMPLETING_RESERVE_SHARE
  if (blocksRival(state, playerId, spaceId)) return baseReserve * BLOCKING_RESERVE_SHARE
  return cashReserve(state, playerId)
}

/** Buys an unowned space when it can still hold the reserve that space calls for. */
export function decidePurchase(state: GameState, playerId: PlayerId, spaceId: OwnableId): boolean {
  const player = state.players[playerId]
  return player.money - ownableBuyPrice(spaceId) >= reserveFor(state, playerId, spaceId)
}

export type BidDecision = { action: 'bid'; amount: number } | { action: 'pass' }

const BID_INCREMENT_RATE = 0.1

/**
 * Never bids above what the space is worth to this bot and never raises against its own
 * standing bid, so an all-bot auction is guaranteed to terminate instead of bidding forever.
 */
export function decideBid(
  state: GameState,
  playerId: PlayerId,
  spaceId: OwnableId,
  highBid: number,
  highBidderId: PlayerId | null,
): BidDecision {
  if (highBidderId === playerId) return { action: 'pass' }

  const { bidFactor } = temperamentOf(state, playerId)
  const cap = Math.round(spaceValue(state, playerId, spaceId) * bidFactor)
  const increment = Math.max(50, Math.round(ownableBuyPrice(spaceId) * BID_INCREMENT_RATE))
  const nextBid = highBid + increment
  const player = state.players[playerId]

  if (nextBid > cap || player.money - nextBid < reserveFor(state, playerId, spaceId)) {
    return { action: 'pass' }
  }
  return { action: 'bid', amount: nextBid }
}

/**
 * What to give up next to cover a debt, cheapest loss first: mortgage spaces outside a full
 * stable (the mortgage comes back for 10% interest), then sell preparations, smallest first
 * (they refund half), then mortgage what's left. Returns null once nothing is left to sell,
 * which is the bot's bankruptcy trigger.
 */
export function decideAssetToLiquidate(
  state: GameState,
  playerId: PlayerId,
):
  | { type: 'sellRacePreparation'; horseId: HorseId }
  | { type: 'mortgage'; spaceId: OwnableId }
  | null {
  const owned = ownedBy(state, playerId)
  const mortgageable = owned
    .filter((id) => !state.ownership[id].mortgaged && state.ownership[id].raceLevel === 0)
    .toSorted((a, b) => spaceValue(state, playerId, a) - spaceValue(state, playerId, b))

  const spare = mortgageable.find((id) => !inFullStable(state, playerId, id))
  if (spare) return { type: 'mortgage', spaceId: spare }

  const prepared = owned
    .filter((id) => horseMap.has(id as HorseId) && state.ownership[id].raceLevel > 0)
    .map((id) => id as HorseId)
    .toSorted(
      (a, b) => horseMap.get(a)!.racePreparationPrice - horseMap.get(b)!.racePreparationPrice,
    )
  if (prepared.length > 0) return { type: 'sellRacePreparation', horseId: prepared[0] }

  return mortgageable.length > 0 ? { type: 'mortgage', spaceId: mortgageable[0] } : null
}

function inFullStable(state: GameState, playerId: PlayerId, spaceId: OwnableId): boolean {
  const horse = horseMap.get(spaceId as HorseId)
  return horse !== undefined && ownsStable(state, playerId, horse.stableId)
}

// Above this share of its cash at risk on the next roll, a disqualified bot stays put.
const STAY_DISQUALIFIED_RISK = 0.1

/** Whether to spend the held card now. Disqualified players pay no rent, so once the next roll
 * is a real threat to its cash, a bot would rather sit tight. */
function shouldPlayHeldCard(state: GameState, playerId: PlayerId): boolean {
  const player = state.players[playerId]
  if (!player.disqualified || !player.heldCards.includes('cancel-disqualification')) return false
  return dangerAhead(state, playerId).expected <= player.money * STAY_DISQUALIFIED_RISK
}

export type RaceDecision =
  | { type: 'prepare'; horseId: HorseId }
  | { type: 'prepareSeasonal'; horseId: HorseId }
  | null

/** Rent a horse gains from its next level of preparation. */
function rentGain(horseId: HorseId, level: RaceLevel): number {
  return horseRent(horseId, (level + 1) as RaceLevel) - horseRent(horseId, level)
}

/**
 * Spends cash above its reserve on whichever preparation adds the most rent for the money,
 * across every full stable it owns.
 */
export function decideRacePreparation(state: GameState, playerId: PlayerId): RaceDecision {
  const spare = state.players[playerId].money - cashReserve(state, playerId)
  let best: RaceDecision = null
  let bestReturn = 0

  for (const spaceId of ownedBy(state, playerId)) {
    const horseId = spaceId as HorseId
    const horse = horseMap.get(horseId)
    if (!horse || !ownsStable(state, playerId, horse.stableId)) continue
    const ownership = state.ownership[spaceId]
    if (ownership.mortgaged || ownership.raceLevel >= 5) continue

    const seasonal = ownership.raceLevel === 4
    const cost = seasonal ? seasonalRacePreparationPrice(horseId) : horse.racePreparationPrice
    if (cost > spare) continue

    const value = rentGain(horseId, ownership.raceLevel) / cost
    if (value > bestReturn) {
      bestReturn = value
      best = { type: seasonal ? 'prepareSeasonal' : 'prepare', horseId }
    }
  }
  return best
}

/**
 * Buys back a mortgaged space once it can spare the cash: a mortgaged space earns nothing and
 * blocks preparing its stable. Spaces in a full stable come first, then the most valuable.
 */
export function decideMortgageLift(state: GameState, playerId: PlayerId): OwnableId | null {
  const spare = state.players[playerId].money - cashReserve(state, playerId)
  const affordable = ownedBy(state, playerId)
    .filter((id) => state.ownership[id].mortgaged && unmortgageCost(id) <= spare)
    .toSorted(
      (a, b) =>
        Number(inFullStable(state, playerId, b)) - Number(inFullStable(state, playerId, a)) ||
        spaceValue(state, playerId, b) - spaceValue(state, playerId, a),
    )
  return affordable[0] ?? null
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
  const { baseReserve } = temperamentOf(state, botId)
  if (bot.money - offer.receive.money + offer.give.money < baseReserve) return false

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
  | { type: 'lift'; playerId: PlayerId; spaceId: OwnableId }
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

    case 'awaitingRoll':
      return shouldPlayHeldCard(state, phase.playerId)
        ? { type: 'playCard', playerId: phase.playerId }
        : { type: 'roll' }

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
      const lift = decideMortgageLift(state, playerId)
      if (lift) return { type: 'lift', playerId, spaceId: lift }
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
    case 'lift':
      return unmortgageSpace(state, command.playerId, command.spaceId)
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
