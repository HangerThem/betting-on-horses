import { horseMap, type HorseId } from '@/data/horses'
import { mortgageValue } from './engine'
import { ownedBy, type GameState, type PlayerId, type RaceLevel } from './gameState'
import { preparationRefund } from './race'

/** All the cash a player could raise right now: every preparation sold back, then every space
 * mortgaged. */
export function raisableCash(state: GameState, playerId: PlayerId): number {
  return ownedBy(state, playerId).reduce((total, spaceId) => {
    const { mortgaged, raceLevel } = state.ownership[spaceId]
    if (mortgaged) return total

    let preparations = 0
    if (horseMap.has(spaceId as HorseId)) {
      for (let level = raceLevel; level > 0; level--) {
        preparations += preparationRefund(spaceId as HorseId, level as RaceLevel)
      }
    }
    return total + preparations + mortgageValue(spaceId)
  }, 0)
}
