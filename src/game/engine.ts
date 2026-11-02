import { board } from '@/data/board'
import { coaches } from '@/data/coaches'
import { financeCards } from '@/data/finance'
import { fortuneCards } from '@/data/fortune'
import { horseMap, horses, type HorseId } from '@/data/horses'
import { getSpace, type SpaceId } from '@/data/spaces'
import { DEFAULT_START_MONEY } from '@/data/specialSpaces'
import { utilities } from '@/data/utilities'
import {
  createInitialState,
  ownedBy,
  type GamePhase,
  type DebtReason,
  type Elimination,
  type DeckCard,
  type GameState,
  type NewGameInput,
  type OwnableId,
  type PlayerId,
  type ResumePhase,
  type RulesConfig,
} from './gameState'
import { applyFinanceCard, drawFinanceCard } from './finance'
import {
  applyFortuneCard,
  disqualifyPlayer,
  drawFortuneCard,
  spendCancelDisqualificationCard,
} from './fortune'
import { movePlayerBy } from './movement'
import { horseRent, seasonalRacePreparationPrice } from './race'
import { rng } from './rng'

export const MAX_CONSECUTIVE_DOUBLES = 3
export const MAX_DISQUALIFICATION_TURNS = 3
// Guards against a pathological chain of fortune cards that keep moving the player onto
// another fortune space; the current card data can't actually produce a chain this long.
const MAX_LANDING_CHAIN = 8

const MORTGAGE_RATE = 0.5
const UNMORTGAGE_INTEREST_RATE = 0.1

interface Settlement {
  state: GameState
  /** True once the phase has been changed to something that needs a separate player action
   * (a purchase decision or a debt) before the turn can continue. */
  interrupted: boolean
}

export function ownableBuyPrice(spaceId: OwnableId): number {
  const space = getSpace(spaceId as SpaceId)
  if (space.type === 'horse' || space.type === 'coach' || space.type === 'utility') {
    return space.buyPrice
  }
  throw new Error(`Space ${spaceId} is not ownable`)
}

/** Rent owed for landing on an owned space. Coaches tier like railroads: more coaches you own,
 * the higher the toll, using the same price ladder shown as "license prices" on the card.
 * Horses tier by race preparation level, the same role houses/hotels play in Monopoly. */
function calculateRent(state: GameState, spaceId: OwnableId, diceTotal: number): number {
  const quote = rentQuote(state, spaceId)
  return quote.type === 'flat' ? quote.amount : diceTotal * quote.multiplier
}

/** What landing on an owned space costs right now: a flat amount, or for services a
 * multiple of the dice. Shared by rent collection and the board's tile foot. */
export type RentQuote = { type: 'flat'; amount: number } | { type: 'dice'; multiplier: number }

export function rentQuote(state: GameState, spaceId: OwnableId): RentQuote {
  const space = getSpace(spaceId as SpaceId)
  const ownership = state.ownership[spaceId]
  if (!ownership.ownerId) {
    throw new Error(`Space ${spaceId} has no owner to collect rent for`)
  }

  switch (space.type) {
    case 'horse':
      return { type: 'flat', amount: horseRent(spaceId as HorseId, ownership.raceLevel) }
    case 'coach': {
      const ownedCoaches = ownedBy(state, ownership.ownerId).filter(
        (id) => getSpace(id as SpaceId).type === 'coach',
      ).length
      const tier = Math.min(ownedCoaches, space.licensePrices.length) - 1
      return { type: 'flat', amount: space.licensePrices[tier] }
    }
    case 'utility': {
      const ownsPair = state.ownership[space.pairedWith].ownerId === ownership.ownerId
      return { type: 'dice', multiplier: ownsPair ? space.rent.paired : space.rent.base }
    }
    default:
      throw new Error(`Space ${spaceId} is not rentable`)
  }
}

/** What a player has to their name: cash, spaces at their buy price (less what it costs to lift a
 * mortgage) and race preparations at what they cost. */
export function netWorth(state: GameState, playerId: PlayerId): number {
  return ownedBy(state, playerId).reduce((total, spaceId) => {
    const { mortgaged, raceLevel } = state.ownership[spaceId]
    const value = ownableBuyPrice(spaceId) - (mortgaged ? unmortgageCost(spaceId) : 0)
    const horse = horseMap.get(spaceId as HorseId)
    if (!horse) return total + value
    const preparations =
      Math.min(raceLevel, 4) * horse.racePreparationPrice +
      (raceLevel === 5 ? seasonalRacePreparationPrice(horse.id as HorseId) : 0)
    return total + value + preparations
  }, state.players[playerId].money)
}

/** Notes everyone's net worth for the current round, on top of anything noted already. */
function recordWorth(state: GameState, bankruptId?: PlayerId): GameState {
  const history = state.worthHistory ?? []
  const last = history.at(-1)
  const worth: Record<PlayerId, number> = last?.round === state.round ? { ...last.worth } : {}
  for (const id of state.turnOrder) worth[id] = netWorth(state, id)
  if (bankruptId) worth[bankruptId] = 0
  const earlier = last?.round === state.round ? history.slice(0, -1) : history
  return { ...state, worthHistory: [...earlier, { round: state.round, worth }] }
}

function nextActivePlayer(
  state: GameState,
  afterPlayerId: PlayerId,
  exclude: readonly PlayerId[],
): PlayerId {
  const order = state.turnOrder
  const startIndex = order.indexOf(afterPlayerId)
  for (let offset = 1; offset <= order.length; offset++) {
    const candidate = order[(startIndex + offset) % order.length]
    if (!exclude.includes(candidate)) return candidate
  }
  throw new Error('No active players left')
}

/** Hands the turn on from `fromPlayerId` to the next player in `state.turnOrder`, passing over
 * anyone with turns to sit out (each pass serves one of them). A new round starts each time play
 * wraps back past the end of the order. Takes the order the hand-off starts from, since a
 * bankruptcy removes the outgoing player from `state.turnOrder`. */
function handOffTurn(
  state: GameState,
  order: readonly PlayerId[],
  fromPlayerId: PlayerId,
): GameState {
  const players = { ...state.players }
  let round = state.round
  let index = order.indexOf(fromPlayerId)
  for (;;) {
    const nextIndex = (index + 1) % order.length
    if (nextIndex <= index) round++
    index = nextIndex
    const candidate = players[order[index]]
    if (!state.turnOrder.includes(candidate.id)) continue
    if (candidate.skipTurns === 0) {
      const handedOff: GameState = {
        ...state,
        players,
        round,
        lastRent: null,
        lastAuction: null,
        turnRolls: [],
        phase: { type: 'awaitingRoll', playerId: candidate.id, doublesCount: 0 },
      }
      return round > state.round ? recordWorth(handedOff) : handedOff
    }
    players[candidate.id] = { ...candidate, skipTurns: candidate.skipTurns - 1 }
  }
}

/** What a turn resolves to once nothing interrupts it: go again on doubles, otherwise end it. */
function nextPhaseAfterLanding(playerId: PlayerId, doublesCount: number): ResumePhase {
  return doublesCount > 0
    ? { type: 'awaitingRoll', playerId, doublesCount }
    : { type: 'awaitingEndTurn', playerId }
}

/** Charges `amount` from `debtorId` to `creditorId`, interrupting into the debt phase (instead
 * of going negative) if they can't currently afford it. */
function chargePlayer(
  state: GameState,
  debtorId: PlayerId,
  amount: number,
  creditorId: PlayerId | 'bank',
  resume: ResumePhase,
  reason?: DebtReason,
): Settlement {
  if (amount <= 0) return { state, interrupted: false }

  const debtor = state.players[debtorId]
  if (debtor.money < amount) {
    return {
      state: {
        ...state,
        phase: { type: 'debt', debtorId, creditorId, amount, resume, reason, raised: [] },
      },
      interrupted: true,
    }
  }

  const players = { ...state.players, [debtorId]: { ...debtor, money: debtor.money - amount } }
  if (creditorId !== 'bank') {
    players[creditorId] = { ...players[creditorId], money: players[creditorId].money + amount }
  }
  return { state: { ...state, players }, interrupted: false }
}

/** Applies a net money delta (positive = income from the bank, negative = owed to the bank). */
function settleAmount(
  state: GameState,
  playerId: PlayerId,
  amount: number,
  resume: ResumePhase,
): Settlement {
  if (amount === 0) return { state, interrupted: false }
  if (amount > 0) {
    const player = state.players[playerId]
    return {
      state: {
        ...state,
        players: { ...state.players, [playerId]: { ...player, money: player.money + amount } },
      },
      interrupted: false,
    }
  }
  return chargePlayer(state, playerId, -amount, 'bank', resume, { kind: 'card' })
}

/** Resolves whatever space the player is currently standing on: offers a purchase, charges
 * rent/fees, or draws a card for `applyDrawnCard` to play out once it's been read. */
function resolveLanding(
  state: GameState,
  playerId: PlayerId,
  diceTotal: number,
  resume: ResumePhase,
  doublesCount: number,
  chain = 0,
): Settlement {
  if (chain > MAX_LANDING_CHAIN) return { state, interrupted: false }

  const player = state.players[playerId]
  const spaceId = board[player.position]
  const space = getSpace(spaceId)

  switch (space.type) {
    case 'horse':
    case 'coach':
    case 'utility': {
      const ownableId = spaceId as OwnableId
      const ownership = state.ownership[ownableId]
      if (!ownership.ownerId) {
        return {
          state: {
            ...state,
            phase: { type: 'awaitingPurchase', playerId, spaceId: ownableId, doublesCount },
          },
          interrupted: true,
        }
      }
      if (ownership.ownerId === playerId || ownership.mortgaged) {
        return { state, interrupted: false }
      }
      const rent = calculateRent(state, ownableId, diceTotal)
      const ownerId = ownership.ownerId
      if (rent <= 0) return { state, interrupted: false }
      // Short of cash, it's a debt, which has its own Pay. Otherwise it waits for payRent.
      if (player.money < rent) {
        return chargePlayer(state, playerId, rent, ownerId, resume, { kind: 'rent', spaceId })
      }
      const payment = {
        payerId: playerId,
        ownerId,
        spaceId: ownableId,
        amount: rent,
        payerBefore: player.money,
        ownerBefore: state.players[ownerId].money,
      }
      return { state: { ...state, phase: { type: 'rentDue', payment, resume } }, interrupted: true }
    }
    case 'veterinary':
      // Short of cash, it's a debt, which has its own Pay. Otherwise it waits for payFee.
      if (player.money < space.price) {
        return chargePlayer(state, playerId, space.price, 'bank', resume, { kind: 'fee', spaceId })
      }
      return {
        state: {
          ...state,
          phase: { type: 'feeDue', playerId, spaceId, amount: space.price, resume },
        },
        interrupted: true,
      }
    case 'finance': {
      const { cardId, state: drawn } = drawFinanceCard(state)
      const card = { type: 'finance' as const, cardId }
      const phase = {
        type: 'cardDrawn' as const,
        playerId,
        card,
        diceTotal,
        doublesCount,
        resume,
        chain,
      }
      return { state: { ...drawn, phase }, interrupted: true }
    }
    case 'fortune': {
      const { cardId, state: drawn } = drawFortuneCard(state)
      const card = { type: 'fortune' as const, cardId }
      const phase = {
        type: 'cardDrawn' as const,
        playerId,
        card,
        diceTotal,
        doublesCount,
        resume,
        chain,
      }
      return { state: { ...drawn, phase }, interrupted: true }
    }
    // Like Monopoly's Go To Jail: straight to Disqualification, and the turn is over.
    case 'doping':
      return { state: sendToDisqualification(state, playerId), interrupted: true }
    default:
      return { state, interrupted: false }
  }
}

type CardDrawnPhase = Extract<GamePhase, { type: 'cardDrawn' }>

/** What the drawn card does to the state, before its net money is settled. */
function playCard(state: GameState, { playerId, card }: CardDrawnPhase) {
  return card.type === 'finance'
    ? applyFinanceCard(state, playerId, card.cardId)
    : applyFortuneCard(state, playerId, card.cardId)
}

/** Plays out the drawn card now that it's been dismissed. Cards that move the player then resolve
 * where they land, since Monopoly-style "advance to X" cards trigger X's effect. */
export function applyDrawnCard(state: GameState): GameState {
  const { phase } = state
  if (phase.type !== 'cardDrawn') throw new Error('No card is waiting to be played')
  const { playerId, diceTotal, doublesCount, resume, chain } = phase
  const before = state.players[playerId]
  const { state: applied, amount } = playCard(state, phase)
  const movedTo = applied.players[playerId].position
  if (movedTo === before.position) {
    return settleAmount({ ...applied, phase: resume }, playerId, amount, resume).state
  }

  // The card's own money is settled now; a Start bonus from its move waits for the token.
  const startBonus = applied.players[playerId].money - before.money
  const held: GameState = {
    ...applied,
    phase: resume,
    players: {
      ...applied.players,
      [playerId]: { ...applied.players[playerId], money: before.money },
    },
  }
  const settled = settleAmount(held, playerId, amount, resume)
  if (settled.interrupted) return creditPlayer(settled.state, playerId, startBonus)
  return {
    ...settled.state,
    phase: {
      type: 'moving',
      playerId,
      diceTotal,
      doublesCount,
      resume,
      startBonus,
      byCard: true,
      chain: chain + 1,
    },
  }
}

function creditPlayer(state: GameState, playerId: PlayerId, amount: number): GameState {
  const player = state.players[playerId]
  return {
    ...state,
    players: { ...state.players, [playerId]: { ...player, money: player.money + amount } },
  }
}

/** The moving token is crossing Start: pays the bonus and carries on. */
export function collectStartBonus(state: GameState): GameState {
  const { phase } = state
  if (phase.type !== 'moving') throw new Error('No token is on its way')
  return {
    ...creditPlayer(state, phase.playerId, phase.startBonus),
    phase: { ...phase, startBonus: 0 },
  }
}

/** The moving token has arrived: pays any Start bonus still due and resolves the space it's on. */
export function landToken(state: GameState): GameState {
  const { phase } = state
  if (phase.type !== 'moving') throw new Error('No token is on its way')
  const { playerId, diceTotal, doublesCount, resume, startBonus, chain } = phase
  // A card can have sent them to Disqualification, which ends the turn even on doubles.
  if (state.players[playerId].disqualified) {
    return {
      ...creditPlayer(state, playerId, startBonus),
      phase: { type: 'awaitingEndTurn', playerId },
    }
  }
  const arrived = { ...creditPlayer(state, playerId, startBonus), phase: resume }
  return resolveLanding(arrived, playerId, diceTotal, resume, doublesCount, chain).state
}

/** Moves a player by the dice, leaving the landing for when the token gets there. */
function startMove(
  state: GameState,
  playerId: PlayerId,
  diceTotal: number,
  doublesCount: number,
  resume: ResumePhase,
): GameState {
  const money = state.players[playerId].money
  const { state: moved } = movePlayerBy(state, playerId, diceTotal)
  const startBonus = moved.players[playerId].money - money
  return {
    ...moved,
    players: { ...moved.players, [playerId]: { ...moved.players[playerId], money } },
    phase: {
      type: 'moving',
      playerId,
      diceTotal,
      doublesCount,
      resume,
      startBonus,
      byCard: false,
      chain: 0,
    },
  }
}

/** A card being read, and what it's going to do. */
export type DrawnCard = DeckCard & {
  playerId: PlayerId
  /** The space it was drawn on. */
  spaceId: SpaceId
  /** Net money it will bring: positive gained, negative owed. */
  amount: number
  /** The player as the card will leave them, before any debt is settled. */
  after: { money: number; position: number; disqualified: boolean; skipTurns: number }
}

export function cardToShow(state: GameState): DrawnCard | null {
  const { phase } = state
  if (phase.type !== 'cardDrawn') return null
  const before = state.players[phase.playerId]
  const { state: applied, amount } = playCard(state, phase)
  const player = applied.players[phase.playerId]
  const money = player.money + amount
  return {
    ...phase.card,
    playerId: phase.playerId,
    spaceId: board[before.position],
    amount: money - before.money,
    after: {
      money,
      position: player.position,
      disqualified: player.disqualified !== null,
      skipTurns: player.skipTurns,
    },
  }
}

function sendToDisqualification(state: GameState, playerId: PlayerId): GameState {
  return {
    ...disqualifyPlayer(state, playerId),
    phase: { type: 'awaitingEndTurn', playerId },
  }
}

/** A disqualified player's turn: doubles release them and move them normally; otherwise they
 * serve one more turn, and are released unconditionally once they've served the sentence. */
function resolveDisqualifiedTurn(
  state: GameState,
  playerId: PlayerId,
  diceTotal: number,
  isDoubles: boolean,
): GameState {
  const player = state.players[playerId]
  const served = player.disqualified!.turnsServed

  if (!isDoubles && served + 1 < MAX_DISQUALIFICATION_TURNS) {
    return {
      ...state,
      players: {
        ...state.players,
        [playerId]: { ...player, disqualified: { turnsServed: served + 1 } },
      },
      phase: { type: 'awaitingEndTurn', playerId },
    }
  }

  const released: GameState = {
    ...state,
    players: { ...state.players, [playerId]: { ...player, disqualified: null } },
  }

  if (!isDoubles) {
    return { ...released, phase: { type: 'awaitingEndTurn', playerId } }
  }

  // Rolling doubles out of disqualification moves you that turn, but doesn't earn another roll.
  return startMove(released, playerId, diceTotal, 0, { type: 'awaitingEndTurn', playerId })
}

/**
 * The config this project launched with, before balance-tuning. Kept around for comparison/
 * revert — not used as a live default anymore. See src/scripts/tune.ts for how
 * DEFAULT_RULES_CONFIG below was derived: a multi-pass search over startingMoney and
 * passStartBonus against the bot autoplay simulator (src/scripts/autoplay.ts), scored on game
 * completion rate, how close games land to a ~200-turn target length, and win-rate fairness
 * across starting seats. The original passStartBonus (4000) turned out to inject money faster
 * than rent could ever drain it — with 3-4 players, games routinely ran 100,000+ steps without
 * anyone going bankrupt.
 */
export const ORIGINAL_RULES_CONFIG: RulesConfig = {
  startingMoney: 15000,
  passStartBonus: 4000,
  auctionOnDecline: true,
}

export const DEFAULT_RULES_CONFIG: RulesConfig = {
  startingMoney: 17000,
  passStartBonus: DEFAULT_START_MONEY,
  auctionOnDecline: true,
}

/** Every space a player can buy, in the order the board lists them. */
const ALL_OWNABLE_IDS: OwnableId[] = [
  ...horses.map((horse) => horse.id),
  ...coaches.map((coach) => coach.id),
  ...utilities.map((utility) => utility.id),
]

/** Fisher-Yates shuffle driven by the seeded RNG, so a given seed always deals the same decks. */
function shuffle<T>(items: readonly T[], rngState: number): [T[], number] {
  const result = [...items]
  let state = rngState
  for (let i = result.length - 1; i > 0; i--) {
    const [sample, nextState] = rng(state)
    state = nextState
    const j = Math.floor(sample * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return [result, state]
}

/** Sets up a fresh, ready-to-play game: builds both card decks (respecting each card's
 * `copies` count), shuffles them with the seed, and starts the first player's turn. */
export function newGame(
  seed: number,
  players: NewGameInput['players'],
  config: RulesConfig = DEFAULT_RULES_CONFIG,
): GameState {
  const fortuneIds = fortuneCards.flatMap((card) =>
    Array((card as { copies?: number }).copies ?? 1).fill(card.id),
  )
  const financeIds = financeCards.flatMap((card) =>
    Array((card as { copies?: number }).copies ?? 1).fill(card.id),
  )

  const [fortuneDeck, rngAfterFortune] = shuffle(fortuneIds, seed)
  const [financeDeck, rngAfterFinance] = shuffle(financeIds, rngAfterFortune)

  const state = createInitialState({
    seed: rngAfterFinance,
    config,
    players,
    ownableIds: ALL_OWNABLE_IDS,
    fortuneDeck,
    financeDeck,
  })
  return startGame(state)
}

export function startGame(state: GameState): GameState {
  if (state.phase.type !== 'lobby') {
    throw new Error('Game has already started')
  }
  return recordWorth({
    ...state,
    phase: { type: 'awaitingRoll', playerId: state.turnOrder[0], doublesCount: 0 },
  })
}

/** Dice thrown on every turn. */
export const DICE_PER_ROLL = 2

/** Draws `count` dice from a seeded RNG state; returns them with the advanced state. */
export function drawDice(rngState: number, count = DICE_PER_ROLL): [number[], number] {
  const dice: number[] = []
  let state = rngState
  for (let i = 0; i < count; i++) {
    const [sample, nextState] = rng(state)
    state = nextState
    dice.push(1 + Math.floor(sample * 6))
  }
  return [dice, state]
}

/** The dice the next `rollDice` will show, without committing them. Lets the UI animate a
 * throw that lands on the real result before the turn is played. */
export function nextDice(state: GameState): number[] {
  return drawDice(state.rng)[0]
}

/** The roll command: draws the dice from `state.rng` and starts the move. It takes no dice
 * from outside, so the same seed and commands always replay the same game, and every peer
 * in a multiplayer game can apply a roll itself and agree on the result. */
export function rollDice(state: GameState): GameState {
  const [dice, rngState] = drawDice(state.rng)
  return startRoll({ ...state, rng: rngState }, dice)
}

/** Rolls specific dice and lands straight away, with no token to wait for. Games roll through
 * `rollDice`; this is for tests and tools. */
export function rollForTurn(state: GameState, diceResults: readonly number[]): GameState {
  const rolled = startRoll(state, diceResults)
  return rolled.phase.type === 'moving' ? landToken(rolled) : rolled
}

/** Advances the game from an awaitingRoll phase with the given dice, as far as moving the player. */
function startRoll(state: GameState, diceResults: readonly number[]): GameState {
  if (state.phase.type !== 'awaitingRoll') {
    throw new Error(`Cannot roll outside of awaitingRoll phase (current: ${state.phase.type})`)
  }
  const { playerId, doublesCount } = state.phase
  state = { ...state, lastRent: null, lastAuction: null, lastRoll: [...diceResults] }
  const player = state.players[playerId]
  const diceTotal = diceResults.reduce((sum, value) => sum + value, 0)
  const isDoubles = diceResults.length === 2 && diceResults[0] === diceResults[1]

  if (player.disqualified) {
    return resolveDisqualifiedTurn({ ...state, turnRolls: [] }, playerId, diceTotal, isDoubles)
  }

  const roll = {
    dice: [...diceResults],
    spaceId: board[(player.position + diceTotal) % board.length],
  }
  state = { ...state, turnRolls: doublesCount === 0 ? [roll] : [...state.turnRolls, roll] }

  const nextDoublesCount = isDoubles ? doublesCount + 1 : 0
  if (nextDoublesCount >= MAX_CONSECUTIVE_DOUBLES) {
    return sendToDisqualification(state, playerId)
  }

  const resume = nextPhaseAfterLanding(playerId, nextDoublesCount)
  return startMove(state, playerId, diceTotal, nextDoublesCount, resume)
}

/** How many doubles the current turn's rolls have been, if its latest roll was one. */
export function doublesThisTurn(state: GameState): number {
  const last = state.turnRolls.at(-1)
  return last && last.dice[0] === last.dice[1] ? state.turnRolls.length : 0
}

/** The turn has just ended in three doubles and Disqualification. */
export function sentOffForDoubles(state: GameState): boolean {
  return state.phase.type === 'awaitingEndTurn' && doublesThisTurn(state) >= MAX_CONSECUTIVE_DOUBLES
}

/** Uses a held fortune card outside of the normal effect flow (currently just the
 * cancel-disqualification card, playable on your own turn before rolling). */
export function playHeldCard(state: GameState, playerId: PlayerId): GameState {
  if (state.phase.type !== 'awaitingRoll' || state.phase.playerId !== playerId) {
    throw new Error('Can only use this card on your own turn, before rolling')
  }
  return spendCancelDisqualificationCard(state, playerId)
}

export function buySpace(state: GameState, playerId: PlayerId): GameState {
  if (state.phase.type !== 'awaitingPurchase' || state.phase.playerId !== playerId) {
    throw new Error('Not awaiting a purchase decision for this player')
  }
  const { spaceId, doublesCount } = state.phase
  const player = state.players[playerId]
  const price = ownableBuyPrice(spaceId)
  if (player.money < price) {
    throw new Error('Not enough money to buy this space')
  }

  return {
    ...state,
    players: { ...state.players, [playerId]: { ...player, money: player.money - price } },
    ownership: {
      ...state.ownership,
      [spaceId]: { ...state.ownership[spaceId], ownerId: playerId, mortgaged: false },
    },
    phase: nextPhaseAfterLanding(playerId, doublesCount),
  }
}

export function declinePurchase(state: GameState): GameState {
  if (state.phase.type !== 'awaitingPurchase') {
    throw new Error('Not awaiting a purchase decision')
  }
  const { playerId, spaceId, doublesCount } = state.phase
  const resume = nextPhaseAfterLanding(playerId, doublesCount)

  if (!state.config.auctionOnDecline) {
    return { ...state, phase: resume }
  }

  return {
    ...state,
    phase: {
      type: 'auction',
      spaceId,
      currentBidderId: nextActivePlayer(state, playerId, []),
      highBid: 0,
      highBidderId: null,
      passed: [],
      resume,
    },
  }
}

export function placeBid(state: GameState, playerId: PlayerId, amount: number): GameState {
  if (state.phase.type !== 'auction' || state.phase.currentBidderId !== playerId) {
    throw new Error("Not this player's turn to bid")
  }
  const phase = state.phase
  if (amount <= phase.highBid) {
    throw new Error('Bid must exceed the current high bid')
  }
  if (amount > state.players[playerId].money) {
    throw new Error('Cannot bid more than you have')
  }

  const raised = { ...phase, highBid: amount, highBidderId: playerId }
  // Everyone else has already passed, so nobody is left to outbid this.
  const rivals = state.turnOrder.filter((id) => id !== playerId && !phase.passed.includes(id))
  if (rivals.length === 0) return settleAuction(state, raised)

  return {
    ...state,
    phase: { ...raised, currentBidderId: nextActivePlayer(state, playerId, phase.passed) },
  }
}

function settleAuction(
  state: GameState,
  phase: Extract<GamePhase, { type: 'auction' }>,
): GameState {
  if (!phase.highBidderId) {
    return { ...state, phase: phase.resume }
  }
  const buyer = state.players[phase.highBidderId]
  return {
    ...state,
    lastAuction: {
      spaceId: phase.spaceId,
      winnerId: phase.highBidderId,
      amount: phase.highBid,
      cashBefore: buyer.money,
    },
    players: {
      ...state.players,
      [phase.highBidderId]: { ...buyer, money: buyer.money - phase.highBid },
    },
    ownership: {
      ...state.ownership,
      [phase.spaceId]: {
        ...state.ownership[phase.spaceId],
        ownerId: phase.highBidderId,
        mortgaged: false,
      },
    },
    phase: phase.resume,
  }
}

export function passAuction(state: GameState, playerId: PlayerId): GameState {
  if (state.phase.type !== 'auction' || state.phase.currentBidderId !== playerId) {
    throw new Error("Not this player's turn to bid")
  }
  const phase = state.phase
  const passed = [...phase.passed, playerId]
  const remaining = state.turnOrder.filter((id) => !passed.includes(id))

  if (remaining.length === 0 || (remaining.length === 1 && phase.highBidderId)) {
    return settleAuction(state, { ...phase, passed })
  }

  return {
    ...state,
    phase: { ...phase, passed, currentBidderId: nextActivePlayer(state, playerId, passed) },
  }
}

export function payDebt(state: GameState): GameState {
  if (state.phase.type !== 'debt') {
    throw new Error('Not awaiting a debt payment')
  }
  const { debtorId, creditorId, amount, resume } = state.phase
  const debtor = state.players[debtorId]
  if (debtor.money < amount) {
    throw new Error('Not enough money to settle the debt yet')
  }

  const players = { ...state.players, [debtorId]: { ...debtor, money: debtor.money - amount } }
  if (creditorId !== 'bank') {
    players[creditorId] = { ...players[creditorId], money: players[creditorId].money + amount }
  }
  return { ...state, players, phase: resume }
}

/** What mortgaging this space pays out. */
export function mortgageValue(spaceId: OwnableId): number {
  return Math.floor(ownableBuyPrice(spaceId) * MORTGAGE_RATE)
}

/** Mortgage value is half the buy price; lifting it later costs that plus 10% interest —
 * the standard ratio this game's rules are modeled after. */
export function mortgageSpace(state: GameState, playerId: PlayerId, spaceId: OwnableId): GameState {
  const ownership = state.ownership[spaceId]
  if (ownership.ownerId !== playerId) {
    throw new Error('You do not own this space')
  }
  if (ownership.mortgaged) {
    throw new Error('This space is already mortgaged')
  }
  if (ownership.raceLevel > 0) {
    throw new Error('Sell the race preparations on this horse before mortgaging it')
  }

  const value = mortgageValue(spaceId)
  const player = state.players[playerId]
  return {
    ...state,
    players: { ...state.players, [playerId]: { ...player, money: player.money + value } },
    ownership: { ...state.ownership, [spaceId]: { ...ownership, mortgaged: true } },
  }
}

/** What lifting a mortgage on this space costs. */
export function unmortgageCost(spaceId: OwnableId): number {
  return Math.ceil(ownableBuyPrice(spaceId) * MORTGAGE_RATE * (1 + UNMORTGAGE_INTEREST_RATE))
}

export function unmortgageSpace(
  state: GameState,
  playerId: PlayerId,
  spaceId: OwnableId,
): GameState {
  const ownership = state.ownership[spaceId]
  if (ownership.ownerId !== playerId || !ownership.mortgaged) {
    throw new Error('This space is not mortgaged by you')
  }

  const cost = unmortgageCost(spaceId)
  const player = state.players[playerId]
  if (player.money < cost) {
    throw new Error('Not enough money to lift the mortgage')
  }

  return {
    ...state,
    players: { ...state.players, [playerId]: { ...player, money: player.money - cost } },
    ownership: { ...state.ownership, [spaceId]: { ...ownership, mortgaged: false } },
  }
}

/** Gives up: transfers every owned space to the creditor (or back to the bank's unowned pool)
 * and drops out of the turn order, ending the game if only one player remains. */
export function declareBankruptcy(state: GameState): GameState {
  if (state.phase.type !== 'debt') {
    throw new Error('Not awaiting a debt payment')
  }
  const { debtorId, creditorId } = state.phase
  const debtor = state.players[debtorId]
  const owned = ownedBy(state, debtorId)

  // Any race preparations always return to the bank, win or lose — the same rule that sends
  // houses/hotels back to the supply when a Monopoly property changes hands via bankruptcy.
  const ownership = { ...state.ownership }
  for (const spaceId of owned) {
    ownership[spaceId] =
      creditorId === 'bank'
        ? { ownerId: null, mortgaged: false, raceLevel: 0 }
        : { ownerId: creditorId, mortgaged: ownership[spaceId].mortgaged, raceLevel: 0 }
  }

  const players = { ...state.players, [debtorId]: { ...debtor, money: 0, heldCards: [] } }
  const turnOrder = state.turnOrder.filter((id) => id !== debtorId)

  const { reason } = state.phase
  const elimination: Elimination = {
    playerId: debtorId,
    round: state.round,
    creditorId,
    reason,
    raceLevel: reason?.kind === 'rent' ? state.ownership[reason.spaceId as OwnableId].raceLevel : 0,
  }

  const next: GameState = recordWorth(
    {
      ...state,
      eliminations: [...(state.eliminations ?? []), elimination],
      players,
      ownership,
      turnOrder,
      fortune: {
        ...state.fortune,
        discardPile: [...state.fortune.discardPile, ...debtor.heldCards],
      },
    },
    debtorId,
  )

  if (turnOrder.length <= 1) {
    return { ...next, phase: { type: 'gameOver', winnerId: turnOrder[0] } }
  }
  return handOffTurn(next, state.turnOrder, debtorId)
}

/** The auction's result has been shown. The sale has already happened. */
export function acknowledgeAuction(state: GameState): GameState {
  return { ...state, lastAuction: null }
}

/** The payer confirms the rent, and only now does the money change hands. */
export function payRent(state: GameState): GameState {
  const { phase } = state
  if (phase.type !== 'rentDue') throw new Error('No rent is waiting to be paid')
  const { payment, resume } = phase
  const payer = state.players[payment.payerId]
  const owner = state.players[payment.ownerId]
  return {
    ...state,
    players: {
      ...state.players,
      [payer.id]: { ...payer, money: payer.money - payment.amount },
      [owner.id]: { ...owner, money: owner.money + payment.amount },
    },
    lastRent: payment,
    phase: resume,
  }
}

export function payFee(state: GameState): GameState {
  const { phase } = state
  if (phase.type !== 'feeDue') throw new Error('No fee is waiting to be paid')
  const payer = state.players[phase.playerId]
  return {
    ...state,
    players: { ...state.players, [payer.id]: { ...payer, money: payer.money - phase.amount } },
    phase: phase.resume,
  }
}

export function endTurn(state: GameState): GameState {
  if (state.phase.type !== 'awaitingEndTurn') {
    throw new Error('Not awaiting end of turn')
  }
  return handOffTurn(state, state.turnOrder, state.phase.playerId)
}
