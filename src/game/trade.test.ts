import { describe, expect, it } from 'vitest'
import { decideTrade } from './bot'
import { newGame } from './engine'
import type { GameState, TradeOffer, TradeSide } from './gameState'
import {
  acceptTrade,
  acknowledgeTrade,
  counterTrade,
  declineTrade,
  offerSignature,
  proposeTrade,
  tradeProblem,
} from './trade'

function side(overrides: Partial<TradeSide> = {}): TradeSide {
  return { spaceIds: [], money: 0, cards: [], ...overrides }
}

function offer(give: Partial<TradeSide>, receive: Partial<TradeSide> = {}): TradeOffer {
  return { fromId: 'p1', toId: 'p2', give: side(give), receive: side(receive) }
}

// p1's turn, before rolling. p1 owns fantome (orange), p2 owns pasek (brown).
function game(): GameState {
  const state = newGame(1, [
    { id: 'p1', name: 'Eva' },
    { id: 'p2', name: 'Tom' },
    { id: 'p3', name: 'Jana' },
  ])
  state.ownership.fantome.ownerId = 'p1'
  state.ownership.pasek.ownerId = 'p2'
  return state
}

describe('proposeTrade', () => {
  it('pauses the turn in a trade phase that the recipient answers', () => {
    const state = game()
    const trade = offer({ spaceIds: ['fantome'] }, { money: 1000 })

    const next = proposeTrade(state, trade)

    expect(next.phase).toEqual({ type: 'trade', offer: trade, resume: state.phase })
  })

  it('is allowed before ending the turn too', () => {
    const state = game()
    state.phase = { type: 'awaitingEndTurn', playerId: 'p1' }
    expect(proposeTrade(state, offer({ money: 100 })).phase.type).toBe('trade')
  })

  it('is only allowed on your own turn', () => {
    const state = game()
    expect(() =>
      proposeTrade(state, { ...offer({ money: 100 }), fromId: 'p2', toId: 'p1' }),
    ).toThrow('Only the player whose turn it is')
  })

  it('is not allowed in the middle of a purchase', () => {
    const state = game()
    state.phase = { type: 'awaitingPurchase', playerId: 'p1', spaceId: 'gavora', doublesCount: 0 }
    expect(() => proposeTrade(state, offer({ money: 100 }))).toThrow('before rolling')
  })
})

describe('tradeProblem', () => {
  it('accepts a valid offer', () => {
    expect(tradeProblem(game(), offer({ spaceIds: ['fantome'] }, { spaceIds: ['pasek'] }))).toBe(
      null,
    )
  })

  it('rejects an empty offer and trading with yourself', () => {
    const state = game()
    expect(tradeProblem(state, offer({}))).toMatch('empty')
    expect(tradeProblem(state, { ...offer({ money: 1 }), toId: 'p1' })).toMatch('yourself')
  })

  it('rejects spaces the side does not own', () => {
    const state = game()
    expect(tradeProblem(state, offer({ spaceIds: ['pasek'] }))).toMatch("doesn't own")
    expect(tradeProblem(state, offer({ money: 1 }, { spaceIds: ['fantome'] }))).toMatch(
      "doesn't own",
    )
  })

  it('rejects more money than the side has, and odd amounts', () => {
    const state = game()
    expect(tradeProblem(state, offer({ money: state.players.p1.money + 1 }))).toMatch('money')
    expect(tradeProblem(state, offer({ money: -5 }))).toMatch('non-negative')
    expect(tradeProblem(state, offer({ money: 10.5 }))).toMatch('whole')
  })

  it('rejects a horse whose stable has race preparations', () => {
    const state = game()
    state.ownership.gavora.ownerId = 'p1'
    state.ownership.gavora.raceLevel = 1
    // fantome itself is unprepared, but its stablemate isn't.
    expect(tradeProblem(state, offer({ spaceIds: ['fantome'] }))).toMatch('race preparations')
  })

  it('rejects cards the side is not holding', () => {
    const state = game()
    expect(tradeProblem(state, offer({ cards: ['cancel-disqualification'] }))).toMatch('card')
  })

  it('rejects players who have left the game', () => {
    const state = game()
    state.turnOrder = ['p1', 'p3']
    expect(tradeProblem(state, offer({ money: 100 }))).toMatch('still be in the game')
  })
})

describe('acceptTrade', () => {
  it('swaps both sides at once and resumes the turn', () => {
    const state = game()
    state.players.p1.heldCards = ['cancel-disqualification']
    state.ownership.pasek.mortgaged = true
    const before = { p1: state.players.p1.money, p2: state.players.p2.money }

    const proposed = proposeTrade(
      state,
      offer(
        { spaceIds: ['fantome'], money: 300, cards: ['cancel-disqualification'] },
        { spaceIds: ['pasek'], money: 1000 },
      ),
    )
    const next = acceptTrade(proposed)

    expect(next.ownership.fantome.ownerId).toBe('p2')
    expect(next.ownership.pasek).toEqual({ ownerId: 'p1', mortgaged: true, raceLevel: 0 })
    expect(next.players.p1.money).toBe(before.p1 - 300 + 1000)
    expect(next.players.p2.money).toBe(before.p2 + 300 - 1000)
    expect(next.players.p1.heldCards).toEqual([])
    expect(next.players.p2.heldCards).toEqual(['cancel-disqualification'])
    expect(next.phase).toEqual(state.phase)
  })

  it('checks the offer again, in case something changed while it waited', () => {
    const proposed = proposeTrade(game(), offer({ spaceIds: ['fantome'] }))
    proposed.ownership.gavora.ownerId = 'p1'
    proposed.ownership.gavora.raceLevel = 2

    expect(() => acceptTrade(proposed)).toThrow('race preparations')
  })

  it('needs a trade to be waiting', () => {
    expect(() => acceptTrade(game())).toThrow('No trade')
  })
})

describe('declineTrade', () => {
  it('changes nothing and resumes the turn', () => {
    const state = game()
    const next = declineTrade(proposeTrade(state, offer({ spaceIds: ['fantome'] })))

    expect(next.ownership).toEqual(state.ownership)
    expect(next.players.p1.money).toBe(state.players.p1.money)
    expect(next.players.p2).toEqual(state.players.p2)
    expect(next.phase).toEqual(state.phase)
  })
})

describe('counterTrade', () => {
  const counter: TradeOffer = {
    fromId: 'p2',
    toId: 'p1',
    give: side({ spaceIds: ['pasek'] }),
    receive: side({ money: 3000 }),
  }

  it('sends new terms back to the proposer and keeps the turn', () => {
    const state = game()
    const offered = proposeTrade(state, offer({ money: 100 }, { spaceIds: ['pasek'] }))

    const next = counterTrade(offered, counter)

    expect(next.phase).toEqual({ type: 'trade', offer: counter, resume: state.phase })
  })

  it('moves the goods when the proposer accepts the counter', () => {
    const offered = proposeTrade(game(), offer({ money: 100 }, { spaceIds: ['pasek'] }))

    const next = acceptTrade(counterTrade(offered, counter))

    expect(next.ownership.pasek.ownerId).toBe('p1')
    expect(next.phase).toMatchObject({ type: 'awaitingRoll', playerId: 'p1' })
  })

  it('refuses a counter from anyone but the recipient', () => {
    const offered = proposeTrade(game(), offer({ money: 100 }, { spaceIds: ['pasek'] }))
    expect(() => counterTrade(offered, { ...counter, fromId: 'p3' })).toThrow(
      'Only the recipient can counter',
    )
  })

  it('refuses terms the players can not meet', () => {
    const offered = proposeTrade(game(), offer({ money: 100 }, { spaceIds: ['pasek'] }))
    const tooMuch = { ...counter, receive: side({ money: 10_000_000 }) }
    expect(() => counterTrade(offered, tooMuch)).toThrow("doesn't have that much money")
  })
})

function fantomeForCash() {
  return offer({ spaceIds: ['fantome'] }, { money: 100 })
}

describe('telling the proposer how it went', () => {
  it('records an accepted offer and the cash from before', () => {
    const state = game()
    const next = acceptTrade(proposeTrade(state, fantomeForCash()))
    expect(next.lastTradeResult).toEqual({
      offer: fantomeForCash(),
      accepted: true,
      cashBefore: state.players.p1.money,
    })
  })

  it('records a declined offer, until it has been seen', () => {
    const next = declineTrade(proposeTrade(game(), fantomeForCash()))
    expect(next.lastTradeResult).toMatchObject({ accepted: false })
    expect(acknowledgeTrade(next).lastTradeResult).toBeNull()
  })

  it('does not tell a bot', () => {
    const state = game()
    state.players.p1.isBot = true
    expect(declineTrade(proposeTrade(state, fantomeForCash())).lastTradeResult).toBeNull()
  })
})

describe('offer memory', () => {
  it('records the round of the offer against its recipient', () => {
    const state = game()
    state.round = 7
    const next = proposeTrade(state, offer({ money: 100 }))
    expect(next.players.p1.offers.p2).toEqual({ round: 7, declined: [] })
    expect(next.players.p1.offers.p3).toBeUndefined()
    expect(next.players.p2.offers).toEqual({})
  })

  it('remembers the terms that were declined, however they were listed', () => {
    const terms = offer({ spaceIds: ['fantome'] }, { money: 100 })
    const next = declineTrade(proposeTrade(game(), terms))
    expect(next.players.p1.offers.p2.declined).toEqual([offerSignature(terms)])
  })
})

describe('decideTrade (bot)', () => {
  it('accepts an offer clearly in its favour', () => {
    expect(decideTrade(game(), offer({ money: 3000 }, { spaceIds: ['pasek'] }))).toBe(true)
  })

  it('declines an offer that is not', () => {
    expect(decideTrade(game(), offer({ money: 100 }, { spaceIds: ['pasek'] }))).toBe(false)
  })

  it('never breaks up a stable it owns in full', () => {
    const state = game()
    state.ownership['lady-anne'].ownerId = 'p2'
    state.ownership.koran.ownerId = 'p2'
    expect(decideTrade(state, offer({ money: 20000 }, { spaceIds: ['pasek'] }))).toBe(false)
  })
})
