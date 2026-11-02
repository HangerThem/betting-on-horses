import { describe, expect, it } from 'vitest'
import { buySpace, declinePurchase, newGame, rollForTurn } from './engine'
import type { GameState } from './gameState'
import { describeTransition } from './log'
import { acceptTrade, declineTrade, proposeTrade } from './trade'

function game(): GameState {
  return newGame(1, [
    { id: 'p1', name: 'A' },
    { id: 'p2', name: 'B' },
  ])
}

describe('describeTransition', () => {
  it('reports where a roll lands', () => {
    const prev = game()
    const next = { ...rollForTurn(prev, [1, 2]), rng: prev.rng + 1 }
    expect(describeTransition(prev, next)).toContainEqual({
      type: 'landed',
      playerId: 'p1',
      spaceId: 'gavora',
    })
  })

  it('reports a purchase with what it cost', () => {
    const rolled = rollForTurn(game(), [1, 2])
    const events = describeTransition(rolled, buySpace(rolled, 'p1'))
    expect(events).toEqual([{ type: 'bought', playerId: 'p1', spaceId: 'gavora', amount: 1200 }])
  })

  it('reports a declined purchase', () => {
    const rolled = rollForTurn(game(), [1, 2])
    expect(describeTransition(rolled, declinePurchase(rolled))).toEqual([
      { type: 'declined', playerId: 'p1', spaceId: 'gavora' },
    ])
  })

  it('tells an accepted trade from a declined one', () => {
    const state = game()
    state.ownership.fantome.ownerId = 'p1'
    const offered = proposeTrade(state, {
      fromId: 'p1',
      toId: 'p2',
      give: { spaceIds: ['fantome'], money: 0, cards: [] },
      receive: { spaceIds: [], money: 100, cards: [] },
    })

    expect(describeTransition(state, offered)).toEqual([
      { type: 'tradeOffered', playerId: 'p1', toId: 'p2' },
    ])
    expect(describeTransition(offered, acceptTrade(offered))).toEqual([
      { type: 'tradeAccepted', playerId: 'p2', fromId: 'p1' },
    ])
    expect(describeTransition(offered, declineTrade(offered))).toEqual([
      { type: 'tradeDeclined', playerId: 'p2', fromId: 'p1' },
    ])
  })

  it('reports nothing for a move that changes nothing', () => {
    const state = game()
    expect(describeTransition(state, state)).toEqual([])
  })
})
