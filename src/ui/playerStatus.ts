import { financeCardMap } from '@/data/finance'
import { fortuneCardMap } from '@/data/fortune'
import { getSpace, type SpaceId } from '@/data/spaces'
import {
  cardToShow,
  doublesThisTurn,
  MAX_DISQUALIFICATION_TURNS,
  sentOffForDoubles,
} from '@/game/engine'
import { activePlayerId, type GameState, type PlayerId } from '@/game/gameState'
import type { Text } from '@/i18n/text'
import type { MessageKey } from '@/i18n/messages/en'
import type { MessageParams } from '@/i18n/translate'
import type { StatusTone } from '@/ui/feedback/StatusPill'

export interface PlayerStatus {
  tone: StatusTone
  key: MessageKey
  params?: MessageParams
  /** Spaces and cards to put in `params` in the reader's language. */
  texts?: Record<string, Text>
}

const spaceName = (spaceId: string) => getSpace(spaceId as SpaceId).name

/** The one thing a player's row says they're doing right now, the most pressing first: the kit
 * allows a row a single status. */
export function playerStatus(state: GameState, id: PlayerId): PlayerStatus | null {
  const { phase } = state
  const player = state.players[id]
  const active = activePlayerId(phase) === id

  const out = (state.eliminations ?? []).find((entry) => entry.playerId === id)
  if (out) return { tone: 'muted', key: 'players.out', params: { round: out.round } }
  if (!state.turnOrder.includes(id)) return { tone: 'muted', key: 'players.outPlain' }

  if (phase.type === 'debt' && phase.debtorId === id) {
    return phase.creditorId === 'bank'
      ? { tone: 'warning', key: 'players.owesBank', params: { amount: phase.amount } }
      : {
          tone: 'warning',
          key: 'players.owes',
          params: { amount: phase.amount, name: state.players[phase.creditorId].name },
        }
  }

  if (active && sentOffForDoubles(state)) {
    return { tone: 'danger', key: 'players.threeDoubles' }
  }

  if (player.disqualified) {
    return {
      tone: 'danger',
      key: 'players.disqualified',
      params: { turn: player.disqualified.turnsServed + 1, max: MAX_DISQUALIFICATION_TURNS },
    }
  }

  const drawn = cardToShow(state)
  if (drawn?.playerId === id) {
    const card =
      drawn.type === 'fortune'
        ? fortuneCardMap.get(drawn.cardId)!
        : financeCardMap.get(drawn.cardId)!
    return { tone: 'neutral', key: 'players.drew', texts: { card: card.title } }
  }

  if (phase.type === 'awaitingPurchase' && active) {
    return { tone: 'neutral', key: 'players.deciding', texts: { space: spaceName(phase.spaceId) } }
  }

  const sold = state.lastAuction
  if (sold) {
    const texts = { space: spaceName(sold.spaceId) }
    if (sold.winnerId === id) {
      return { tone: 'neutral', key: 'players.won', params: { amount: sold.amount }, texts }
    }
    if (active) return { tone: 'neutral', key: 'players.declined', texts }
  }

  if (phase.type === 'auction') {
    if (phase.currentBidderId === id) return { tone: 'neutral', key: 'players.bidding' }
    if (phase.resume.playerId === id) {
      return {
        tone: 'neutral',
        key: 'players.declined',
        texts: { space: spaceName(phase.spaceId) },
      }
    }
  }

  if (phase.type === 'trade' && phase.offer.toId === id) {
    return { tone: 'neutral', key: 'players.answering' }
  }

  if (phase.type === 'moving' && phase.playerId === id && !phase.byCard) {
    const doubles = doublesThisTurn(state)
    if (doubles >= 2) return { tone: 'warning', key: 'players.doublesCareful', params: { doubles } }
    if (doubles === 1) return { tone: 'neutral', key: 'players.doublesAgain' }
    return {
      tone: 'neutral',
      key: 'players.moving',
      params: { dice: (state.lastRoll ?? []).join(' + ') },
    }
  }

  if (phase.type === 'rentDue' && phase.payment.payerId === id) {
    return { tone: 'neutral', key: 'players.rentDue', params: { amount: phase.payment.amount } }
  }

  if (phase.type === 'feeDue' && phase.playerId === id) {
    return { tone: 'neutral', key: 'players.feeDue', params: { amount: phase.amount } }
  }

  const rent = state.lastRent
  if (rent?.payerId === id) {
    return { tone: 'neutral', key: 'players.paidRent', params: { amount: rent.amount } }
  }
  if (rent?.ownerId === id) {
    return { tone: 'neutral', key: 'players.receivedRent', params: { amount: rent.amount } }
  }

  if (active && player.isBot) return { tone: 'muted', key: 'players.thinking' }
  if (player.skipTurns > 0) {
    return { tone: 'warning', key: 'players.skipTurns', params: { turns: player.skipTurns } }
  }
  if (active && phase.type === 'awaitingRoll') return { tone: 'neutral', key: 'players.rolling' }
  return null
}

/** Rows that get the seat-coloured ring: whoever the game is waiting on, and whoever the moment
 * in the board's centre is also about. */
export function isRowLit(state: GameState, id: PlayerId): boolean {
  const { phase } = state
  if (activePlayerId(phase) === id) return true
  if (phase.type === 'auction' && phase.resume.playerId === id) return true
  return state.lastAuction?.winnerId === id
}
