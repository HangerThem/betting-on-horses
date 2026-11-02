import { describe, expect, it } from 'vitest'
import { flightFor } from './flights'

describe('flightFor', () => {
  it('sends rent from payer to owner', () => {
    expect(
      flightFor({ type: 'paidRent', playerId: 'p1', toId: 'p2', spaceId: 'gavora', amount: 40 }),
    ).toEqual({ from: { player: 'p1' }, to: { player: 'p2' }, kind: 'money' })
  })

  it('sends a debt to the table when it is owed to the bank', () => {
    expect(flightFor({ type: 'debtPaid', playerId: 'p1', toId: 'bank', amount: 40 })?.to).toBe(
      'table',
    )
  })

  it('follows a card’s money either way, and skips one with none', () => {
    const card = { type: 'card', playerId: 'p1', deck: 'finance', cardId: 'premium' } as const
    expect(flightFor({ ...card, amount: 500 })?.from).toBe('table')
    expect(flightFor({ ...card, amount: -500 })?.to).toBe('table')
    expect(flightFor({ ...card, amount: 0 })).toBeNull()
  })

  it('sends a kept card to the held cards', () => {
    expect(
      flightFor({
        type: 'card',
        playerId: 'p1',
        deck: 'fortune',
        cardId: 'cancel-disqualification',
        amount: 0,
      }),
    ).toEqual({ from: 'table', to: 'held', kind: 'card' })
  })

  it('has nothing to fly for a plain move', () => {
    expect(
      flightFor({ type: 'rolled', playerId: 'p1', dice: [1, 2], spaceId: 'gavora', own: false }),
    ).toBeNull()
  })
})
