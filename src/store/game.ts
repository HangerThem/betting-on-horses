import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { HorseId } from '@/data/horses'
import type { PlayerColorId } from '@/data/playerColors'
import {
  applyDrawnCard,
  acknowledgeAuction,
  payFee,
  payRent,
  buySpace,
  collectStartBonus,
  declareBankruptcy,
  declinePurchase,
  endTurn,
  landToken,
  mortgageSpace,
  newGame,
  passAuction,
  payDebt,
  placeBid,
  rollDice,
  unmortgageSpace,
  playHeldCard,
  DEFAULT_RULES_CONFIG,
} from '@/game/engine'
import type {
  GameState,
  NewGameInput,
  OwnableId,
  PlayerId,
  RaisedCash,
  RulesConfig,
  TradeOffer,
} from '@/game/gameState'
import { applyBotCommand, type BotCommand } from '@/game/bot'
import { raiseByMortgaging, raiseBySelling, undoRaise } from '@/game/debt'
import { describeTransition, type LogEvent } from '@/game/log'
import { prepareForRace, prepareForSeasonalRace, sellRacePreparation } from '@/game/race'
import {
  acceptTrade,
  acknowledgeTrade,
  counterTrade,
  declineTrade,
  proposeTrade,
} from '@/game/trade'

// The colours v0 gave each seat, in seat order.
const V0_SEAT_COLORS: PlayerColorId[] = ['pink', 'red', 'blue', 'teal', 'orange', 'purple']

const MAX_LOG_ENTRIES = 50

interface GameStore {
  state: GameState | null
  /** The latest moves, oldest first. */
  log: (LogEvent & { id: number })[]
  newGame: (players: NewGameInput['players'], config?: RulesConfig, seed?: number) => void
  reset: () => void
  /** Rolls with dice drawn from the game's seeded RNG (see `nextDice` to preview them). */
  rollDice: () => void
  buySpace: (playerId: PlayerId) => void
  declinePurchase: () => void
  placeBid: (playerId: PlayerId, amount: number) => void
  passAuction: (playerId: PlayerId) => void
  payDebt: () => void
  declareBankruptcy: () => void
  mortgageSpace: (playerId: PlayerId, spaceId: OwnableId) => void
  unmortgageSpace: (playerId: PlayerId, spaceId: OwnableId) => void
  prepareForRace: (playerId: PlayerId, horseId: HorseId) => void
  prepareForSeasonalRace: (playerId: PlayerId, horseId: HorseId) => void
  sellRacePreparation: (playerId: PlayerId, horseId: HorseId) => void
  playHeldCard: (playerId: PlayerId) => void
  proposeTrade: (offer: TradeOffer) => void
  counterTrade: (offer: TradeOffer) => void
  acceptTrade: () => void
  declineTrade: () => void
  endTurn: () => void
  /** Plays out the drawn card, now it's been dismissed. */
  applyDrawnCard: () => void
  payRent: () => void
  payFee: () => void
  acknowledgeAuction: () => void
  acknowledgeTrade: () => void
  /** The moving token is crossing Start. Safe to call more than once. */
  collectStartBonus: () => void
  /** The moving token has arrived. Safe to call more than once. */
  landToken: () => void
  raiseBySelling: (horseId: HorseId) => void
  raiseByMortgaging: (spaceId: OwnableId) => void
  undoRaise: (step: RaisedCash) => void
  /** Plays a bot's move. Bot rolls go through the dice instead, as a person's do. */
  playBotCommand: (command: BotCommand) => void
}

function requireState(state: GameState | null): GameState {
  if (!state) {
    throw new Error('No game in progress — call newGame first')
  }
  return state
}

/**
 * Thin zustand wrapper around the pure reducer in `@/game`: every action here just calls the
 * matching engine/race function on the current state and stores the result. All the rules
 * live in `game/`, which stays framework-free and unit-testable on its own.
 */
export const useGame = create<GameStore>()(
  persist(
    (set, get) => {
      // Every move goes through here: it advances the game and notes what happened.
      const play = (move: (state: GameState) => GameState) => {
        const { state, log } = get()
        const prev = requireState(state)
        const next = move(prev)
        const events = describeTransition(prev, next)
        const first = (log.at(-1)?.id ?? 0) + 1
        const numbered = events.map((event, i) => Object.assign(event, { id: first + i }))
        set({ state: next, log: [...log, ...numbered].slice(-MAX_LOG_ENTRIES) })
      }

      return {
        state: null,
        log: [],
        newGame: (
          players,
          config = DEFAULT_RULES_CONFIG,
          seed = Math.floor(Math.random() * 2 ** 32),
        ) => set({ state: newGame(seed, players, config), log: [] }),
        reset: () => set({ state: null, log: [] }),
        rollDice: () => play(rollDice),
        buySpace: (playerId) => play((s) => buySpace(s, playerId)),
        declinePurchase: () => play(declinePurchase),
        placeBid: (playerId, amount) => play((s) => placeBid(s, playerId, amount)),
        passAuction: (playerId) => play((s) => passAuction(s, playerId)),
        payDebt: () => play(payDebt),
        declareBankruptcy: () => play(declareBankruptcy),
        mortgageSpace: (playerId, spaceId) => play((s) => mortgageSpace(s, playerId, spaceId)),
        unmortgageSpace: (playerId, spaceId) => play((s) => unmortgageSpace(s, playerId, spaceId)),
        prepareForRace: (playerId, horseId) => play((s) => prepareForRace(s, playerId, horseId)),
        prepareForSeasonalRace: (playerId, horseId) =>
          play((s) => prepareForSeasonalRace(s, playerId, horseId)),
        sellRacePreparation: (playerId, horseId) =>
          play((s) => sellRacePreparation(s, playerId, horseId)),
        playHeldCard: (playerId) => play((s) => playHeldCard(s, playerId)),
        proposeTrade: (offer) => play((s) => proposeTrade(s, offer)),
        counterTrade: (offer) => play((s) => counterTrade(s, offer)),
        acceptTrade: () => play(acceptTrade),
        declineTrade: () => play(declineTrade),
        endTurn: () => play(endTurn),
        applyDrawnCard: () => play(applyDrawnCard),
        payRent: () => play(payRent),
        payFee: () => play(payFee),
        acknowledgeAuction: () => play(acknowledgeAuction),
        acknowledgeTrade: () => play(acknowledgeTrade),
        collectStartBonus: () => {
          const phase = get().state?.phase
          if (phase?.type === 'moving' && phase.startBonus > 0) play(collectStartBonus)
        },
        landToken: () => {
          if (get().state?.phase.type === 'moving') play(landToken)
        },
        raiseBySelling: (horseId) => play((s) => raiseBySelling(s, horseId)),
        raiseByMortgaging: (spaceId) => play((s) => raiseByMortgaging(s, spaceId)),
        undoRaise: (step) => play((s) => undoRaise(s, step)),
        playBotCommand: (command) => play((s) => applyBotCommand(s, command)),
      }
    },
    {
      name: 'game',
      version: 5,
      // v0 saves have no player colours (they came from seat order): give each player the
      // colour their seat used to show, so a continued game looks the same as before.
      migrate: (persisted, version) => {
        const saved = persisted as { state: GameState | null }
        if (version < 1 && saved.state) {
          const ids = Object.keys(saved.state.players)
          ids.forEach((id, i) => {
            saved.state!.players[id].color ??= V0_SEAT_COLORS[i % V0_SEAT_COLORS.length]
          })
        }
        // v1 saves predate bots: every seat in them was played by hand.
        if (version < 2 && saved.state) {
          for (const player of Object.values(saved.state.players)) {
            player.isBot ??= false
          }
        }
        // v4 saves don't list the turn's rolls.
        if (version < 5 && saved.state) saved.state.turnRolls ??= []
        // v3 saves kept one offer round per player; each recipient has its own memory now.
        if (version < 4 && saved.state) {
          for (const player of Object.values(saved.state.players)) player.offers ??= {}
        }
        // v2 log lines have an older shape, and the log is only a record: start it afresh.
        if (version < 3) (saved as { log?: unknown[] }).log = []
        return saved as GameStore
      },
    },
  ),
)
