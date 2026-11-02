import { horseMap, horses, type HorseId } from '@/data/horses'
import { stableMap } from '@/data/stables'
import type { GameState, OwnableId, PlayerId } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'

/** "Orange stable · 1 of 2, Fantôme still free": where a horse leaves its owner's stable. Null for
 * spaces that aren't horses. */
export function useStableProgress() {
  const { t, text } = useI18n()
  return (state: GameState, playerId: PlayerId, spaceId: OwnableId): string | null => {
    const horse = horseMap.get(spaceId as HorseId)
    if (!horse) return null
    const stable = text(stableMap.get(horse.stableId)!.name)
    const members = horses.filter((other) => other.stableId === horse.stableId)
    const count = members.filter((m) => state.ownership[m.id].ownerId === playerId).length
    if (count === members.length) return t('progress.complete', { stable })
    const free = members.filter((m) => state.ownership[m.id].ownerId === null)
    const params = { stable, count, total: members.length }
    return free.length > 0
      ? t('progress.free', { ...params, free: free.map((m) => text(m.name)).join(', ') })
      : t('progress.taken', params)
  }
}
