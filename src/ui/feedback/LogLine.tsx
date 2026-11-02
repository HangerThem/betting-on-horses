import { financeCardMap } from '@/data/finance'
import { fortuneCardMap } from '@/data/fortune'
import { getSpace, type SpaceId } from '@/data/spaces'
import type { GameState } from '@/game/gameState'
import type { LogEvent } from '@/game/log'
import { useI18n } from '@/i18n/useI18n'
import { playerColor } from '@/ui/playerColors'
import { LogEntry } from './LogEntry'

/** One table log event in the current language. */
export function LogLine({ event, state }: { event: LogEvent; state: GameState }) {
  const { t, text, money } = useI18n()
  const name = state.players[event.playerId].name
  const color = playerColor(state, event.playerId)
  const space = (id: SpaceId) => text(getSpace(id).name)

  switch (event.type) {
    case 'landed':
      return (
        <LogEntry color={color}>{t('log.landed', { name, space: space(event.spaceId) })}</LogEntry>
      )
    case 'card': {
      const card =
        event.deck === 'fortune'
          ? fortuneCardMap.get(event.cardId)
          : financeCardMap.get(event.cardId)
      return <LogEntry color={color}>{t('log.card', { name, card: text(card!.title) })}</LogEntry>
    }
    case 'charged':
      return (
        <LogEntry color={color} amount={event.amount}>
          {t('log.charged', { name })}
        </LogEntry>
      )
    case 'owes':
      return (
        <LogEntry color={color}>{t('log.owes', { name, amount: money(event.amount) })}</LogEntry>
      )
    case 'bought':
      return (
        <LogEntry color={color} amount={-event.amount}>
          {t('log.bought', { name, space: space(event.spaceId) })}
        </LogEntry>
      )
    case 'auctionWon':
      return (
        <LogEntry color={color} amount={-event.amount}>
          {t('log.auctionWon', { name, space: space(event.spaceId) })}
        </LogEntry>
      )
    case 'debtPaid':
      return (
        <LogEntry color={color} amount={-event.amount}>
          {t('log.debtPaid', { name })}
        </LogEntry>
      )
    case 'declined':
    case 'mortgaged':
    case 'lifted':
    case 'prepared':
    case 'preparationSold':
      return (
        <LogEntry color={color}>
          {t(`log.${event.type}`, { name, space: space(event.spaceId) })}
        </LogEntry>
      )
    case 'tradeOffered':
      return (
        <LogEntry color={color}>
          {t('log.tradeOffered', { name, other: state.players[event.toId].name })}
        </LogEntry>
      )
    case 'tradeAccepted':
    case 'tradeDeclined':
      return (
        <LogEntry color={color}>
          {t(`log.${event.type}`, { name, other: state.players[event.fromId].name })}
        </LogEntry>
      )
    case 'bankrupt':
    case 'won':
      return <LogEntry color={color}>{t(`log.${event.type}`, { name })}</LogEntry>
  }
}
