import { describe, expect, it } from 'vitest'
import { board } from '@/data/board'
import {
  applyDrawnCard,
  buySpace,
  collectStartBonus,
  declinePurchase,
  drawDice,
  endTurn,
  landToken,
  newGame,
  payRent,
  placeBid,
  rollDice,
  rollForTurn,
} from './engine'
import type { GameState } from './gameState'
import { describeTransition } from './log'
import { applyBotCommand, decideBotCommand } from './bot'
import { acceptTrade, counterTrade, declineTrade, proposeTrade } from './trade'

function game(): GameState {
  return newGame(1, [
    { id: 'p1', name: 'A' },
    { id: 'p2', name: 'B' },
  ])
}

/** A game whose next roll totals `total`, without doubles. */
function rollingTo(total: number): GameState {
  const state = game()
  for (let rng = 1; ; rng++) {
    const [a, b] = drawDice(rng)[0]
    if (a + b === total && a !== b) return { ...state, rng }
  }
}

describe('describeTransition', () => {
  it('copes with every move of a full bot game', () => {
    let state = newGame(11, [
      { id: 'p1', name: 'A', isBot: true },
      { id: 'p2', name: 'B', isBot: true },
      { id: 'p3', name: 'C', isBot: true },
    ])
    const seen = new Set<string>()
    for (let step = 0; step < 20000 && state.phase.type !== 'gameOver'; step++) {
      const next = applyBotCommand(state, decideBotCommand(state)!)
      for (const event of describeTransition(state, next)) seen.add(event.type)
      state = next
    }
    expect(seen).toContain('rolled')
    expect(seen).toContain('won')
  })

  it('reports the dice and where they land', () => {
    const prev = rollingTo(3)
    const dice = drawDice(prev.rng)[0]
    const moving = rollDice(prev)
    expect(describeTransition(prev, moving)).toEqual([])
    expect(describeTransition(moving, landToken(moving))).toEqual([
      { type: 'rolled', playerId: 'p1', dice, spaceId: 'gavora', own: false },
    ])
  })

  it('says when a player lands on their own space', () => {
    const prev = rollingTo(3)
    prev.ownership.gavora.ownerId = 'p1'
    const moving = rollDice(prev)
    expect(describeTransition(moving, landToken(moving))[0]).toMatchObject({ own: true })
  })

  it('explains rent and who it went to', () => {
    const prev = rollingTo(3)
    prev.ownership.gavora.ownerId = 'p2'
    const due = landToken(rollDice(prev))
    expect(describeTransition(due, payRent(due))).toContainEqual({
      type: 'paidRent',
      playerId: 'p1',
      toId: 'p2',
      spaceId: 'gavora',
      amount: 40,
    })
  })

  it('separates the Start bonus from the roll', () => {
    const prev = rollingTo(3)
    prev.players.p1.position = 39
    const moving = rollDice(prev)
    const events = describeTransition(moving, landToken(moving))
    expect(events[0]).toEqual({ type: 'passedStart', playerId: 'p1', amount: 600 })
    expect(events[1]).toMatchObject({ type: 'rolled' })
  })

  it('says who bid at an auction', () => {
    const rolled = declinePurchase(rollForTurn(game(), [1, 2]))
    expect(describeTransition(rolled, placeBid(rolled, 'p2', 500))).toEqual([
      { type: 'bid', playerId: 'p2', spaceId: 'gavora', amount: 500 },
    ])
  })

  it('reports a player sitting out', () => {
    const state = game()
    state.players.p2.skipTurns = 1
    state.phase = { type: 'awaitingEndTurn', playerId: 'p1' }
    expect(describeTransition(state, endTurn(state))).toContainEqual({
      type: 'skippedTurn',
      playerId: 'p2',
      left: 0,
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
      { type: 'tradeOffered', playerId: 'p1', offer: expect.anything() },
    ])
    expect(describeTransition(offered, acceptTrade(offered))).toEqual([
      { type: 'tradeAccepted', playerId: 'p2', offer: expect.anything() },
    ])
    expect(describeTransition(offered, declineTrade(offered))).toEqual([
      { type: 'tradeDeclined', playerId: 'p2', offer: expect.anything() },
    ])
  })

  it('reports a counter-offer with its terms', () => {
    const state = game()
    state.ownership.fantome.ownerId = 'p1'
    const offered = proposeTrade(state, {
      fromId: 'p1',
      toId: 'p2',
      give: { spaceIds: ['fantome'], money: 0, cards: [] },
      receive: { spaceIds: [], money: 100, cards: [] },
    })
    const counter = {
      fromId: 'p2',
      toId: 'p1',
      give: { spaceIds: [], money: 50, cards: [] },
      receive: { spaceIds: ['fantome' as const], money: 0, cards: [] },
    }
    expect(describeTransition(offered, counterTrade(offered, counter))).toEqual([
      { type: 'tradeCountered', playerId: 'p2', offer: counter },
    ])
  })

  it('reports the Start bonus when the token crosses, and not again on landing', () => {
    const prev = rollingTo(3)
    prev.players.p1.position = 39
    const moving = rollDice(prev)
    const crossed = collectStartBonus(moving)

    expect(describeTransition(moving, crossed)).toEqual([
      { type: 'passedStart', playerId: 'p1', amount: 600 },
    ])
    const landing = describeTransition(crossed, landToken(crossed))
    expect(landing.map((event) => event.type)).not.toContain('passedStart')
  })

  it('reports a card when it is played, not when it is drawn', () => {
    const state = game()
    state.finance.deck = ['lottery-win']
    const drawn = rollForTurn(state, [1, 1])
    expect(describeTransition(state, { ...drawn, rng: state.rng })).toEqual([])

    expect(describeTransition(drawn, applyDrawnCard(drawn))).toEqual([
      { type: 'card', playerId: 'p1', deck: 'finance', cardId: 'lottery-win', amount: 1000 },
    ])
  })

  it('reports where a card moved the player', () => {
    const state = game()
    state.fortune.deck = ['back-three-spaces']
    state.players.p1.position = board.indexOf('fortune-1') - 2
    const drawn = rollForTurn(state, [1, 1])

    const moving = applyDrawnCard(drawn)
    expect(describeTransition(moving, landToken(moving))).toContainEqual({
      type: 'moved',
      playerId: 'p1',
      spaceId: board[board.indexOf('fortune-1') - 3],
    })
  })

  it('says a player landed on Doping, not where it sent them', () => {
    const prev = rollingTo(3)
    prev.players.p1.position = board.indexOf('doping') - 3
    const moving = rollDice(prev)
    const events = describeTransition(moving, landToken(moving))

    expect(events[0]).toMatchObject({ type: 'rolled', spaceId: 'doping' })
    expect(events).toContainEqual({ type: 'doped', playerId: 'p1' })
  })

  it('reports nothing for a move that changes nothing', () => {
    const state = game()
    expect(describeTransition(state, state)).toEqual([])
  })
})
