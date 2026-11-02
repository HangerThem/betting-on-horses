import { useEffect, useRef, useState } from 'react'
import type { GameState, PlayerId } from '@/game/gameState'
import { DESTINATION_PAUSE_MS, TOKEN_HOP_MS } from '@/ui/motion'

// Where each token is drawn. The engine moves a player in one go; the board shows the token
// hopping there tile by tile, so passing Start is visible. Display only: nothing here feeds
// back into the game.
export interface ShownPositions {
  // The round these positions were last synced in; a lower round means a new game.
  round: number
  positions: Record<PlayerId, number>
}

export function shownPositionsOf(state: GameState | null): ShownPositions {
  return {
    round: state?.round ?? 0,
    positions: Object.fromEntries(
      Object.values(state?.players ?? {}).map((player) => [player.id, player.position]),
    ),
  }
}

/** One hop of every token still away from its real position, the shorter way round the
 * board (dice and cards move forward; "go back" cards move back a few spaces). Tokens jump
 * instead of hopping when hopping would be wrong: sent to disqualification, a player the
 * board hasn't seen, or a new game. Returns `shown` itself once everything has arrived. */
export function hopTowards(shown: ShownPositions, state: GameState, boardSize: number) {
  if (state.round < shown.round) return shownPositionsOf(state)

  let changed = false
  const positions = { ...shown.positions }
  for (const player of Object.values(state.players)) {
    const from = positions[player.id]
    const to = player.position
    if (from === to) continue
    changed = true

    if (from === undefined || player.disqualified) {
      positions[player.id] = to
      continue
    }
    const forward = (to - from + boardSize) % boardSize
    const step = forward <= boardSize - forward ? 1 : -1
    positions[player.id] = (from + step + boardSize) % boardSize
  }

  if (!changed && shown.round === state.round) return shown
  return { round: state.round, positions }
}

/** Shown token positions for `state`, hopping one tile per TOKEN_HOP_MS toward the real ones. */
export function useHoppingPositions(
  state: GameState | null,
  boardSize: number,
  // Tokens wait while this is set, and rest this long before setting off.
  { hold = false, pauseMs = DESTINATION_PAUSE_MS }: { hold?: boolean; pauseMs?: number } = {},
): Record<PlayerId, number> {
  const [shown, setShown] = useState(() => shownPositionsOf(state))
  // Tokens at rest pause before setting off, so the destination can be seen first.
  const atRest = useRef(true)

  useEffect(() => {
    if (!state || hold) return
    const next = hopTowards(shown, state, boardSize)
    if (next === shown) {
      atRest.current = true
      return
    }
    const delay = atRest.current ? pauseMs : TOKEN_HOP_MS
    const timer = setTimeout(() => {
      atRest.current = false
      setShown(next)
    }, delay)
    return () => clearTimeout(timer)
  }, [state, shown, boardSize, hold, pauseMs])

  return shown.positions
}
