import { describe, expect, it } from 'vitest'
import { decideTrade, decideTradeProposal } from './botTrade'
import { newGame } from './engine'
import type { GameState, TradeOffer } from './gameState'
import { declineTrade, proposeTrade } from './trade'

// Two rivals, each one horse short of a stable the other can finish.
function table(): GameState {
  const state = newGame(1, [
    { id: 'p1', name: 'A', isBot: true },
    { id: 'p2', name: 'B', isBot: true },
  ])
  for (const player of Object.values(state.players)) player.money = 20000
  return state
}

function ownedBy(state: GameState, ownerId: string, ...ids: (keyof GameState['ownership'])[]) {
  for (const id of ids) state.ownership[id].ownerId = ownerId
}

const empty = { spaceIds: [], money: 0, cards: [] }

function buyFantome(money: number): TradeOffer {
  return {
    fromId: 'p1',
    toId: 'p2',
    give: { ...empty, money },
    receive: { ...empty, spaceIds: ['fantome'] },
  }
}

describe('decideTrade', () => {
  it('asks a premium to hand a rival a finished stable', () => {
    const state = table()
    ownedBy(state, 'p1', 'gavora')
    ownedBy(state, 'p2', 'fantome')
    expect(decideTrade(state, buyFantome(1600))).toBe(false)
    expect(decideTrade(state, buyFantome(5000))).toBe(true)
  })

  it('accepts a swap that finishes a stable for both sides', () => {
    const state = table()
    ownedBy(state, 'p1', 'gavora', 'koran', 'lady-anne')
    ownedBy(state, 'p2', 'fantome', 'pasek')
    const offer: TradeOffer = {
      fromId: 'p1',
      toId: 'p2',
      give: { ...empty, spaceIds: ['koran', 'lady-anne'] },
      receive: { ...empty, spaceIds: ['fantome'] },
    }
    expect(decideTrade(state, offer)).toBe(true)
  })
})

describe('decideTradeProposal', () => {
  it('offers cash for the horse that finishes its stable', () => {
    const state = table()
    ownedBy(state, 'p1', 'gavora')
    ownedBy(state, 'p2', 'fantome')

    const offer = decideTradeProposal(state, 'p1')!

    expect(offer.toId).toBe('p2')
    expect(offer.receive.spaceIds).toEqual(['fantome'])
    expect(offer.give.money).toBeGreaterThan(0)
    expect(decideTrade(state, offer)).toBe(true)
  })

  it('proposes a swap when each side finishes a different stable', () => {
    const state = table()
    ownedBy(state, 'p1', 'gavora', 'koran', 'lady-anne')
    ownedBy(state, 'p2', 'fantome', 'pasek')

    const offer = decideTradeProposal(state, 'p1')!

    expect(offer.give.money).toBe(0)
    expect(offer.give.spaceIds.toSorted()).toEqual(['koran', 'lady-anne'])
    expect(offer.receive.spaceIds).toEqual(['fantome'])
  })

  it('stays quiet when it has nothing to complete', () => {
    expect(decideTradeProposal(table(), 'p1')).toBeNull()
  })

  it('does not chase a stable split across other players', () => {
    const state = newGame(1, [
      { id: 'p1', name: 'A' },
      { id: 'p2', name: 'B' },
      { id: 'p3', name: 'C' },
    ])
    ownedBy(state, 'p1', 'lady-anne')
    ownedBy(state, 'p2', 'pasek')
    ownedBy(state, 'p3', 'koran')
    expect(decideTradeProposal(state, 'p1')).toBeNull()
  })

  it('waits out its cooldown after an offer', () => {
    const state = table()
    ownedBy(state, 'p1', 'gavora')
    ownedBy(state, 'p2', 'fantome')
    const offer = decideTradeProposal(state, 'p1')!
    const after = proposeTrade(state, offer)

    expect(decideTradeProposal({ ...after, round: state.round + 1 }, 'p1')).toBeNull()
    expect(decideTradeProposal({ ...after, round: state.round + 3 }, 'p1')).not.toBeNull()
  })

  it('paces offers per recipient, so another player can still hear from it', () => {
    const state = newGame(1, [
      { id: 'p1', name: 'A', isBot: true },
      { id: 'p2', name: 'B' },
      { id: 'p3', name: 'C' },
    ])
    state.players.p1.money = 20000
    state.players.p1.offers = { p3: { round: state.round, declined: [] } }
    ownedBy(state, 'p1', 'gavora', 'lady-anne', 'koran')
    ownedBy(state, 'p2', 'pasek')
    ownedBy(state, 'p3', 'fantome')

    expect(decideTradeProposal(state, 'p1')?.toId).toBe('p2')
  })

  it('never repeats terms that were declined', () => {
    const state = table()
    ownedBy(state, 'p1', 'gavora')
    ownedBy(state, 'p2', 'fantome')
    const first = decideTradeProposal(state, 'p1')!
    const declined = declineTrade(proposeTrade(state, first))

    const next = decideTradeProposal({ ...declined, round: state.round + 3 }, 'p1')

    expect(next).not.toEqual(first)
  })

  it('stops asking once every offer it would make has been declined', () => {
    let state = table()
    ownedBy(state, 'p1', 'gavora')
    ownedBy(state, 'p2', 'fantome')
    const offersMade = new Set<string>()
    for (let i = 0; i < 20; i++) {
      const offer = decideTradeProposal(state, 'p1')
      if (!offer) break
      expect(offersMade.has(JSON.stringify(offer))).toBe(false)
      offersMade.add(JSON.stringify(offer))
      state = { ...declineTrade(proposeTrade(state, offer)), round: state.round + 5 }
    }
    expect(decideTradeProposal(state, 'p1')).toBeNull()
  })

  it('can not afford a deal without breaking its reserve', () => {
    const state = table()
    ownedBy(state, 'p1', 'gavora')
    ownedBy(state, 'p2', 'fantome')
    state.players.p1.money = 500
    expect(decideTradeProposal(state, 'p1')).toBeNull()
  })
})
