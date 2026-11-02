import { fortuneCardMap } from '@/data/fortune'
import { getSpace, type SpaceId } from '@/data/spaces'
import type { GameState, PlayerId, TradeSide } from '@/game/gameState'
import type { useI18n } from '@/i18n/useI18n'

type I18n = ReturnType<typeof useI18n>

/** One side of a trade in a line: "Kostrava, Neklan + 800", or "nothing". */
export function describeSide(side: TradeSide, { t, text, money }: I18n): string {
  const items = [
    ...side.spaceIds.map((id) => text(getSpace(id as SpaceId).name)),
    ...side.cards.map((id) => text(fortuneCardMap.get(id)!.title)),
  ]
  const cash = side.money > 0 ? money(side.money) : null
  if (items.length === 0) return cash ?? t('trade.nothing')
  return cash ? `${items.join(', ')} + ${cash}` : items.join(', ')
}

/** Face value of one side: spaces at their buy price plus cash. Cards don't count. */
export function sideFaceValue(side: TradeSide): number {
  return side.spaceIds.reduce((sum, id) => {
    const space = getSpace(id as SpaceId)
    return sum + ('buyPrice' in space ? space.buyPrice : 0)
  }, side.money)
}

/** The person who may propose a trade right now, if anyone: the current player, before
 * rolling or before ending their turn. Bots make their own offers. */
export function tradingPlayerId(state: GameState): PlayerId | null {
  const { phase } = state
  if (phase.type !== 'awaitingRoll' && phase.type !== 'awaitingEndTurn') return null
  return state.players[phase.playerId].isBot ? null : phase.playerId
}
