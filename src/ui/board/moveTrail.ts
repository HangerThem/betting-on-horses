import { board } from '@/data/board'
import { getSpace } from '@/data/spaces'
import { ownableBuyPrice, rentQuote, sentOffForDoubles } from '@/game/engine'
import type { GameState, OwnableId, PlayerId } from '@/game/gameState'
import type { MessageKey } from '@/i18n/messages/en'
import type { MessageParams } from '@/i18n/translate'

/** What the board lights up for a move: the way there and where it stops. */
export interface MoveTrail {
  playerId: PlayerId
  /** Tiles passed on the way, not counting where the token stands or where it stops. */
  path: number[]
  destination: number
  /** A faded token here: where it stops, or where a roll would have gone. */
  ghost: number
  /** Tiles that stay lit while the rest of the board dims. */
  lit: Set<number>
  /** What happens there. */
  note: LandingNote
}

export interface LandingNote {
  key: MessageKey
  params?: MessageParams
  /** Amounts in `params` to format as money. */
  money?: Record<string, number>
}

/** What landing on a space will mean for this player, in a line. */
export function landingNote(state: GameState, playerId: PlayerId, index: number): LandingNote {
  const spaceId = board[index]
  const space = getSpace(spaceId)
  switch (space.type) {
    case 'horse':
    case 'coach':
    case 'utility': {
      const { ownerId, mortgaged } = state.ownership[spaceId as OwnableId]
      if (!ownerId) {
        return { key: 'landing.free', money: { price: ownableBuyPrice(spaceId as OwnableId) } }
      }
      if (ownerId === playerId) return { key: 'landing.own' }
      const name = state.players[ownerId].name
      if (mortgaged) return { key: 'landing.mortgaged', params: { name } }
      const quote = rentQuote(state, spaceId as OwnableId)
      return quote.type === 'flat'
        ? { key: 'landing.rent', params: { name }, money: { rent: quote.amount } }
        : { key: 'landing.rentDice', params: { name, multiplier: quote.multiplier } }
    }
    case 'finance':
    case 'fortune':
      return { key: 'landing.card' }
    case 'veterinary':
      return { key: 'landing.fee', money: { fee: space.price } }
    case 'doping':
      return { key: 'landing.doping' }
    case 'disqualification':
      return { key: 'landing.visit' }
    case 'start':
      return { key: 'landing.start' }
    default:
      return { key: 'landing.nothing' }
  }
}

/** The move the board should show right now, from the tiles the tokens are shown on. Nothing when
 * no one is on their way. */
export function moveTrail(state: GameState, positions: Record<PlayerId, number>): MoveTrail | null {
  const { phase } = state
  if (sentOffForDoubles(state) && phase.type === 'awaitingEndTurn') {
    const destination = board.indexOf('disqualification')
    const ghost = board.indexOf(state.turnRolls.at(-1)!.spaceId)
    return {
      playerId: phase.playerId,
      path: [],
      destination,
      ghost,
      lit: new Set([destination, ghost]),
      note: { key: 'landing.sentOff' },
    }
  }

  if (phase.type !== 'moving') return null
  const { playerId } = phase
  const destination = state.players[playerId].position
  const from = positions[playerId] ?? destination
  const forward = (destination - from + board.length) % board.length
  const step = forward <= board.length - forward ? 1 : -1
  const distance = step === 1 ? forward : board.length - forward

  const path: number[] = []
  for (let i = 1; i < distance; i++) {
    path.push((from + step * i + board.length) % board.length)
  }
  return {
    playerId,
    path,
    destination,
    ghost: destination,
    lit: new Set([from, ...path, destination]),
    note: landingNote(state, playerId, destination),
  }
}
