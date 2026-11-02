import { useEffect, useRef } from 'react'
import { board } from '@/data/board'
import { decideBotCommand } from '@/game/bot'
import { cardToShow, nextDice, sentOffForDoubles } from '@/game/engine'
import { activePlayerId, type GameState } from '@/game/gameState'
import { useDice } from '@/store/dice'
import { useGame } from '@/store/game'
import { useMenu } from '@/store/menu'
import { BOT_RENT_MS, BOT_THINK_MS, DESTINATION_PAUSE_MS, TOKEN_HOP_MS } from '@/ui/motion'

/** How long the board needs to finish hopping tokens from `prev` to `state`. */
function hopTime(prev: GameState | null, state: GameState): number {
  if (!prev) return 0
  let steps = 0
  for (const player of Object.values(state.players)) {
    const from = prev.players[player.id]?.position ?? player.position
    const forward = (player.position - from + board.length) % board.length
    steps = Math.max(steps, Math.min(forward, board.length - forward))
  }
  return steps === 0 ? 0 : DESTINATION_PAUSE_MS + steps * TOKEN_HOP_MS
}

/**
 * Plays the seats marked as bots while the game page is open: whenever the game is waiting on a
 * bot and the dice are at rest, it thinks for a moment and makes its move. Nothing is stored
 * between moves, so a reloaded page simply picks the game up again.
 */
export function useBotDriver() {
  const state = useGame((s) => s.state)
  const playBotCommand = useGame((s) => s.playBotCommand)
  const diceStatus = useDice((s) => s.status)
  const rollThrow = useDice((s) => s.roll)
  const paused = useMenu((s) => s.open || s.styleOpen)

  const shown = useRef<GameState | null>(null)
  const boardBusyUntil = useRef(0)

  useEffect(() => {
    if (!state || paused) return
    if (shown.current !== state) {
      boardBusyUntil.current = Math.max(
        boardBusyUntil.current,
        performance.now() + hopTime(shown.current, state),
      )
      shown.current = state
    }

    // A drawn card has to be shown first; the sheet plays it when it's done.
    if (cardToShow(state)) return
    // A moving token lands by itself, when the board says it has arrived.
    if (state.phase.type === 'moving') return
    // The auction's result is showing; the sheet clears it.
    if (state.lastAuction) return
    // Someone's reading how their offer went; a bot's move would pull the table out from under it.
    if (state.lastTradeResult) return

    const activeId = activePlayerId(state.phase)
    if (!activeId || !state.players[activeId].isBot || diceStatus !== 'idle') return
    const command = decideBotCommand(state)
    if (!command) return

    // A bot's rent stays up long enough to read, like a person's until they press Pay.
    const think =
      state.phase.type === 'rentDue' || state.phase.type === 'feeDue' || sentOffForDoubles(state)
        ? BOT_RENT_MS
        : BOT_THINK_MS
    const wait = Math.max(think, boardBusyUntil.current - performance.now())
    const timer = setTimeout(() => {
      if (command.type === 'roll') rollThrow({ values: nextDice(state), seed: state.rng })
      else playBotCommand(command)
    }, wait)
    return () => clearTimeout(timer)
  }, [state, diceStatus, rollThrow, playBotCommand, paused])
}
