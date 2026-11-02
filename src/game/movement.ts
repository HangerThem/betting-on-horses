import { board } from '@/data/board'
import type { GameState, PlayerId } from './gameState'

const START_INDEX = board.indexOf('start')

export interface MoveOutcome {
  state: GameState
  position: number
  passedStart: boolean
}

/**
 * Moves a player by a signed step count around the circular board, collecting
 * `config.passStartBonus` whenever the path lands on or crosses index 0 — unless `passStart`
 * is 'skip'. Works for both forward dice rolls and the signed moves fortune cards produce.
 */
export function movePlayerBy(
  state: GameState,
  playerId: PlayerId,
  steps: number,
  passStart?: 'collect' | 'skip',
): MoveOutcome {
  const boardLength = board.length
  const player = state.players[playerId]
  const raw = player.position + steps
  const position = ((raw % boardLength) + boardLength) % boardLength
  const crossedOrLanded = position === START_INDEX || raw >= boardLength || raw < 0
  const passedStart = steps !== 0 && passStart !== 'skip' && crossedOrLanded

  const money = player.money + (passedStart ? state.config.passStartBonus : 0)

  return {
    state: {
      ...state,
      players: { ...state.players, [playerId]: { ...player, position, money } },
    },
    position,
    passedStart,
  }
}
