import { financeCardMap } from '@/data/finance'
import { fortuneCardMap } from '@/data/fortune'
import { getSpace, type SpaceId } from '@/data/spaces'
import type { GameState, PlayerId } from '@/game/gameState'
import type { LogEvent } from '@/game/log'
import { useI18n } from '@/i18n/useI18n'
import { playerColor } from '@/ui/playerColors'
import { describeSide } from '@/ui/trade/tradeText'
import { LogEntry } from './LogEntry'

// Level 5 is the seasonal race; 1-4 are ordinary preparations.
const SEASONAL_LEVEL = 5

/** One table log event in the current language. */
export function LogLine({ event, state }: { event: LogEvent; state: GameState }) {
  const i18n = useI18n()
  const { t, text, money } = i18n
  const name = state.players[event.playerId].name
  const color = playerColor(state, event.playerId)
  const space = (id: SpaceId) => text(getSpace(id).name)
  const line = (children: string, amount?: number) => (
    <LogEntry color={color} amount={amount}>
      {children}
    </LogEntry>
  )
  const payee = (id: PlayerId | 'bank') => (id === 'bank' ? t('log.bank') : state.players[id].name)

  switch (event.type) {
    case 'passedStart':
      return line(t('log.passedStart', { name }), event.amount)
    case 'rolled': {
      const params = { name, dice: event.dice.join(' + '), space: space(event.spaceId) }
      if (event.doubles === 1) return line(t('log.rolledDoubles', params))
      if (event.doubles)
        return line(t('log.rolledDoublesAgain', { ...params, count: event.doubles }))
      return line(t(event.own ? 'log.rolledOwn' : 'log.rolled', params))
    }
    case 'servedTurn':
      return line(t('log.servedTurn', { name, dice: event.dice.join(' + ') }))
    case 'sentOff':
      return line(t('log.sentOff', { name, dice: event.dice.join(' + ') }))
    case 'card': {
      const card =
        event.deck === 'fortune'
          ? fortuneCardMap.get(event.cardId)
          : financeCardMap.get(event.cardId)
      const deck = space(event.deck === 'fortune' ? 'fortune-1' : 'finance-1')
      return line(t('log.card', { name, deck, card: text(card!.title) }), event.amount)
    }
    case 'moved':
      return line(t('log.moved', { name, space: space(event.spaceId) }))
    case 'disqualified':
      return line(t('log.disqualified', { name }))
    case 'doped':
      return line(t('log.doped', { name }))
    case 'cardPlayed':
      return line(t('log.cardPlayed', { name }))
    case 'paidRent':
    case 'paidFee': {
      const to = event.type === 'paidRent' ? state.players[event.toId].name : space(event.spaceId)
      return line(t('log.paid', { name, amount: money(event.amount), to }), -event.amount)
    }
    case 'owes':
      return line(t('log.owes', { name, amount: money(event.amount), to: payee(event.toId) }))
    case 'debtPaid':
      return line(t('log.debtPaid', { name, to: payee(event.toId) }), -event.amount)
    case 'bought':
    case 'auctionWon':
      return line(t(`log.${event.type}`, { name, space: space(event.spaceId) }), -event.amount)
    case 'bid':
      return line(t('log.bid', { name, amount: money(event.amount), space: space(event.spaceId) }))
    case 'declined':
    case 'auctionUnsold':
      return line(t(`log.${event.type}`, { name, space: space(event.spaceId) }))
    case 'mortgaged':
    case 'preparationSold':
      return line(t(`log.${event.type}`, { name, space: space(event.spaceId) }), event.amount)
    case 'lifted':
      return line(t('log.lifted', { name, space: space(event.spaceId) }), -event.amount)
    case 'prepared':
      return line(
        event.level === SEASONAL_LEVEL
          ? t('log.preparedSeasonal', { name, space: space(event.spaceId) })
          : t('log.prepared', { name, space: space(event.spaceId), level: event.level }),
        -event.amount,
      )
    case 'tradeOffered':
    case 'tradeCountered':
      return line(
        t(`log.${event.type}`, {
          name,
          other: state.players[event.offer.toId].name,
          give: describeSide(event.offer.give, i18n),
          receive: describeSide(event.offer.receive, i18n),
        }),
      )
    case 'tradeAccepted':
    case 'tradeDeclined':
      return line(t(`log.${event.type}`, { name, other: state.players[event.offer.fromId].name }))
    case 'raiseUndone':
      return line(t('log.raiseUndone', { name, space: space(event.spaceId) }), -event.amount)
    case 'skippedTurn':
      return line(t('log.skippedTurn', { name, left: event.left }))
    case 'bankrupt':
      return line(t('log.bankrupt', { name, to: payee(event.toId) }))
    case 'won':
      return line(t('log.won', { name }))
  }
}
