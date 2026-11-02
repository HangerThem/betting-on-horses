import { describe, expect, it } from 'vitest'
import {
  canAct,
  defaultMode,
  nextOpenSeat,
  releasePad,
  seatToReclaim,
  type PadRights,
} from './seats'

const rights = (over: Partial<PadRights> = {}): PadRights => ({
  mode: 'perPlayer',
  seats: { p1: 0, p2: 1 },
  actingId: 'p1',
  actingIsBot: false,
  ...over,
})

describe('canAct', () => {
  it('lets any controller act when sharing', () => {
    expect(canAct(3, rights({ mode: 'shared' }))).toBe(true)
  })

  it('only lets the acting seat act, one per player', () => {
    expect(canAct(0, rights())).toBe(true)
    expect(canAct(1, rights())).toBe(false)
  })

  it('follows the acting player out of turn, as in an auction', () => {
    expect(canAct(1, rights({ actingId: 'p2' }))).toBe(true)
    expect(canAct(0, rights({ actingId: 'p2' }))).toBe(false)
  })

  it('leaves a seat without a controller to any unassigned controller', () => {
    const open = rights({ actingId: 'p3' })
    expect(canAct(2, open)).toBe(true)
    expect(canAct(0, open)).toBe(false)
  })

  it('opens a disconnected seat instead of blocking', () => {
    const waiting = rights({ seats: { p1: null, p2: 1 } })
    expect(canAct(2, waiting)).toBe(true)
  })

  it('never strands a sheet during a bot move', () => {
    expect(canAct(1, rights({ actingId: 'bot', actingIsBot: true }))).toBe(true)
  })

  it('leaves everything open when nobody is being waited on', () => {
    expect(canAct(1, rights({ actingId: null }))).toBe(true)
  })
})

describe('seatToReclaim', () => {
  it('gives a waiting seat to a free controller', () => {
    expect(seatToReclaim(2, rights({ seats: { p1: null, p2: 1 } }))).toBe('p1')
  })

  it("won't take it for a controller already seated", () => {
    expect(seatToReclaim(1, rights({ seats: { p1: null, p2: 1 } }))).toBeNull()
  })

  it('does nothing when sharing', () => {
    expect(seatToReclaim(2, rights({ mode: 'shared', seats: { p1: null } }))).toBeNull()
  })
})

describe('nextOpenSeat', () => {
  it('fills human seats in order', () => {
    expect(nextOpenSeat(0, {}, ['p1', 'p2'])).toBe('p1')
    expect(nextOpenSeat(1, { p1: 0 }, ['p1', 'p2'])).toBe('p2')
  })

  it('gives a controller only one seat', () => {
    expect(nextOpenSeat(0, { p1: 0 }, ['p1', 'p2'])).toBeNull()
  })

  it('has nothing when the seats are full', () => {
    expect(nextOpenSeat(2, { p1: 0, p2: 1 }, ['p1', 'p2'])).toBeNull()
  })
})

describe('releasePad', () => {
  it('leaves the seat waiting', () => {
    expect(releasePad({ p1: 0, p2: 1 }, 0)).toEqual({ p1: null, p2: 1 })
  })
})

describe('defaultMode', () => {
  it('follows how many controllers are connected', () => {
    expect(defaultMode(1)).toBe('shared')
    expect(defaultMode(2)).toBe('perPlayer')
  })
})
