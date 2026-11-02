import {
  decideAssetToLiquidate,
  decideBid,
  decidePurchase,
  decideRacePreparation,
  decideTrade,
} from './bot'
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
  playHeldCard,
} from './engine'
import type { GamePhase, PlayerId, RulesConfig } from './gameState'
import { prepareForRace, prepareForSeasonalRace, sellRacePreparation } from './race'
import { acceptTrade, declineTrade } from './trade'

export interface SimulationOptions {
  seed: number
  playerCount: number
  config?: RulesConfig
  /** Safety valve: a game that hasn't finished within this many steps is reported as stuck,
   * instead of looping forever. One "step" is one dispatched engine action (roll, buy/decline,
   * one bid/pass, one debt move, one end-turn). */
  maxSteps?: number
}

export interface SimulationError {
  message: string
  step: number
  phase: GamePhase
}

export interface SimulationResult {
  seed: number
  playerCount: number
  completed: boolean
  steps: number
  turnsEnded: number
  bankruptcies: number
  winnerId: PlayerId | null
  finalMoney: Record<PlayerId, number>
  error: SimulationError | null
}

const DEFAULT_MAX_STEPS = 20000

/**
 * Plays a full game to completion using the bot policy from `./bot`, driving the real
 * engine/race reducer with no UI involved. Used to stress-test the rules (does every game
 * terminate? does anything throw?) and to gather balance stats (game length, win rate by
 * starting position) across many seeds.
 */
export function simulateGame(options: SimulationOptions): SimulationResult {
  const { seed, playerCount, config, maxSteps = DEFAULT_MAX_STEPS } = options
  const players = Array.from({ length: playerCount }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Bot ${i + 1}`,
  }))

  let state = newGame(seed, players, config)
  let steps = 0
  let turnsEnded = 0
  let bankruptcies = 0
  let error: SimulationError | null = null

  try {
    while (state.phase.type !== 'gameOver' && steps < maxSteps) {
      steps++
      const phase = state.phase

      switch (phase.type) {
        case 'lobby':
          throw new Error('newGame should never leave the game in lobby')

        case 'awaitingRoll': {
          const player = state.players[phase.playerId]
          if (player.disqualified && player.heldCards.includes('cancel-disqualification')) {
            state = playHeldCard(state, phase.playerId)
            break
          }
          state = rollDice(state)
          break
        }

        case 'awaitingPurchase': {
          state = decidePurchase(state, phase.playerId, phase.spaceId)
            ? buySpace(state, phase.playerId)
            : declinePurchase(state)
          break
        }

        case 'auction': {
          const decision = decideBid(
            state,
            phase.currentBidderId,
            phase.spaceId,
            phase.highBid,
            phase.highBidderId,
          )
          state =
            decision.action === 'bid'
              ? placeBid(state, phase.currentBidderId, decision.amount)
              : passAuction(state, phase.currentBidderId)
          break
        }

        case 'debt': {
          const debtor = state.players[phase.debtorId]
          if (debtor.money >= phase.amount) {
            state = payDebt(state)
            break
          }
          const liquidation = decideAssetToLiquidate(state, phase.debtorId)
          if (!liquidation) {
            state = declareBankruptcy(state)
            bankruptcies++
            break
          }
          state =
            liquidation.type === 'sellRacePreparation'
              ? sellRacePreparation(state, phase.debtorId, liquidation.horseId)
              : mortgageSpace(state, phase.debtorId, liquidation.spaceId)
          break
        }

        // Bots never propose trades, but answer any they're offered.
        case 'trade': {
          state = decideTrade(state, phase.offer) ? acceptTrade(state) : declineTrade(state)
          break
        }

        case 'awaitingEndTurn': {
          const preparation = decideRacePreparation(state, phase.playerId)
          if (preparation) {
            state =
              preparation.type === 'prepare'
                ? prepareForRace(state, phase.playerId, preparation.horseId)
                : prepareForSeasonalRace(state, phase.playerId, preparation.horseId)
            break
          }
          state = endTurn(state)
          turnsEnded++
          break
        }
      }
    }
  } catch (err) {
    error = {
      message: err instanceof Error ? err.message : String(err),
      step: steps,
      phase: state.phase,
    }
  }

  return {
    seed,
    playerCount,
    completed: state.phase.type === 'gameOver',
    steps,
    turnsEnded,
    bankruptcies,
    winnerId: state.phase.type === 'gameOver' ? state.phase.winnerId : null,
    finalMoney: Object.fromEntries(Object.values(state.players).map((p) => [p.id, p.money])),
    error,
  }
}
