import { describe, expect, it } from 'vitest'
import { board } from '@/data/board'
import { coaches, coachMap } from '@/data/coaches'
import { financeCards } from '@/data/finance'
import { fortuneCards } from '@/data/fortune'
import { horseMap, horses } from '@/data/horses'
import { utilities, utilityMap } from '@/data/utilities'
import { veterinaryMap } from '@/data/veterinaries'
import {
  acknowledgeAuction,
  payFee,
  payRent,
  applyDrawnCard,
  buySpace,
  cardToShow,
  collectStartBonus,
  doublesThisTurn,
  drawDice,
  landToken,
  rollDice,
  declareBankruptcy,
  declinePurchase,
  endTurn,
  mortgageSpace,
  netWorth,
  newGame,
  passAuction,
  payDebt,
  placeBid,
  rollForTurn,
  sentOffForDoubles,
  startGame,
  unmortgageSpace,
  playHeldCard,
} from './engine'
import { activePlayerId, createInitialState, rentToConfirm, type NewGameInput } from './gameState'

function makeState(overrides: Partial<NewGameInput> = {}) {
  const input: NewGameInput = {
    seed: 1,
    config: { startingMoney: 5000, passStartBonus: 4000, auctionOnDecline: true },
    players: [
      { id: 'p1', name: 'Alice' },
      { id: 'p2', name: 'Bob' },
    ],
    ownableIds: [],
    fortuneDeck: [],
    financeDeck: [],
    ...overrides,
  }
  return createInitialState(input)
}

describe('startGame', () => {
  it('moves from lobby to the first player awaiting a roll', () => {
    const next = startGame(makeState())
    expect(next.phase).toEqual({ type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 })
  })
})

function totalCopies(cards: readonly object[]) {
  return cards.reduce((sum, card) => sum + ((card as { copies?: number }).copies ?? 1), 0)
}

describe('newGame', () => {
  const players = [
    { id: 'p1', name: 'Alice' },
    { id: 'p2', name: 'Bob' },
  ]

  it('starts the first player awaiting a roll with every space ownable', () => {
    const state = newGame(1, players)

    expect(state.phase).toEqual({ type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 })
    for (const horse of horses) expect(state.ownership[horse.id].ownerId).toBeNull()
    for (const coach of coaches) expect(state.ownership[coach.id].ownerId).toBeNull()
    for (const utility of utilities) expect(state.ownership[utility.id].ownerId).toBeNull()
  })

  it('builds decks that respect each card’s copy count', () => {
    const state = newGame(1, players)

    expect(state.fortune.deck).toHaveLength(totalCopies(fortuneCards))
    expect(state.finance.deck).toHaveLength(totalCopies(financeCards))
  })

  it('is deterministic for a given seed', () => {
    expect(newGame(7, players)).toEqual(newGame(7, players))
  })

  it('shuffles differently for different seeds', () => {
    const a = newGame(1, players)
    const b = newGame(2, players)
    expect(a.fortune.deck).not.toEqual(b.fortune.deck)
  })
})

function rollThenPay(...args: Parameters<typeof rollForTurn>) {
  return payRent(rollForTurn(...args))
}

describe('rollForTurn', () => {
  it('lands on free-parking as a no-op and ends the turn', () => {
    const state = makeState()
    state.players.p1.position = board.indexOf('free-parking') - 2
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollForTurn(state, [2])

    expect(next.players.p1.position).toBe(board.indexOf('free-parking'))
    expect(next.players.p1.money).toBe(state.players.p1.money)
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('collects the Start bonus when the move crosses or lands on Start', () => {
    const state = makeState()
    state.players.p1.position = board.length - 2
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    // Lands exactly on index 0 (Start) rather than past it, to stay off any ownable space.
    const next = rollForTurn(state, [2])

    expect(next.players.p1.position).toBe(0)
    expect(next.players.p1.money).toBe(state.players.p1.money + state.config.passStartBonus)
  })

  it('offers a purchase when landing on an unowned space', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollForTurn(state, [board.indexOf('fantome')])

    expect(next.phase).toEqual({
      type: 'awaitingPurchase',
      playerId: 'p1',
      spaceId: 'fantome',
      doublesCount: 0,
    })
  })

  it('charges flat rent for a horse owned by someone else', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome.ownerId = 'p2'
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollThenPay(state, [board.indexOf('fantome')])
    const rent = horseMap.get('fantome')!.horseRentPrice

    expect(next.players.p1.money).toBe(state.players.p1.money - rent)
    expect(next.players.p2.money).toBe(state.players.p2.money + rent)
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('charges the race-profit tier for a prepared horse, not the flat rent', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome.ownerId = 'p2'
    state.ownership.fantome.raceLevel = 2
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollThenPay(state, [board.indexOf('fantome')])
    const rent = horseMap.get('fantome')!.raceProfits[1]

    expect(next.players.p1.money).toBe(state.players.p1.money - rent)
    expect(next.players.p2.money).toBe(state.players.p2.money + rent)
  })

  it('does not charge rent for a space the player owns themself', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome.ownerId = 'p1'
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollForTurn(state, [board.indexOf('fantome')])

    expect(next.players.p1.money).toBe(state.players.p1.money)
  })

  it('does not charge rent for a mortgaged space', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome = { ownerId: 'p2', mortgaged: true, raceLevel: 0 }
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollForTurn(state, [board.indexOf('fantome')])

    expect(next.players.p1.money).toBe(state.players.p1.money)
    expect(next.players.p2.money).toBe(state.players.p2.money)
  })

  it('tiers coach rent by how many coaches the owner holds, like railroads', () => {
    const state = makeState({ ownableIds: ['coach-1', 'coach-2'] })
    state.ownership['coach-1'].ownerId = 'p2'
    state.ownership['coach-2'].ownerId = 'p2'
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollThenPay(state, [board.indexOf('coach-2')])
    const rent = coachMap.get('coach-2')!.licensePrices[1]

    expect(next.players.p1.money).toBe(state.players.p1.money - rent)
    expect(next.players.p2.money).toBe(state.players.p2.money + rent)
  })

  it('charges utility rent as dice total times the base multiplier', () => {
    const state = makeState({ ownableIds: ['transport', 'stable'] })
    state.ownership.transport.ownerId = 'p2'
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const steps = board.indexOf('transport')
    const next = rollThenPay(state, [steps])
    const rent = steps * utilityMap.get('transport')!.rent.base

    expect(next.players.p1.money).toBe(state.players.p1.money - rent)
  })

  it('charges the higher paired multiplier when the owner holds both utilities', () => {
    const state = makeState({ ownableIds: ['transport', 'stable'] })
    state.ownership.transport.ownerId = 'p2'
    state.ownership.stable.ownerId = 'p2'
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const steps = board.indexOf('transport')
    const next = rollThenPay(state, [steps])
    const rent = steps * utilityMap.get('transport')!.rent.paired

    expect(next.players.p1.money).toBe(state.players.p1.money - rent)
  })

  it('waits for the veterinary fee to be confirmed before taking it', () => {
    const state = makeState()
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const steps = board.indexOf('veterinary-1')
    const due = rollForTurn(state, [steps])
    const fee = veterinaryMap.get('veterinary-1')!.price

    expect(due.phase.type).toBe('feeDue')
    expect(due.players.p1.money).toBe(state.players.p1.money)

    const paid = payFee(due)
    expect(paid.players.p1.money).toBe(state.players.p1.money - fee)
    expect(paid.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('makes an unaffordable veterinary fee a debt to the bank', () => {
    const state = makeState()
    state.players.p1.money = 100
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollForTurn(state, [board.indexOf('veterinary-1')])

    expect(next.phase).toMatchObject({ type: 'debt', creditorId: 'bank', debtorId: 'p1' })
    expect(next.players.p1.money).toBe(100)
  })

  it('draws a finance card on landing, and plays it only once dismissed', () => {
    const state = makeState({ financeDeck: ['contribution'] })
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollForTurn(state, [board.indexOf('finance-1')])

    expect(next.phase.type).toBe('cardDrawn')
    expect(next.players.p1.money).toBe(state.players.p1.money)
    expect(next.finance.deck).toHaveLength(0)

    expect(applyDrawnCard(next).players.p1.money).toBe(state.players.p1.money - 4000)
  })

  it('moves a player only once their fortune card is dismissed, then resolves where they land', () => {
    const state = makeState({
      fortuneDeck: ['back-to-nearest-finance'],
      financeDeck: ['contribution'],
    })
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const drawn = rollForTurn(state, [board.indexOf('fortune-1')])
    expect(drawn.players.p1.position).toBe(board.indexOf('fortune-1'))
    expect(cardToShow(drawn)).toMatchObject({ type: 'fortune', cardId: 'back-to-nearest-finance' })

    // It moves them onto a finance space, which draws in turn, and that waits too.
    const moved = landToken(applyDrawnCard(drawn))
    expect(moved.players.p1.position).toBe(board.indexOf('finance-1'))
    expect(moved.players.p1.money).toBe(state.players.p1.money)
    expect(cardToShow(moved)).toMatchObject({ type: 'finance', cardId: 'contribution' })

    const done = applyDrawnCard(moved)
    expect(done.players.p1.money).toBe(state.players.p1.money - 4000)
    expect(done.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('offers the space a card moves the player to', () => {
    const state = makeState({
      ownableIds: ['fantome', 'gavora'],
      fortuneDeck: ['coaching-course'],
    })
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 2 }
    state.ownership = {
      ...state.ownership,
      'coach-2': { ownerId: null, mortgaged: false, raceLevel: 0 },
    }
    state.players.p1.position = board.indexOf('fortune-1') - 3

    const drawn = rollForTurn(state, [1, 2])
    expect(landToken(applyDrawnCard(drawn)).phase).toMatchObject({
      type: 'awaitingPurchase',
      doublesCount: 0,
    })
  })

  it('rolls again after a card drawn on doubles', () => {
    const state = makeState({ financeDeck: ['lottery-win'] })
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const drawn = rollForTurn(state, [1, 1])

    expect(applyDrawnCard(drawn).phase).toEqual({
      type: 'awaitingRoll',
      playerId: 'p1',
      doublesCount: 1,
    })
  })

  it('enters debt instead of going negative when rent is unaffordable', () => {
    const state = makeState({
      ownableIds: ['fantome'],
      config: { startingMoney: 10, passStartBonus: 4000, auctionOnDecline: true },
    })
    state.ownership.fantome.ownerId = 'p2'
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollForTurn(state, [board.indexOf('fantome')])
    const rent = horseMap.get('fantome')!.horseRentPrice

    expect(next.phase).toMatchObject({
      type: 'debt',
      debtorId: 'p1',
      creditorId: 'p2',
      amount: rent,
      resume: { type: 'awaitingEndTurn', playerId: 'p1' },
    })
    expect(next.players.p1.money).toBe(10)
  })

  it('grants another roll after doubles', () => {
    const state = makeState()
    state.players.p1.position = board.indexOf('free-parking') - 2
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollForTurn(state, [1, 1])

    expect(next.players.p1.position).toBe(board.indexOf('free-parking'))
    expect(next.phase).toEqual({ type: 'awaitingRoll', playerId: 'p1', doublesCount: 1 })
  })

  it('sends the player straight to disqualification on a third consecutive double', () => {
    const state = makeState()
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 2 }

    const next = rollForTurn(state, [5, 5])

    expect(next.players.p1.position).toBe(board.indexOf('disqualification'))
    expect(next.players.p1.disqualified).toEqual({ turnsServed: 0 })
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('keeps a disqualified player sitting out on a non-double roll', () => {
    const state = makeState()
    state.players.p1.disqualified = { turnsServed: 0 }
    const position = state.players.p1.position
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollForTurn(state, [2, 5])

    expect(next.players.p1.disqualified).toEqual({ turnsServed: 1 })
    expect(next.players.p1.position).toBe(position)
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('releases a disqualified player once they have served the maximum sentence', () => {
    const state = makeState()
    state.players.p1.disqualified = { turnsServed: 2 }
    const position = state.players.p1.position
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = rollForTurn(state, [2, 5])

    expect(next.players.p1.disqualified).toBeNull()
    expect(next.players.p1.position).toBe(position)
  })

  it('releases a disqualified player on doubles and moves them, but does not grant another roll', () => {
    const state = makeState()
    state.players.p1.disqualified = { turnsServed: 0 }
    const position = state.players.p1.position
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    // 2+2 lands on veterinary-1, a non-ownable space, keeping this test focused on release.
    const next = rollForTurn(state, [2, 2])

    expect(next.players.p1.disqualified).toBeNull()
    expect(next.players.p1.position).toBe(position + 4)
    expect(payFee(next).phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })
})

describe('playHeldCard', () => {
  it('cancels disqualification without consuming the turn', () => {
    const state = makeState()
    state.players.p1.disqualified = { turnsServed: 1 }
    state.players.p1.heldCards = ['cancel-disqualification']
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }

    const next = playHeldCard(state, 'p1')

    expect(next.players.p1.disqualified).toBeNull()
    expect(next.phase).toEqual({ type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 })
  })
})

describe('buySpace / declinePurchase', () => {
  it('buys the space and ends the turn', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.phase = { type: 'awaitingPurchase', playerId: 'p1', spaceId: 'fantome', doublesCount: 0 }

    const next = buySpace(state, 'p1')
    const price = horseMap.get('fantome')!.buyPrice

    expect(next.players.p1.money).toBe(state.players.p1.money - price)
    expect(next.ownership.fantome).toEqual({ ownerId: 'p1', mortgaged: false, raceLevel: 0 })
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('throws if the player cannot afford the purchase', () => {
    const state = makeState({
      ownableIds: ['fantome'],
      config: { startingMoney: 1, passStartBonus: 4000, auctionOnDecline: true },
    })
    state.phase = { type: 'awaitingPurchase', playerId: 'p1', spaceId: 'fantome', doublesCount: 0 }

    expect(() => buySpace(state, 'p1')).toThrow('Not enough money to buy this space')
  })

  it('starts an auction on decline when configured to', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.phase = { type: 'awaitingPurchase', playerId: 'p1', spaceId: 'fantome', doublesCount: 0 }

    const next = declinePurchase(state)

    expect(next.phase).toEqual({
      type: 'auction',
      spaceId: 'fantome',
      currentBidderId: 'p2',
      highBid: 0,
      highBidderId: null,
      passed: [],
      resume: { type: 'awaitingEndTurn', playerId: 'p1' },
    })
  })

  it('just ends the turn on decline when auctions are disabled', () => {
    const state = makeState({
      ownableIds: ['fantome'],
      config: { startingMoney: 5000, passStartBonus: 4000, auctionOnDecline: false },
    })
    state.phase = { type: 'awaitingPurchase', playerId: 'p1', spaceId: 'fantome', doublesCount: 0 }

    const next = declinePurchase(state)

    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
    expect(next.ownership.fantome.ownerId).toBeNull()
  })
})

function auctionState() {
  const state = makeState({ ownableIds: ['fantome'] })
  state.phase = {
    type: 'auction',
    spaceId: 'fantome',
    currentBidderId: 'p2',
    highBid: 0,
    highBidderId: null,
    passed: [],
    resume: { type: 'awaitingEndTurn', playerId: 'p1' },
  }
  return state
}

describe('auctions', () => {
  it('awards the space to the highest bidder once everyone else passes', () => {
    let state = auctionState()
    state = placeBid(state, 'p2', 500)
    expect(state.phase).toMatchObject({ currentBidderId: 'p1', highBid: 500, highBidderId: 'p2' })

    const next = passAuction(state, 'p1')

    expect(next.ownership.fantome).toEqual({ ownerId: 'p2', mortgaged: false, raceLevel: 0 })
    expect(next.players.p2.money).toBe(state.players.p2.money - 500)
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('leaves the space unowned if everybody passes', () => {
    let state = auctionState()
    state = passAuction(state, 'p2')
    const next = passAuction(state, 'p1')

    expect(next.ownership.fantome.ownerId).toBeNull()
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('rejects a bid that does not exceed the current high bid', () => {
    const state = auctionState()
    expect(() => placeBid(state, 'p2', 0)).toThrow('Bid must exceed the current high bid')
  })

  it('rejects a bid the player cannot afford', () => {
    const state = auctionState()
    expect(() => placeBid(state, 'p2', state.players.p2.money + 1)).toThrow(
      'Cannot bid more than you have',
    )
  })

  it('rejects bidding out of turn', () => {
    const state = auctionState()
    expect(() => placeBid(state, 'p1', 100)).toThrow("Not this player's turn to bid")
  })
})

describe('debt, mortgage, and bankruptcy', () => {
  it('payDebt settles the balance and resumes the turn', () => {
    const state = makeState()
    state.players.p1.money = 100
    state.players.p2.money = 50
    state.phase = {
      type: 'debt',
      debtorId: 'p1',
      creditorId: 'p2',
      amount: 80,
      resume: { type: 'awaitingEndTurn', playerId: 'p1' },
    }

    const next = payDebt(state)

    expect(next.players.p1.money).toBe(20)
    expect(next.players.p2.money).toBe(130)
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('payDebt throws if still unaffordable', () => {
    const state = makeState()
    state.players.p1.money = 10
    state.phase = {
      type: 'debt',
      debtorId: 'p1',
      creditorId: 'bank',
      amount: 100,
      resume: { type: 'awaitingEndTurn', playerId: 'p1' },
    }

    expect(() => payDebt(state)).toThrow('Not enough money to settle the debt yet')
  })

  it('mortgageSpace refuses a horse with race preparations on it', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome.ownerId = 'p1'
    state.ownership.fantome.raceLevel = 1

    expect(() => mortgageSpace(state, 'p1', 'fantome')).toThrow(
      'Sell the race preparations on this horse before mortgaging it',
    )
  })

  it('mortgageSpace pays half the buy price and flags the space', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome.ownerId = 'p1'

    const next = mortgageSpace(state, 'p1', 'fantome')
    const value = Math.floor(horseMap.get('fantome')!.buyPrice * 0.5)

    expect(next.players.p1.money).toBe(state.players.p1.money + value)
    expect(next.ownership.fantome).toEqual({ ownerId: 'p1', mortgaged: true, raceLevel: 0 })
  })

  it('unmortgageSpace charges the mortgage value plus interest', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome = { ownerId: 'p1', mortgaged: true, raceLevel: 0 }

    const next = unmortgageSpace(state, 'p1', 'fantome')
    const cost = Math.ceil(horseMap.get('fantome')!.buyPrice * 0.5 * 1.1)

    expect(next.players.p1.money).toBe(state.players.p1.money - cost)
    expect(next.ownership.fantome).toEqual({ ownerId: 'p1', mortgaged: false, raceLevel: 0 })
  })

  it('declareBankruptcy transfers assets to a player creditor and drops the debtor from the turn order', () => {
    const state = makeState({
      players: [
        { id: 'p1', name: 'A' },
        { id: 'p2', name: 'B' },
        { id: 'p3', name: 'C' },
      ],
      ownableIds: ['fantome', 'coach-1'],
    })
    state.ownership.fantome.ownerId = 'p1'
    state.ownership.fantome.raceLevel = 3
    state.ownership['coach-1'].ownerId = 'p1'
    state.players.p1.heldCards = ['cancel-disqualification']
    state.phase = {
      type: 'debt',
      debtorId: 'p1',
      creditorId: 'p2',
      amount: 1000,
      resume: { type: 'awaitingEndTurn', playerId: 'p1' },
    }

    const next = declareBankruptcy(state)

    expect(next.turnOrder).toEqual(['p2', 'p3'])
    expect(next.ownership.fantome.ownerId).toBe('p2')
    // Race preparations always return to the bank, same as houses/hotels in Monopoly.
    expect(next.ownership.fantome.raceLevel).toBe(0)
    expect(next.ownership['coach-1'].ownerId).toBe('p2')
    expect(next.players.p1.money).toBe(0)
    expect(next.players.p1.heldCards).toEqual([])
    expect(next.fortune.discardPile).toContain('cancel-disqualification')
    expect(next.phase).toEqual({ type: 'awaitingRoll', playerId: 'p2', doublesCount: 0 })
  })

  it('declareBankruptcy to the bank returns assets to the unowned pool', () => {
    const state = makeState({
      players: [
        { id: 'p1', name: 'A' },
        { id: 'p2', name: 'B' },
        { id: 'p3', name: 'C' },
      ],
      ownableIds: ['fantome'],
    })
    state.ownership.fantome.ownerId = 'p1'
    state.phase = {
      type: 'debt',
      debtorId: 'p1',
      creditorId: 'bank',
      amount: 1000,
      resume: { type: 'awaitingEndTurn', playerId: 'p1' },
    }

    const next = declareBankruptcy(state)

    expect(next.ownership.fantome).toEqual({ ownerId: null, mortgaged: false, raceLevel: 0 })
  })

  it('ends the game when only one player remains after a bankruptcy', () => {
    const state = makeState()
    state.phase = {
      type: 'debt',
      debtorId: 'p1',
      creditorId: 'p2',
      amount: 1000,
      resume: { type: 'awaitingEndTurn', playerId: 'p1' },
    }

    const next = declareBankruptcy(state)

    expect(next.phase).toEqual({ type: 'gameOver', winnerId: 'p2' })
  })
})

describe('endTurn', () => {
  it('advances to the next player in turn order', () => {
    const state = makeState()
    state.phase = { type: 'awaitingEndTurn', playerId: 'p1' }

    const next = endTurn(state)

    expect(next.phase).toEqual({ type: 'awaitingRoll', playerId: 'p2', doublesCount: 0 })
  })

  it('stays in the same round mid-way through the turn order', () => {
    const state = makeState()
    state.phase = { type: 'awaitingEndTurn', playerId: 'p1' }

    expect(endTurn(state).round).toBe(1)
  })

  it('starts a new round when play wraps back to the first seat', () => {
    const state = makeState()
    state.phase = { type: 'awaitingEndTurn', playerId: 'p2' }

    const next = endTurn(state)

    expect(next.phase).toEqual({ type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 })
    expect(next.round).toBe(2)
  })
})

function threeSeats(endingId: string, skips: Record<string, number>) {
  const state = makeState({
    players: [
      { id: 'p1', name: 'Alice' },
      { id: 'p2', name: 'Bob' },
      { id: 'p3', name: 'Cara' },
    ],
  })
  for (const [id, turns] of Object.entries(skips)) state.players[id].skipTurns = turns
  state.phase = { type: 'awaitingEndTurn', playerId: endingId }
  return state
}

function auctionWithOnlyP1Left() {
  const state = makeState({ ownableIds: ['fantome'] })
  state.phase = {
    type: 'auction',
    spaceId: 'fantome',
    currentBidderId: 'p1',
    highBid: 0,
    highBidderId: null,
    passed: ['p2'],
    resume: { type: 'awaitingEndTurn', playerId: 'p2' },
  }
  return state
}

function landingOnOwnedFantome() {
  const state = makeState({ ownableIds: ['fantome'] })
  state.ownership.fantome.ownerId = 'p2'
  state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
  return state
}

function landingOnFinance() {
  const state = makeState({ financeDeck: ['lottery-win'] })
  state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
  return state
}

/** Rolls so the dice total exactly `total`, without doubles, through the real roll command. */
function rollDiceTo(state: ReturnType<typeof makeState>, total: number) {
  for (let rng = 1; ; rng++) {
    const [a, b] = drawDice(rng)[0]
    if (a + b === total && a !== b) return rollDice({ ...state, rng })
  }
}

function rollingOnto(setup: (state: ReturnType<typeof makeState>) => void) {
  const state = makeState({ ownableIds: ['fantome'] })
  state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
  setup(state)
  const dice = drawDice(state.rng)[0]
  return { state, dice, total: dice[0] + dice[1] }
}

function landingOnDoping(dice: number[]) {
  const state = makeState()
  state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
  state.players.p1.position = board.indexOf('doping') - (dice[0] + dice[1])
  return { state, next: rollForTurn(state, dice) }
}

function rolling(doublesCount = 0) {
  const state = makeState({ ownableIds: ['gavora'] })
  state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount }
  return state
}

describe('the rolls of a turn', () => {
  it('records each roll and where it lands, and starts afresh each turn', () => {
    const first = rollForTurn(rolling(), [1, 2])
    expect(first.turnRolls).toEqual([{ dice: [1, 2], spaceId: board[3] }])
    expect(doublesThisTurn(first)).toBe(0)

    const handed = endTurn({ ...first, phase: { type: 'awaitingEndTurn', playerId: 'p1' } })
    expect(handed.turnRolls).toEqual([])
  })

  it('keeps earlier doubles and counts them', () => {
    const state = rolling()
    const once = rollForTurn(state, [2, 2])
    expect(doublesThisTurn(once)).toBe(1)

    const again = {
      ...once,
      phase: { type: 'awaitingRoll', playerId: 'p1', doublesCount: 1 } as const,
    }
    const twice = rollForTurn(again, [3, 3])
    expect(twice.turnRolls.map((roll) => roll.dice)).toEqual([
      [2, 2],
      [3, 3],
    ])
    expect(doublesThisTurn(twice)).toBe(2)
  })

  it('stops counting when doubles run out', () => {
    const state = rolling(1)
    state.turnRolls = [{ dice: [2, 2], spaceId: board[4] }]
    expect(doublesThisTurn(rollForTurn(state, [1, 2]))).toBe(0)
  })

  it('names where a third doubles would have landed, and marks it as sent off', () => {
    const state = rolling(2)
    state.turnRolls = [
      { dice: [2, 2], spaceId: board[4] },
      { dice: [3, 3], spaceId: board[10] },
    ]
    state.players.p1.position = 3
    const next = rollForTurn(state, [5, 5])

    expect(next.turnRolls.at(-1)).toEqual({ dice: [5, 5], spaceId: board[13] })
    expect(sentOffForDoubles(next)).toBe(true)
    expect(next.players.p1.position).toBe(board.indexOf('disqualification'))
  })
})

describe('landing on Doping', () => {
  it('sends the player to Disqualification, without a Start bonus', () => {
    const { state, next } = landingOnDoping([1, 2])

    expect(next.players.p1.position).toBe(board.indexOf('disqualification'))
    expect(next.players.p1.disqualified).toEqual({ turnsServed: 0 })
    expect(next.players.p1.money).toBe(state.players.p1.money)
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })

  it('ends the turn even on doubles', () => {
    expect(landingOnDoping([2, 2]).next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })
})

describe('a card disqualifying a player on doubles', () => {
  it('ends their turn instead of letting them roll again', () => {
    const state = makeState({ fortuneDeck: ['disqualified'] })
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
    state.players.p1.position = board.indexOf('fortune-1') - 2

    const moving = applyDrawnCard(rollForTurn(state, [1, 1]))

    expect(landToken(moving).phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
  })
})

describe('a token on its way', () => {
  it('moves the player, and does nothing else until it lands', () => {
    const { state, total } = rollingOnto((s) => {
      s.players.p1.position = 0
    })
    const moving = rollDice(state)

    expect(moving.phase.type).toBe('moving')
    expect(moving.players.p1.position).toBe(total)
    expect(moving.players.p1.money).toBe(state.players.p1.money)
    expect(activePlayerId(moving.phase)).toBe('p1')
  })

  it('takes rent only on landing', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome.ownerId = 'p2'
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
    state.players.p1.position = board.length - 2
    const moving = rollDiceTo(state, board.indexOf('fantome') + 2)

    expect(moving.players.p1.money).toBe(state.players.p1.money)
    expect(moving.players.p2.money).toBe(state.players.p2.money)

    const landed = landToken(moving)
    const rent = horseMap.get('fantome')!.horseRentPrice
    expect(landed.phase).toMatchObject({ type: 'rentDue', payment: { amount: rent } })
  })

  it('pays the Start bonus only on landing', () => {
    const state = makeState()
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
    state.players.p1.position = board.length - 3
    const moving = rollDiceTo(state, board.indexOf('finance-1') + 3)

    expect(moving.players.p1.money).toBe(state.players.p1.money)
    expect(moving.phase).toMatchObject({ startBonus: 4000 })
  })

  it('pays the Start bonus once, as the token crosses Start', () => {
    const state = makeState()
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
    state.players.p1.position = board.length - 3
    const crossed = collectStartBonus(rollDiceTo(state, board.indexOf('finance-1') + 3))

    expect(crossed.phase).toMatchObject({ type: 'moving', startBonus: 0 })
    expect(crossed.players.p1.money).toBe(state.players.p1.money + 4000)

    const landed = landToken(crossed)
    expect(landed.players.p1.money).toBe(state.players.p1.money + 4000)
  })

  it('credits the Start bonus on landing if the token never crossed it', () => {
    const state = makeState()
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
    state.players.p1.position = board.length - 3
    const landed = landToken(rollDiceTo(state, 3))

    expect(landed.players.p1.position).toBe(0)
    expect(landed.players.p1.money).toBe(state.players.p1.money + 4000)
  })

  it('moves a card’s player the same way, keeping its Start bonus for the landing', () => {
    const state = makeState({ fortuneDeck: ['back-to-start-with-money'] })
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
    const drawn = rollForTurn(state, [board.indexOf('fortune-1')])

    const moving = applyDrawnCard(drawn)
    expect(moving.phase).toMatchObject({ type: 'moving', byCard: true, startBonus: 4000 })
    expect(moving.players.p1.money).toBe(state.players.p1.money)

    expect(landToken(moving).players.p1.money).toBe(state.players.p1.money + 4000)
  })

  it('can only land while a token is moving', () => {
    expect(() => landToken(makeState())).toThrow('No token is on its way')
  })
})

describe('a drawn card waiting to be played', () => {
  it('says who drew it, where, and what it will do', () => {
    const state = landingOnFinance()
    const next = rollForTurn(state, [1, 1])

    expect(cardToShow(next)).toEqual({
      type: 'finance',
      cardId: 'lottery-win',
      playerId: 'p1',
      spaceId: 'finance-1',
      amount: 1000,
      after: {
        money: state.players.p1.money + 1000,
        position: board.indexOf('finance-1'),
        disqualified: false,
        skipTurns: 0,
      },
    })
    expect(next.lastRoll).toEqual([1, 1])
  })

  it('goes away once played', () => {
    expect(cardToShow(applyDrawnCard(rollForTurn(landingOnFinance(), [1, 1])))).toBeNull()
  })

  it('leads to the debt only once played', () => {
    const state = makeState({ financeDeck: ['contribution'] })
    state.phase = { type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 }
    state.players.p1.money = 10

    const drawn = rollForTurn(state, [1, 1])

    expect(drawn.phase.type).toBe('cardDrawn')
    expect(cardToShow(drawn)).toMatchObject({ cardId: 'contribution', amount: -4000 })
    expect(applyDrawnCard(drawn).phase).toMatchObject({ type: 'debt', reason: { kind: 'card' } })
  })

  it('can only be played while one is waiting', () => {
    expect(() => applyDrawnCard(makeState())).toThrow('No card is waiting to be played')
  })
})

describe('tracking net worth', () => {
  it('counts cash, spaces and preparations, and only the equity in a mortgage', () => {
    const state = makeState({ ownableIds: ['fantome', 'gavora', 'coach-1'] })
    expect(netWorth(state, 'p1')).toBe(5000)

    state.ownership.fantome = { ownerId: 'p1', mortgaged: false, raceLevel: 2 }
    expect(netWorth(state, 'p1')).toBe(5000 + 1200 + 2000)

    state.ownership.fantome = { ownerId: 'p1', mortgaged: false, raceLevel: 5 }
    expect(netWorth(state, 'p1')).toBe(5000 + 1200 + 4000 + 1100)

    state.ownership.fantome = { ownerId: null, mortgaged: false, raceLevel: 0 }
    state.ownership['coach-1'] = { ownerId: 'p1', mortgaged: true, raceLevel: 0 }
    expect(netWorth(state, 'p1')).toBe(5000 + 4000 - 2200)
  })

  it('notes the first round when the game starts', () => {
    const state = startGame(makeState())
    expect(state.worthHistory).toEqual([{ round: 1, worth: { p1: 5000, p2: 5000 } }])
  })

  it('notes each new round, but not every turn', () => {
    const started = startGame(makeState())
    const mid = endTurn({ ...started, phase: { type: 'awaitingEndTurn', playerId: 'p1' } })
    expect(mid.worthHistory).toHaveLength(1)

    const wrapped = endTurn({ ...mid, phase: { type: 'awaitingEndTurn', playerId: 'p2' } })
    expect(wrapped.worthHistory.map(({ round }) => round)).toEqual([1, 2])
  })

  it('takes a bankrupt player to zero and leaves them out from then on', () => {
    const state = makeState({
      players: [
        { id: 'p1', name: 'A' },
        { id: 'p2', name: 'B' },
        { id: 'p3', name: 'C' },
      ],
    })
    const started = startGame(state)
    const out = declareBankruptcy({
      ...started,
      phase: {
        type: 'debt',
        debtorId: 'p1',
        creditorId: 'p2',
        amount: 99999,
        resume: { type: 'awaitingEndTurn', playerId: 'p1' },
      },
    })
    expect(out.worthHistory.at(-1)!.worth.p1).toBe(0)

    const wrapped = endTurn({ ...out, phase: { type: 'awaitingEndTurn', playerId: 'p3' } })
    expect(wrapped.worthHistory.at(-1)!.worth).not.toHaveProperty('p1')
  })

  it('records how a player went out', () => {
    const state = makeState({ ownableIds: ['fantome'] })
    state.ownership.fantome = { ownerId: 'p2', mortgaged: false, raceLevel: 2 }
    state.round = 9
    const out = declareBankruptcy({
      ...state,
      phase: {
        type: 'debt',
        debtorId: 'p1',
        creditorId: 'p2',
        amount: 99999,
        resume: { type: 'awaitingEndTurn', playerId: 'p1' },
        reason: { kind: 'rent', spaceId: 'fantome' },
      },
    })
    expect(out.eliminations).toEqual([
      {
        playerId: 'p1',
        round: 9,
        creditorId: 'p2',
        reason: { kind: 'rent', spaceId: 'fantome' },
        raceLevel: 2,
      },
    ])
    expect(out.phase).toEqual({ type: 'gameOver', winnerId: 'p2' })
  })
})

describe('paying rent', () => {
  it('moves no money on landing, only when confirmed', () => {
    const due = rollForTurn(landingOnOwnedFantome(), [0, 1])

    expect(due.phase).toMatchObject({
      type: 'rentDue',
      payment: { payerId: 'p1', ownerId: 'p2', spaceId: 'fantome', amount: 40 },
    })
    expect(due.players.p1.money).toBe(5000)
    expect(due.players.p2.money).toBe(5000)

    const paid = payRent(due)
    expect(paid.players.p1.money).toBe(4960)
    expect(paid.players.p2.money).toBe(5040)
    expect(paid.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p1' })
    expect(paid.lastRent).toMatchObject({ amount: 40, payerBefore: 5000, ownerBefore: 5000 })
  })

  it('keeps the record until the turn is handed on', () => {
    const paid = payRent(rollForTurn(landingOnOwnedFantome(), [0, 1]))
    expect(endTurn(paid).lastRent).toBeNull()
  })

  it('goes straight to a debt when the player can not pay', () => {
    const state = landingOnOwnedFantome()
    state.players.p1.money = 10
    const next = rollForTurn(state, [0, 1])

    expect(next.phase.type).toBe('debt')
    expect(next.players.p1.money).toBe(10)
  })

  it('rolls again afterwards on doubles', () => {
    const state = landingOnOwnedFantome()
    state.players.p1.position = board.length - 1
    const paid = payRent(rollForTurn(state, [1, 1]))
    expect(paid.phase).toEqual({ type: 'awaitingRoll', playerId: 'p1', doublesCount: 1 })
  })

  it('asks only a person to confirm it, and is the payer’s move', () => {
    const due = rollForTurn(landingOnOwnedFantome(), [0, 1])
    expect(activePlayerId(due.phase)).toBe('p1')
    expect(rentToConfirm(due)).toMatchObject({ amount: 40 })

    const bot = { ...due, players: { ...due.players, p1: { ...due.players.p1, isBot: true } } }
    expect(rentToConfirm(bot)).toBeNull()
  })

  it('can only be paid while it is due', () => {
    expect(() => payRent(makeState())).toThrow('No rent is waiting to be paid')
  })
})

describe('auction with one bidder left', () => {
  it('sells to the last player the moment they bid', () => {
    const next = placeBid(auctionWithOnlyP1Left(), 'p1', 700)

    expect(next.ownership.fantome.ownerId).toBe('p1')
    expect(next.players.p1.money).toBe(5000 - 700)
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p2' })
  })

  it('records the sale until it has been shown', () => {
    const sold = placeBid(auctionWithOnlyP1Left(), 'p1', 700)

    expect(sold.lastAuction).toEqual({
      spaceId: 'fantome',
      winnerId: 'p1',
      amount: 700,
      cashBefore: 5000,
    })
    expect(acknowledgeAuction(sold).lastAuction).toBeNull()
    expect(endTurn(sold).lastAuction).toBeNull()
  })

  it('ends unsold when the last player passes without a bid', () => {
    const next = passAuction(auctionWithOnlyP1Left(), 'p1')

    expect(next.ownership.fantome.ownerId).toBeNull()
    expect(next.phase).toEqual({ type: 'awaitingEndTurn', playerId: 'p2' })
  })
})

describe('skipping turns', () => {
  it('passes over a player with a turn to sit out and uses it up', () => {
    const next = endTurn(threeSeats('p1', { p2: 1 }))

    expect(next.phase).toEqual({ type: 'awaitingRoll', playerId: 'p3', doublesCount: 0 })
    expect(next.players.p2.skipTurns).toBe(0)
  })

  it('makes a player sit out one turn per skip', () => {
    const state = threeSeats('p1', { p2: 2 })

    const afterFirst = endTurn(state)
    expect(afterFirst.players.p2.skipTurns).toBe(1)

    const afterThird = endTurn({
      ...afterFirst,
      phase: { type: 'awaitingEndTurn', playerId: 'p1' },
    })
    expect(afterThird.phase).toMatchObject({ playerId: 'p3' })
    expect(afterThird.players.p2.skipTurns).toBe(0)

    const afterFourth = endTurn({
      ...afterThird,
      phase: { type: 'awaitingEndTurn', playerId: 'p1' },
    })
    expect(afterFourth.phase).toMatchObject({ playerId: 'p2' })
  })

  it('starts a new round when the wrap happens while passing over a player', () => {
    const next = endTurn(threeSeats('p3', { p1: 1 }))

    expect(next.phase).toMatchObject({ playerId: 'p2' })
    expect(next.round).toBe(2)
  })

  it('gives the turn straight back when everyone else is sitting out', () => {
    const next = endTurn(threeSeats('p1', { p2: 1, p3: 1 }))

    expect(next.phase).toMatchObject({ playerId: 'p1' })
    expect(next.players.p2.skipTurns).toBe(0)
    expect(next.players.p3.skipTurns).toBe(0)
    expect(next.round).toBe(2)
  })

  it('counts laps around the table when players sit out several turns', () => {
    const next = endTurn(threeSeats('p1', { p1: 1, p2: 2, p3: 2 }))

    expect(next.phase).toMatchObject({ playerId: 'p1' })
    expect(next.players.p1.skipTurns).toBe(0)
    expect(next.players.p2.skipTurns).toBe(0)
    expect(next.players.p3.skipTurns).toBe(0)
    expect(next.round).toBe(3)
  })

  it('passes over a sitting-out player after a bankruptcy too', () => {
    const state = threeSeats('p1', { p2: 1 })
    state.phase = {
      type: 'debt',
      debtorId: 'p1',
      creditorId: 'bank',
      amount: 1,
      resume: { type: 'awaitingEndTurn', playerId: 'p1' },
    }

    const next = declareBankruptcy(state)

    expect(next.phase).toMatchObject({ playerId: 'p3' })
    expect(next.players.p2.skipTurns).toBe(0)
  })
})

describe('round tracking through bankruptcy', () => {
  const threePlayers = [
    { id: 'p1', name: 'A' },
    { id: 'p2', name: 'B' },
    { id: 'p3', name: 'C' },
  ]

  function bankrupt(debtorId: string) {
    const state = makeState({ players: threePlayers })
    state.phase = {
      type: 'debt',
      debtorId,
      creditorId: 'bank',
      amount: 1000,
      resume: { type: 'awaitingEndTurn', playerId: debtorId },
    }
    return declareBankruptcy(state)
  }

  it('keeps the round when the next player is later in the order', () => {
    expect(bankrupt('p1').round).toBe(1)
  })

  it('starts a new round when the last seat goes bankrupt and play wraps', () => {
    const next = bankrupt('p3')
    expect(next.phase).toEqual({ type: 'awaitingRoll', playerId: 'p1', doublesCount: 0 })
    expect(next.round).toBe(2)
  })
})
