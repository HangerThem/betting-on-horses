import type { LogEvent } from '@/game/log'
import { fortuneCardMap } from '@/data/fortune'

/** Where a flight starts or ends: a player's balance, the table's centre, or the held cards. */
export type FlightEnd = { player: string } | 'table' | 'held'

export interface Flight {
  from: FlightEnd
  to: FlightEnd
  kind: 'money' | 'card'
}

const payee = (id: string): FlightEnd => (id === 'bank' ? 'table' : { player: id })

/** What, if anything, should visibly travel for a line of the table log. */
export function flightFor(event: LogEvent): Flight | null {
  const player = { player: event.playerId }
  switch (event.type) {
    case 'paidRent':
      return { from: player, to: { player: event.toId }, kind: 'money' }
    case 'paidFee':
    case 'bought':
    case 'auctionWon':
    case 'lifted':
      return { from: player, to: 'table', kind: 'money' }
    case 'debtPaid':
      return { from: player, to: payee(event.toId), kind: 'money' }
    case 'passedStart':
    case 'mortgaged':
    case 'preparationSold':
      return { from: 'table', to: player, kind: 'money' }
    case 'card':
      if (event.deck === 'fortune' && fortuneCardMap.get(event.cardId)?.keep) {
        return { from: 'table', to: 'held', kind: 'card' }
      }
      if (event.amount === 0) return null
      return event.amount > 0
        ? { from: 'table', to: player, kind: 'money' }
        : { from: player, to: 'table', kind: 'money' }
    default:
      return null
  }
}
