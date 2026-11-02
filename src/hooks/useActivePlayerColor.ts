import { useGame } from '@/store/game'
import { activePlayerId } from '@/game/gameState'
import { playerColor } from '@/ui/playerColors'

export function useActivePlayerColor(): string | null {
  return useGame((s) => {
    const id = s.state && activePlayerId(s.state.phase)
    return id ? playerColor(s.state!, id) : null
  })
}
