import { describe, expect, it } from 'vitest'
import { board } from '@/data/board'
import { horseMap } from '@/data/horses'
import { cashReserve, dangerAhead, spaceValue, temperamentOf } from './botValue'
import { newGame } from './engine'
import type { GameState } from './gameState'

function game(): GameState {
  return newGame(1, [
    { id: 'p1', name: 'A', isBot: true },
    { id: 'p2', name: 'B', isBot: true },
    { id: 'p3', name: 'C', isBot: true },
  ])
}

const FANTOME_PRICE = horseMap.get('fantome')!.buyPrice

describe('spaceValue', () => {
  it('is the buy price for a space with no connection to the player', () => {
    expect(spaceValue(game(), 'p1', 'fantome')).toBe(FANTOME_PRICE)
  })

  it('values finishing a stable most, then blocking a rival', () => {
    const state = game()
    state.ownership.gavora.ownerId = 'p1'
    const finishing = spaceValue(state, 'p1', 'fantome')
    state.ownership.gavora.ownerId = 'p2'
    const blocking = spaceValue(state, 'p1', 'fantome')

    expect(finishing).toBeGreaterThan(blocking)
    expect(blocking).toBeGreaterThan(FANTOME_PRICE)
  })

  it('values each extra coach more', () => {
    const state = game()
    const alone = spaceValue(state, 'p1', 'coach-1')
    state.ownership['coach-2'].ownerId = 'p1'
    expect(spaceValue(state, 'p1', 'coach-1')).toBeGreaterThan(alone)
  })
})

function facing(ownerId: string, mortgaged = false) {
  const state = game()
  state.players.p1.position = board.indexOf('start')
  state.ownership['lady-anne'] = { ownerId, mortgaged, raceLevel: 0 }
  return state
}

describe('dangerAhead', () => {
  it('sees a rival rent within dice range', () => {
    const { worst, expected } = dangerAhead(facing('p2'), 'p1')
    expect(worst).toBeGreaterThan(0)
    expect(expected).toBeGreaterThan(0)
  })

  it('ignores its own spaces and mortgaged ones', () => {
    const own = dangerAhead(facing('p1'), 'p1')
    const mortgaged = dangerAhead(facing('p2', true), 'p1')
    expect(own.expected).toBe(mortgaged.expected)
  })
})

describe('cashReserve', () => {
  it('grows with what the next roll could cost', () => {
    const state = game()
    const calm = cashReserve(state, 'p1')
    state.ownership.pasek = { ownerId: 'p2', mortgaged: false, raceLevel: 4 }
    expect(cashReserve(state, 'p1')).toBeGreaterThan(calm)
  })
})

describe('temperamentOf', () => {
  it('differs between seats and is stable for a seat', () => {
    const state = game()
    expect(temperamentOf(state, 'p1')).not.toEqual(temperamentOf(state, 'p2'))
    expect(temperamentOf(state, 'p1')).toEqual(temperamentOf(state, 'p1'))
  })
})
