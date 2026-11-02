import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { HorseId } from '@/data/horses'
import type { PlayerColorId } from '@/data/playerColors'
import {
  buySpace,
  declareBankruptcy,
  declinePurchase,
  endTurn,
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
  RulesConfig,
  TradeOffer,
} from '@/game/gameState'
import { prepareForRace, prepareForSeasonalRace, sellRacePreparation } from '@/game/race'
import { acceptTrade, declineTrade, proposeTrade } from '@/game/trade'

// The colours v0 gave each seat, in seat order.
const V0_SEAT_COLORS: PlayerColorId[] = ['pink', 'red', 'blue', 'teal', 'orange', 'purple']

interface GameStore {
  state: GameState | null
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
  acceptTrade: () => void
  declineTrade: () => void
  endTurn: () => void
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
    (set, get) => ({
      state: null,
      newGame: (
        players,
        config = DEFAULT_RULES_CONFIG,
        seed = Math.floor(Math.random() * 2 ** 32),
      ) => set({ state: newGame(seed, players, config) }),
      reset: () => set({ state: null }),
      rollDice: () => set({ state: rollDice(requireState(get().state)) }),
      buySpace: (playerId) => set({ state: buySpace(requireState(get().state), playerId) }),
      declinePurchase: () => set({ state: declinePurchase(requireState(get().state)) }),
      placeBid: (playerId, amount) =>
        set({ state: placeBid(requireState(get().state), playerId, amount) }),
      passAuction: (playerId) => set({ state: passAuction(requireState(get().state), playerId) }),
      payDebt: () => set({ state: payDebt(requireState(get().state)) }),
      declareBankruptcy: () => set({ state: declareBankruptcy(requireState(get().state)) }),
      mortgageSpace: (playerId, spaceId) =>
        set({ state: mortgageSpace(requireState(get().state), playerId, spaceId) }),
      unmortgageSpace: (playerId, spaceId) =>
        set({ state: unmortgageSpace(requireState(get().state), playerId, spaceId) }),
      prepareForRace: (playerId, horseId) =>
        set({ state: prepareForRace(requireState(get().state), playerId, horseId) }),
      prepareForSeasonalRace: (playerId, horseId) =>
        set({ state: prepareForSeasonalRace(requireState(get().state), playerId, horseId) }),
      sellRacePreparation: (playerId, horseId) =>
        set({ state: sellRacePreparation(requireState(get().state), playerId, horseId) }),
      playHeldCard: (playerId) => set({ state: playHeldCard(requireState(get().state), playerId) }),
      proposeTrade: (offer) => set({ state: proposeTrade(requireState(get().state), offer) }),
      acceptTrade: () => set({ state: acceptTrade(requireState(get().state)) }),
      declineTrade: () => set({ state: declineTrade(requireState(get().state)) }),
      endTurn: () => set({ state: endTurn(requireState(get().state)) }),
    }),
    {
      name: 'game',
      version: 2,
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
            player.lastTradeRound ??= null
          }
        }
        return saved as GameStore
      },
    },
  ),
)
