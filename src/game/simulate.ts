import { applyBotCommand, decideBotCommand } from './bot'
import { newGame } from './engine'
import type { GamePhase, PlayerId, RulesConfig } from './gameState'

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
    isBot: true,
  }))

  let state = newGame(seed, players, config)
  let steps = 0
  let turnsEnded = 0
  let bankruptcies = 0
  let error: SimulationError | null = null

  try {
    while (state.phase.type !== 'gameOver' && steps < maxSteps) {
      steps++
      const command = decideBotCommand(state)
      if (!command) throw new Error(`No bot move in phase ${state.phase.type}`)
      state = applyBotCommand(state, command)
      if (command.type === 'endTurn') turnsEnded++
      if (command.type === 'bankrupt') bankruptcies++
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
