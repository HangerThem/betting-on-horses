import type { PlayerId } from '@/game/gameState'

// Who may press what. Pure, so both modes can be tested without a browser.

export type ControllerMode = 'shared' | 'perPlayer'

/** Which controller slot sits on each seat. Null: the seat had one, and is waiting for it to come
 * back; until then, it's open to any input. Bots and seats with no controller aren't listed. */
export type Seats = Record<PlayerId, number | null>

export type PadRights = {
  mode: ControllerMode
  seats: Seats
  /** Who the game is waiting on, if anyone. */
  actingId: PlayerId | null
  actingIsBot: boolean
}

const holdsASeat = (seats: Seats, pad: number) => Object.values(seats).includes(pad)

/** Whether this controller may do game actions now. Inspecting and the menu are always allowed. */
export function canAct(pad: number, { mode, seats, actingId, actingIsBot }: PadRights): boolean {
  if (mode === 'shared' || actingId === null) return true
  // What's on screen during a bot's move, such as a sold sheet, is anybody's to acknowledge.
  if (actingIsBot) return true
  const owner = seats[actingId]
  if (owner !== undefined && owner !== null) return owner === pad
  return !holdsASeat(seats, pad)
}

/** The seat this press should claim: one waiting for its controller, by a controller with none. */
export function seatToReclaim(pad: number, rights: PadRights): PlayerId | null {
  const { mode, seats, actingId } = rights
  if (mode !== 'perPlayer' || actingId === null) return null
  if (seats[actingId] !== null || holdsASeat(seats, pad)) return null
  return actingId
}

/** The next open human seat for a controller joining in the lobby. */
export function nextOpenSeat(pad: number, seats: Seats, humanIds: readonly PlayerId[]) {
  if (holdsASeat(seats, pad)) return null
  return humanIds.find((id) => seats[id] === undefined || seats[id] === null) ?? null
}

/** A controller went away: its seat waits, open to anyone, instead of blocking the game. */
export function releasePad(seats: Seats, pad: number): Seats {
  return Object.fromEntries(
    Object.entries(seats).map(([id, holder]) => [id, holder === pad ? null : holder]),
  )
}

/** The mode to start in before anyone has chosen. */
export const defaultMode = (connected: number): ControllerMode =>
  connected > 1 ? 'perPlayer' : 'shared'
