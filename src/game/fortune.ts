import { board } from '@/data/board'
import {
  fortuneCardMap,
  type FortuneCardId,
  type FortuneEffect,
  type SpaceTarget,
} from '@/data/fortune'
import { getSpace } from '@/data/spaces'
import type { DeckState, GameState, PlayerId } from './gameState'
import { movePlayerBy } from './movement'
import { rng } from './rng'

/** Reshuffles the discard pile back into the deck once it runs out. */
function refillIfEmpty(deck: DeckState<FortuneCardId>): DeckState<FortuneCardId> {
  if (deck.deck.length > 0) return deck
  return { deck: [...deck.discardPile], discardPile: [] }
}

/**
 * Draws the next fortune card, consuming the state's seeded RNG so the same seed plus the
 * same sequence of commands always draws the same card.
 */
export function drawFortuneCard(state: GameState): { cardId: FortuneCardId; state: GameState } {
  const deck = refillIfEmpty(state.fortune)
  const [sample, nextRng] = rng(state.rng)
  const index = Math.floor(sample * deck.deck.length)
  const cardId = deck.deck[index]
  const remaining = deck.deck.filter((_, i) => i !== index)

  return {
    cardId,
    state: {
      ...state,
      rng: nextRng,
      fortune: { deck: remaining, discardPile: [...deck.discardPile, cardId] },
    },
  }
}

/** A card id for UI preview only (e.g. hovering a board space) — not a real, state-tracked draw. */
export function previewFortuneCardId(): FortuneCardId {
  const ids = Array.from(fortuneCardMap.keys())
  return ids[Math.floor(Math.random() * ids.length)]
}

function resolveTargetIndex(
  target: SpaceTarget,
  from: number,
  direction: 'forward' | 'backward',
): number {
  if ('id' in target) {
    return board.indexOf(target.id)
  }
  if ('index' in target) {
    return target.index < 0 ? board.length + target.index : target.index
  }

  // Nearest space of a type, searching outward from `from` in `direction` and wrapping.
  const step = direction === 'forward' ? 1 : -1
  for (let offset = 1; offset <= board.length; offset++) {
    const index = (((from + step * offset) % board.length) + board.length) % board.length
    if (getSpace(board[index]).type === target.nearest) return index
  }
  throw new Error(`No space of type "${target.nearest}" found on the board`)
}

/** Signed step count from `from` to `to`, moving in `direction` around the circular board. */
function signedSteps(from: number, to: number, direction: 'forward' | 'backward'): number {
  const boardLength = board.length
  if (direction === 'forward') {
    return (((to - from) % boardLength) + boardLength) % boardLength
  }
  return -((((from - to) % boardLength) + boardLength) % boardLength)
}

/** Sends a player straight to Disqualification. Never collects the Start bonus. */
export function disqualifyPlayer(state: GameState, playerId: PlayerId): GameState {
  const player = state.players[playerId]
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...player,
        position: board.indexOf('disqualification'),
        disqualified: { turnsServed: 0 },
      },
    },
  }
}

export interface FortuneCardOutcome {
  state: GameState
  /** Net money delta for the drawing player, left for the caller to apply (may trigger debt). */
  amount: number
}

function applyEffect(
  outcome: FortuneCardOutcome,
  playerId: PlayerId,
  effect: FortuneEffect,
): FortuneCardOutcome {
  const { state } = outcome
  const player = state.players[playerId]

  switch (effect.type) {
    case 'move': {
      const targetIndex = resolveTargetIndex(effect.to, player.position, effect.direction)
      const steps = signedSteps(player.position, targetIndex, effect.direction)
      const { state: moved } = movePlayerBy(state, playerId, steps, effect.passStart)
      return { ...outcome, state: moved }
    }
    case 'move-steps': {
      const { state: moved } = movePlayerBy(state, playerId, effect.steps, effect.passStart)
      return { ...outcome, state: moved }
    }
    case 'income':
      return { ...outcome, state, amount: outcome.amount + effect.amount }
    case 'payment':
      return { ...outcome, state, amount: outcome.amount - effect.amount }
    case 'skip-turns':
      return {
        ...outcome,
        state: {
          ...state,
          players: {
            ...state.players,
            [playerId]: { ...player, skipTurns: player.skipTurns + effect.turns },
          },
        },
      }
    case 'disqualify':
      return { ...outcome, state: disqualifyPlayer(state, playerId) }
  }
}

/** Resolves a drawn fortune card: applies its effects, or adds it to the player's hand if kept. */
export function applyFortuneCard(
  state: GameState,
  playerId: PlayerId,
  cardId: FortuneCardId,
): FortuneCardOutcome {
  const card = fortuneCardMap.get(cardId)
  if (!card) {
    throw new Error(`Fortune card with ID ${cardId} not found`)
  }

  if (card.keep) {
    const player = state.players[playerId]
    return {
      amount: 0,
      state: {
        ...state,
        players: {
          ...state.players,
          [playerId]: { ...player, heldCards: [...player.heldCards, cardId] },
        },
      },
    }
  }

  return card.effects.reduce<FortuneCardOutcome>(
    (outcome, effect) => applyEffect(outcome, playerId, effect),
    { state, amount: 0 },
  )
}

/** Spends a held cancel-disqualification card to immediately clear disqualified status. */
export function spendCancelDisqualificationCard(state: GameState, playerId: PlayerId): GameState {
  const player = state.players[playerId]
  const cardIndex = player.heldCards.indexOf('cancel-disqualification')
  if (cardIndex === -1) {
    throw new Error(`Player ${playerId} does not hold a cancel-disqualification card`)
  }

  const heldCards = player.heldCards.filter((_, i) => i !== cardIndex)

  return {
    ...state,
    fortune: {
      ...state.fortune,
      discardPile: [...state.fortune.discardPile, 'cancel-disqualification'],
    },
    players: {
      ...state.players,
      [playerId]: { ...player, heldCards, disqualified: null },
    },
  }
}
