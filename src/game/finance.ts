import {
  financeCardMap,
  type FinanceAction,
  type FinanceCard,
  type FinanceCardId,
} from '@/data/finance'
import type { DeckState, GameState, PlayerId } from './gameState'
import { countRacePreparations, countSeasonalRacePreparations } from './race'
import { rng } from './rng'

/** Reshuffles the discard pile back into the deck once it runs out. */
function refillIfEmpty(deck: DeckState<FinanceCardId>): DeckState<FinanceCardId> {
  if (deck.deck.length > 0) return deck
  return { deck: [...deck.discardPile], discardPile: [] }
}

/**
 * Draws the next finance card, consuming the state's seeded RNG so the same seed plus the
 * same sequence of commands always draws the same card.
 */
export function drawFinanceCard(state: GameState): { cardId: FinanceCardId; state: GameState } {
  const deck = refillIfEmpty(state.finance)
  const [sample, nextRng] = rng(state.rng)
  const index = Math.floor(sample * deck.deck.length)
  const cardId = deck.deck[index]
  const remaining = deck.deck.filter((_, i) => i !== index)

  return {
    cardId,
    state: {
      ...state,
      rng: nextRng,
      finance: { deck: remaining, discardPile: [...deck.discardPile, cardId] },
    },
  }
}

/** A card id for UI preview only (e.g. hovering a board space) — not a real, state-tracked draw. */
export function previewFinanceCardId(): FinanceCardId {
  const ids = Array.from(financeCardMap.keys())
  return ids[Math.floor(Math.random() * ids.length)]
}

function actionsOf(card: FinanceCard): readonly FinanceAction[] {
  return 'actions' in card ? card.actions : [card]
}

function modifierCount(
  state: GameState,
  playerId: PlayerId,
  modifier: FinanceAction['modifier'],
): number {
  switch (modifier) {
    case 'per-player':
      return state.turnOrder.length - 1
    case 'per-race-preparation':
      return countRacePreparations(state, playerId)
    case 'per-seasonal-race-preparation':
      return countSeasonalRacePreparations(state, playerId)
    case undefined:
      return 1
  }
}

/**
 * Pays `amountEach` from every other player to `payeeId`, each capped at what they currently
 * have (a player who can't fully afford a birthday gift still gives what they can, rather
 * than being pushed into debt over pocket change).
 */
function collectFromEveryPlayer(
  state: GameState,
  payeeId: PlayerId,
  amountEach: number,
): { state: GameState; collected: number } {
  const players = { ...state.players }
  let collected = 0

  for (const id of state.turnOrder) {
    if (id === payeeId) continue
    const payment = Math.min(players[id].money, amountEach)
    players[id] = { ...players[id], money: players[id].money - payment }
    collected += payment
  }

  return { state: { ...state, players }, collected }
}

/**
 * Resolves a finance card's effect. Player-to-player transfers (e.g. birthday) are applied
 * directly to `state`; everything else nets out to `amount`, which the caller applies to the
 * drawing player's own balance (negative amounts may need to interrupt for debt).
 */
export function applyFinanceCard(
  state: GameState,
  playerId: PlayerId,
  cardId: FinanceCardId,
): { state: GameState; amount: number } {
  const card = financeCardMap.get(cardId)
  if (!card) {
    throw new Error(`Finance card with ID ${cardId} not found`)
  }

  let next = state
  let amount = 0

  for (const action of actionsOf(card)) {
    if (action.modifier === 'per-player') {
      const { state: afterCollection, collected } = collectFromEveryPlayer(
        next,
        playerId,
        action.amount,
      )
      next = afterCollection
      amount += action.type === 'income' ? collected : -collected
      continue
    }

    const count = modifierCount(next, playerId, action.modifier)
    const total = action.amount * count
    amount += action.type === 'income' ? total : -total
  }

  return { state: next, amount }
}
