import type { HorseId } from '@/data/horses'
import { mortgageSpace, mortgageValue } from './engine'
import type { DebtPhase, GameState, OwnableId, RaceLevel, RaisedCash } from './gameState'
import { preparationRefund, sellRacePreparation } from './race'

function requireDebt(state: GameState): DebtPhase {
  if (state.phase.type !== 'debt') throw new Error('Not awaiting a debt payment')
  return state.phase
}

/** Cash raised for the current debt so far. */
export function raisedCash(phase: DebtPhase): number {
  return (phase.raised ?? []).reduce((total, step) => total + step.amount, 0)
}

function withStep(state: GameState, phase: DebtPhase, step: RaisedCash): GameState {
  return { ...state, phase: { ...phase, raised: [...(phase.raised ?? []), step] } }
}

/** Sells a preparation towards the debt, remembering it so it can be taken back. */
export function raiseBySelling(state: GameState, horseId: HorseId): GameState {
  const phase = requireDebt(state)
  const level = state.ownership[horseId].raceLevel
  const amount = level > 0 ? preparationRefund(horseId, level) : 0
  const sold = sellRacePreparation(state, phase.debtorId, horseId)
  return withStep(sold, phase, { kind: 'sell', horseId, level, amount })
}

/** Mortgages a space towards the debt, remembering it so it can be taken back. */
export function raiseByMortgaging(state: GameState, spaceId: OwnableId): GameState {
  const phase = requireDebt(state)
  const mortgaged = mortgageSpace(state, phase.debtorId, spaceId)
  return withStep(mortgaged, phase, { kind: 'mortgage', spaceId, amount: mortgageValue(spaceId) })
}

/** Whether a step can still be taken back exactly: the asset has to be just as the step left it,
 * and the cash it raised still there. */
export function canUndoRaise(state: GameState, step: RaisedCash): boolean {
  const phase = requireDebt(state)
  if (state.players[phase.debtorId].money < step.amount) return false
  if (step.kind === 'mortgage') {
    const ownership = state.ownership[step.spaceId]
    return ownership.ownerId === phase.debtorId && ownership.mortgaged
  }
  const ownership = state.ownership[step.horseId]
  return (
    ownership.ownerId === phase.debtorId &&
    !ownership.mortgaged &&
    ownership.raceLevel === step.level - 1
  )
}

/** Takes a step back at exactly what it raised, not at the price of buying it again: nothing has
 * happened in the game since, the player is only deciding how to pay. */
export function undoRaise(state: GameState, step: RaisedCash): GameState {
  const phase = requireDebt(state)
  if (!(phase.raised ?? []).includes(step)) throw new Error('That step was not taken')
  if (!canUndoRaise(state, step)) throw new Error('That step can no longer be taken back')

  const debtor = state.players[phase.debtorId]
  const spaceId = step.kind === 'sell' ? step.horseId : step.spaceId
  const ownership = state.ownership[spaceId]
  const restored =
    step.kind === 'sell'
      ? { ...ownership, raceLevel: step.level as RaceLevel }
      : { ...ownership, mortgaged: false }

  return {
    ...state,
    players: {
      ...state.players,
      [debtor.id]: { ...debtor, money: debtor.money - step.amount },
    },
    ownership: { ...state.ownership, [spaceId]: restored },
    phase: { ...phase, raised: (phase.raised ?? []).filter((other) => other !== step) },
  }
}
