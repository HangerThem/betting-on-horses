import { playerColorMap } from '@/data/playerColors'
import type { GameState, PlayerId } from '@/game/gameState'

export function playerColor(state: GameState, playerId: PlayerId): string {
  return playerColorMap.get(state.players[playerId].color)!.hex
}
