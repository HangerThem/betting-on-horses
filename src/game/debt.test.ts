import { describe, expect, it } from 'vitest'
import { canUndoRaise, raisedCash, raiseByMortgaging, raiseBySelling, undoRaise } from './debt'
import { newGame, payDebt } from './engine'
import type { DebtPhase, GameState, RaisedCash } from './gameState'
import { describeTransition } from './log'
import { acceptTrade, declineTrade, proposeTrade } from './trade'

function inDebt(): GameState {
  const state = newGame(1, [
    { id: 'p1', name: 'A' },
    { id: 'p2', name: 'B' },
  ])
  state.players.p1.money = 1900
  state.ownership['lady-anne'] = { ownerId: 'p1', mortgaged: false, raceLevel: 2 }
  state.ownership.koran = { ownerId: 'p1', mortgaged: false, raceLevel: 1 }
  state.ownership['coach-1'] = { ownerId: 'p1', mortgaged: false, raceLevel: 0 }
  state.phase = {
    type: 'debt',
    debtorId: 'p1',
    creditorId: 'p2',
    amount: 3500,
    resume: { type: 'awaitingEndTurn', playerId: 'p1' },
    raised: [],
  }
  return state
}

const steps = (state: GameState): RaisedCash[] => (state.phase as DebtPhase).raised ?? []

describe('raising cash for a debt', () => {
  it('adds up what was raised, and pays once covered', () => {
    const raised = raiseByMortgaging(raiseBySelling(inDebt(), 'koran'), 'coach-1')

    expect(raisedCash(raised.phase as DebtPhase)).toBe(2500)
    expect(raised.players.p1.money).toBe(4400)
    expect(payDebt(raised).players.p1.money).toBe(900)
  })

  it('takes back a sold preparation at what it raised, not at full price', () => {
    const start = inDebt()
    const sold = raiseBySelling(start, 'koran')
    const undone = undoRaise(sold, steps(sold)[0])

    expect(undone.players.p1.money).toBe(1900)
    expect(undone.ownership.koran.raceLevel).toBe(1)
    expect(steps(undone)).toEqual([])
  })

  it('takes back a mortgage without the interest', () => {
    const start = inDebt()
    const mortgaged = raiseByMortgaging(start, 'coach-1')
    const undone = undoRaise(mortgaged, steps(mortgaged)[0])

    expect(undone.players.p1.money).toBe(1900)
    expect(undone.ownership['coach-1'].mortgaged).toBe(false)
  })

  it('takes back preparations on one horse latest first', () => {
    const twice = raiseBySelling(raiseBySelling(inDebt(), 'lady-anne'), 'lady-anne')
    const [first, second] = steps(twice)

    expect(canUndoRaise(twice, first)).toBe(false)
    expect(canUndoRaise(twice, second)).toBe(true)
  })

  it('keeps a sale from being undone once its horse is mortgaged', () => {
    const sold = raiseBySelling(inDebt(), 'koran')
    const mortgaged = raiseByMortgaging(sold, 'koran')
    const [sale, mortgage] = steps(mortgaged)

    expect(canUndoRaise(mortgaged, sale)).toBe(false)
    expect(canUndoRaise(mortgaged, mortgage)).toBe(true)
  })

  it('refuses a step that was never taken', () => {
    const step: RaisedCash = { kind: 'mortgage', spaceId: 'coach-1', amount: 2000 }
    expect(() => undoRaise(inDebt(), step)).toThrow('That step was not taken')
  })

  it('logs an undo as that, not as buying back', () => {
    const sold = raiseBySelling(inDebt(), 'koran')
    expect(describeTransition(sold, undoRaise(sold, steps(sold)[0]))).toEqual([
      { type: 'raiseUndone', playerId: 'p1', spaceId: 'koran', amount: 500 },
    ])
  })
})

function offerCard(state: GameState) {
  state.players.p1.heldCards = ['cancel-disqualification']
  return proposeTrade(state, {
    fromId: 'p1',
    toId: 'p2',
    give: { spaceIds: [], money: 0, cards: ['cancel-disqualification'] },
    receive: { spaceIds: [], money: 2000, cards: [] },
  })
}

describe('trading out of a debt', () => {
  it('returns to the debt with what it raised, however the offer is answered', () => {
    const start = raiseBySelling(inDebt(), 'koran')
    const offered = offerCard(start)

    expect(acceptTrade(offered).players.p1.money).toBe(2400 + 2000)
    expect(acceptTrade(offered).phase).toEqual(start.phase)
    expect(declineTrade(offered).phase).toEqual(start.phase)
  })

  it('does not read the offer as the debt being paid', () => {
    const start = inDebt()
    const types = describeTransition(start, offerCard(start)).map((event) => event.type)
    expect(types).toEqual(['tradeOffered'])
  })

  it('only lets the debtor trade', () => {
    const offer = {
      fromId: 'p2',
      toId: 'p1',
      give: { spaceIds: [], money: 100, cards: [] },
      receive: { spaceIds: [], money: 0, cards: [] },
    }
    expect(() => proposeTrade(inDebt(), offer)).toThrow('Only the player in debt')
  })
})
