import { horseMap, horses, type HorseId } from '@/data/horses'
import { cashReserve, spaceValue, temperamentOf } from './botValue'
import type { GameState, OwnableId, PlayerId, TradeOffer, TradeSide } from './gameState'
import { ownsStable } from './race'
import { offerSignature, tradeProblem } from './trade'

// What a bot thinks a held card is worth in a trade.
const CARD_VALUE = 500
// What finishing a rival's stable costs a bot on top of the horse itself, unless it finishes
// one of its own in the same deal.
const ARMING_RIVAL_PREMIUM = 2
// The most a bot pays for a stable, as a multiple of what it's worth to the bot.
const MAX_OVERPAY = 1.75
// How finely a cash offer climbs towards that limit.
const OFFER_STEPS = 8
const OFFER_ROUNDING = 50

/** What one side of a deal is worth to `playerId`: cash, spaces at their value to this player
 * (half while mortgaged, since lifting that costs about as much again) and held cards. */
function sideValue(state: GameState, playerId: PlayerId, side: TradeSide): number {
  const spaces = side.spaceIds.reduce((sum, spaceId) => {
    const value = spaceValue(state, playerId, spaceId)
    return sum + (state.ownership[spaceId].mortgaged ? value / 2 : value)
  }, 0)
  return side.money + spaces + side.cards.length * CARD_VALUE
}

/** The spaces in `side` that would finish a stable for `playerId`, given the rest of the deal. */
function finishesStableFor(state: GameState, playerId: PlayerId, side: TradeSide): boolean {
  const arriving = new Set(side.spaceIds)
  return side.spaceIds.some((spaceId) => {
    const horse = horseMap.get(spaceId as HorseId)
    if (!horse) return false
    return horses
      .filter((h) => h.stableId === horse.stableId)
      .every((h) => arriving.has(h.id) || state.ownership[h.id]?.ownerId === playerId)
  })
}

/**
 * Accepts a trade offered to the bot when it gets clearly more than it gives, by its own
 * valuation. Never breaks up a stable it owns in full, keeps its cash cushion, and only hands a
 * rival a finished stable for a stable of its own or a real premium.
 */
export function decideTrade(state: GameState, offer: TradeOffer): boolean {
  const botId = offer.toId
  const bot = state.players[botId]
  const { baseReserve, tradeMargin } = temperamentOf(state, botId)

  const breaksStable = offer.receive.spaceIds.some((spaceId) => {
    const horse = horseMap.get(spaceId as HorseId)
    return horse !== undefined && ownsStable(state, botId, horse.stableId)
  })
  if (breaksStable) return false
  if (bot.money - offer.receive.money + offer.give.money < baseReserve) return false

  const armsRival =
    finishesStableFor(state, offer.fromId, offer.receive) &&
    !finishesStableFor(state, botId, offer.give)
  const premium = armsRival ? ARMING_RIVAL_PREMIUM : 1

  const gets = sideValue(state, botId, offer.give)
  const gives = sideValue(state, botId, offer.receive)
  return gets >= gives * tradeMargin * premium
}

/** A deal a stable needs: every missing horse sits with one other player, and they're free to
 * change hands. */
interface StableTarget {
  ownerId: PlayerId
  missing: HorseId[]
  worth: number
}

function stableTargets(state: GameState, playerId: PlayerId): StableTarget[] {
  const stableIds = [...new Set(horses.map((horse) => horse.stableId))]
  const targets: StableTarget[] = []

  for (const stableId of stableIds) {
    const stable = horses.filter((horse) => horse.stableId === stableId)
    const missing = stable.filter((horse) => state.ownership[horse.id]?.ownerId !== playerId)
    if (missing.length === 0 || missing.length === stable.length) continue

    const owners = new Set(missing.map((horse) => state.ownership[horse.id]?.ownerId))
    const [ownerId] = owners
    if (owners.size !== 1 || !ownerId || !state.turnOrder.includes(ownerId)) continue

    const worth = missing.reduce(
      (sum, horse) => sum + spaceValue(state, playerId, horse.id as OwnableId),
      0,
    )
    targets.push({ ownerId, missing: missing.map((horse) => horse.id), worth })
  }
  return targets.toSorted((a, b) => b.worth - a.worth)
}

/** Worth making: the other side would take it, and hasn't already turned down these terms. */
function isAcceptable(state: GameState, offer: TradeOffer): boolean {
  const memory = state.players[offer.fromId].offers[offer.toId]
  if (memory?.declined.includes(offerSignature(offer))) return false
  return tradeProblem(state, offer) === null && decideTrade(state, offer)
}

/** A swap where both players finish a stable, cash-free. */
function mutualSwap(state: GameState, playerId: PlayerId, target: StableTarget): TradeOffer | null {
  const receive: TradeSide = { spaceIds: target.missing, money: 0, cards: [] }
  const wanted = horseMap.get(target.missing[0])!.stableId
  for (const theirs of stableTargets(state, target.ownerId)) {
    // Two halves of one stable can't both finish it.
    if (theirs.ownerId !== playerId || horseMap.get(theirs.missing[0])!.stableId === wanted)
      continue
    const offer: TradeOffer = {
      fromId: playerId,
      toId: target.ownerId,
      give: { spaceIds: theirs.missing, money: 0, cards: [] },
      receive,
    }
    if (isAcceptable(state, offer)) return offer
  }
  return null
}

/** The lowest cash the owner would take, up to what the stable is worth to this player and what
 * it can spare. */
function cashOffer(state: GameState, playerId: PlayerId, target: StableTarget): TradeOffer | null {
  const budget = Math.min(
    state.players[playerId].money - cashReserve(state, playerId),
    Math.round(target.worth * MAX_OVERPAY),
  )
  if (budget <= 0) return null

  const receive: TradeSide = { spaceIds: target.missing, money: 0, cards: [] }
  for (let step = 1; step <= OFFER_STEPS; step++) {
    const money = Math.floor((budget * step) / OFFER_STEPS / OFFER_ROUNDING) * OFFER_ROUNDING
    if (money <= 0) continue
    const offer: TradeOffer = {
      fromId: playerId,
      toId: target.ownerId,
      give: { spaceIds: [], money, cards: [] },
      receive,
    }
    if (isAcceptable(state, offer)) return offer
  }
  return null
}

/**
 * The deal a bot would put to another player this turn, if any: whatever finishes its most
 * valuable stable, preferring a swap that costs no cash. It only offers what the other side
 * would accept by this same valuation. Each player hears from it at most once every few rounds,
 * and terms they've turned down are never offered again.
 */
export function decideTradeProposal(state: GameState, playerId: PlayerId): TradeOffer | null {
  const { offers } = state.players[playerId]
  const { tradeCooldown } = temperamentOf(state, playerId)
  const targets = stableTargets(state, playerId).filter(({ ownerId }) => {
    const memory = offers[ownerId]
    return !memory || state.round - memory.round >= tradeCooldown
  })

  for (const makeOffer of [mutualSwap, cashOffer]) {
    for (const target of targets) {
      const offer = makeOffer(state, playerId, target)
      if (offer) return offer
    }
  }
  return null
}
