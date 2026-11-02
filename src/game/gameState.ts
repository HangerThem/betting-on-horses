import type { HorseId } from '@/data/horses'
import type { CoachId } from '@/data/coaches'
import type { SpaceId } from '@/data/spaces'
import type { UtilityId } from '@/data/utilities'
import type { FortuneCardId } from '@/data/fortune'
import type { FinanceCardId } from '@/data/finance'
import { firstFreeColor, type PlayerColorId } from '@/data/playerColors'

export type PlayerId = string

/** Every space a player can buy. Rent logic differs per kind, ownership storage doesn't. */
export type OwnableId = HorseId | CoachId | UtilityId

/** Where to return after an interrupt (auction / debt) finishes. */
export type ResumePhase = Extract<GamePhase, { type: 'awaitingRoll' | 'awaitingEndTurn' }>

export type GamePhase =
  | { type: 'lobby' }
  | { type: 'awaitingRoll'; playerId: PlayerId; doublesCount: number }
  | { type: 'awaitingPurchase'; playerId: PlayerId; spaceId: OwnableId; doublesCount: number }
  | {
      type: 'auction'
      spaceId: OwnableId
      currentBidderId: PlayerId
      highBid: number
      highBidderId: PlayerId | null
      passed: PlayerId[]
      resume: ResumePhase
    }
  | {
      type: 'debt'
      debtorId: PlayerId
      creditorId: PlayerId | 'bank'
      amount: number
      resume: ResumePhase
      /** What the debt is for, when it's worth explaining. */
      reason?: DebtReason
      /** What's been raised towards it so far, in order, so each step can be undone. */
      raised?: RaisedCash[]
    }
  | { type: 'awaitingEndTurn'; playerId: PlayerId }
  /** Rent is due and can be paid. No money moves until the payer confirms with `payRent`. */
  | { type: 'rentDue'; payment: RentPayment; resume: ResumePhase }
  /** A fee is due to the bank. Like rent, no money moves until the payer confirms with `payFee`. */
  | { type: 'feeDue'; playerId: PlayerId; spaceId: SpaceId; amount: number; resume: ResumePhase }
  /** The player has moved and their token is on its way. Nothing about the space has happened yet:
   * rent, fees and cards wait for `landToken`, when it arrives. */
  | {
      type: 'moving'
      playerId: PlayerId
      diceTotal: number
      doublesCount: number
      resume: ResumePhase
      /** Passing Start pays this as the token crosses it, or on arrival if it hasn't by then. */
      startBonus: number
      /** Sent here by a card, rather than by the dice. */
      byCard: boolean
      chain: number
    }
  /** A card has been drawn and is being read. Nothing it does has happened yet: that waits for
   * `applyDrawnCard`, once it's been dismissed. */
  | {
      type: 'cardDrawn'
      playerId: PlayerId
      card: DeckCard
      diceTotal: number
      doublesCount: number
      resume: ResumePhase
      /** How many cards in a row have sent this player on to another one. */
      chain: number
    }
  /** A trade offer waiting on its recipient (see game/trade.ts). A debtor can trade too, to raise
   * cash, and then returns to the debt. */
  | { type: 'trade'; offer: TradeOffer; resume: ResumePhase | DebtPhase }
  | { type: 'gameOver'; winnerId: PlayerId }

export type DebtPhase = Extract<GamePhase, { type: 'debt' }>

export type DebtReason = { kind: 'rent' | 'fee'; spaceId: SpaceId } | { kind: 'card' }

/** One step taken to raise cash for a debt. */
export type RaisedCash =
  | { kind: 'sell'; horseId: HorseId; level: RaceLevel; amount: number }
  | { kind: 'mortgage'; spaceId: OwnableId; amount: number }

/** What one side of a trade hands over. */
export interface TradeSide {
  spaceIds: OwnableId[]
  money: number
  cards: FortuneCardId[]
}

/** `fromId` proposes giving `give` to `toId` in exchange for `receive`. */
export interface TradeOffer {
  fromId: PlayerId
  toId: PlayerId
  give: TradeSide
  receive: TradeSide
}

export interface RulesConfig {
  startingMoney: number
  passStartBonus: number
  auctionOnDecline: boolean
}

export interface OfferMemory {
  /** The round of the latest offer to this player. */
  round: number
  /** Signatures of the offers they've turned down (see `offerSignature`). */
  declined: string[]
}

export interface PlayerState {
  id: PlayerId
  name: string
  /** Chosen at setup; never derived from seat, so it survives others going bankrupt. */
  color: PlayerColorId
  /** Played by the policy in game/bot.ts instead of a person. */
  isBot: boolean
  /** This player's trade offers so far, per recipient, so a bot neither nags nor repeats itself. */
  offers: Record<PlayerId, OfferMemory>
  money: number
  /** Index into the board's space order. */
  position: number
  /** null = not disqualified; otherwise, how many turns have been served. */
  disqualified: { turnsServed: number } | null
  /** Cards the player is holding (e.g. cancel-disqualification). Mutually exclusive with deck and discardPile. */
  heldCards: FortuneCardId[]
  /** Turns left to sit out, from a fortune card. Decremented each time their turn is passed over. */
  skipTurns: number
}

/**
 * 0 = unprepared, 1-4 = normal race preparations, 5 = the seasonal race — the same role
 * houses (1-4) and a hotel (5) play in Monopoly. Only meaningful for horses; coaches and
 * utilities just carry 0.
 */
export type RaceLevel = 0 | 1 | 2 | 3 | 4 | 5

/**
 * Single source of truth for who owns what.
 * "What does player X own" is derived with a selector, never stored on the player.
 */
export interface OwnershipState {
  ownerId: PlayerId | null
  mortgaged: boolean
  raceLevel: RaceLevel
}

export interface DeckState<TId> {
  deck: TId[]
  discardPile: TId[]
}

/** A card from either deck. */
export type DeckCard =
  | { type: 'finance'; cardId: FinanceCardId }
  | { type: 'fortune'; cardId: FortuneCardId }

/** Rent for landing on a space: while it's due, what it will do; afterwards, a record of what it
 * did, which clears with the next roll or turn. */
export interface RentPayment {
  payerId: PlayerId
  ownerId: PlayerId
  spaceId: OwnableId
  amount: number
  /** Both balances before it's paid. */
  payerBefore: number
  ownerBefore: number
}

/** Display-only record of an auction just won, until it's been shown. The sale has already
 * happened. */
export interface AuctionResult {
  spaceId: OwnableId
  winnerId: PlayerId
  amount: number
  /** The winner's cash from before paying. */
  cashBefore: number
}

/** Display-only record of how a person's trade offer was answered, until they've seen it. */
export interface TradeResult {
  offer: TradeOffer
  accepted: boolean
  /** The proposer's cash from before the answer. */
  cashBefore: number
}

/** Every player's net worth as a round stood. Players out of the game are left out. */
export interface WorthSnapshot {
  round: number
  worth: Record<PlayerId, number>
}

/** How a player went out of the game. */
export interface Elimination {
  playerId: PlayerId
  round: number
  creditorId: PlayerId | 'bank'
  reason?: DebtReason
  /** Preparations on the space that finished them, if it was rent. */
  raceLevel: RaceLevel
}

/** A roll this turn, display-only: its dice, and the space it landed on or would have. */
export interface TurnRoll {
  dice: readonly number[]
  spaceId: SpaceId
}

export interface GameState {
  /** PRNG state, advanced by a pure function. Same seed + commands = same game. */
  rng: number
  round: number
  config: RulesConfig
  turnOrder: PlayerId[]
  players: Record<PlayerId, PlayerState>
  ownership: Record<OwnableId, OwnershipState>
  fortune: DeckState<FortuneCardId>
  finance: DeckState<FinanceCardId>
  phase: GamePhase
  /** One entry per round, oldest first. */
  worthHistory: WorthSnapshot[]
  /** Oldest first. */
  eliminations: Elimination[]
  lastRent: RentPayment | null
  lastAuction: AuctionResult | null
  lastTradeResult: TradeResult | null
  /** The dice of the latest roll, display-only. */
  lastRoll: readonly number[] | null
  /** The rolls of the current turn, oldest first; more than one only after doubles. */
  turnRolls: TurnRoll[]
}

export interface NewGameInput {
  seed: number
  config: RulesConfig
  /** Seats without a `color` get the first one nobody else has. */
  players: { id: PlayerId; name: string; color?: PlayerColorId; isBot?: boolean }[]
  /** Every ownable space ID, from your data files. */
  ownableIds: OwnableId[]
  /** Already shuffled by the caller using the seeded RNG. */
  fortuneDeck: FortuneCardId[]
  financeDeck: FinanceCardId[]
}

export function createInitialState(input: NewGameInput): GameState {
  const { seed, config, players, ownableIds, fortuneDeck, financeDeck } = input

  const playerStates: Record<PlayerId, PlayerState> = {}
  const taken = players.flatMap((p) => (p.color ? [p.color] : []))
  for (const p of players) {
    const color = p.color ?? firstFreeColor(taken)
    if (!p.color) taken.push(color)
    playerStates[p.id] = {
      id: p.id,
      name: p.name,
      color,
      isBot: p.isBot ?? false,
      offers: {},
      money: config.startingMoney,
      position: 0,
      skipTurns: 0,
      disqualified: null,
      heldCards: [],
    }
  }

  const ownership = {} as Record<OwnableId, OwnershipState>
  for (const id of ownableIds) {
    ownership[id] = { ownerId: null, mortgaged: false, raceLevel: 0 }
  }

  return {
    rng: seed,
    round: 1,
    config,
    turnOrder: players.map((p) => p.id),
    players: playerStates,
    ownership,
    fortune: { deck: [...fortuneDeck], discardPile: [] },
    finance: { deck: [...financeDeck], discardPile: [] },
    phase: { type: 'lobby' },
    worthHistory: [],
    eliminations: [],
    lastRent: null,
    lastAuction: null,
    lastTradeResult: null,
    lastRoll: null,
    turnRolls: [],
  }
}

export function ownedBy(state: GameState, playerId: PlayerId): OwnableId[] {
  return (Object.keys(state.ownership) as OwnableId[]).filter(
    (id) => state.ownership[id].ownerId === playerId,
  )
}

/** Rent waiting on a person's confirmation. Bots pay theirs by themselves. */
export function rentToConfirm(state: GameState): RentPayment | null {
  const { phase } = state
  if (phase.type !== 'rentDue' || state.players[phase.payment.payerId].isBot) return null
  return phase.payment
}

/** Whose action the game is currently waiting on, if any — null in lobby/gameOver. */
export function activePlayerId(phase: GamePhase): PlayerId | null {
  switch (phase.type) {
    case 'awaitingRoll':
    case 'awaitingPurchase':
    case 'awaitingEndTurn':
    case 'cardDrawn':
    case 'moving':
    case 'feeDue':
      return phase.playerId
    case 'auction':
      return phase.currentBidderId
    case 'debt':
      return phase.debtorId
    case 'rentDue':
      return phase.payment.payerId
    case 'trade':
      return phase.offer.toId
    case 'lobby':
    case 'gameOver':
      return null
  }
}
