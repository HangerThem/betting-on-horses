import { AnimatePresence, motion } from 'motion/react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Navigate } from 'react-router'
import { nextDice } from '@/game/engine'
import type { GameState } from '@/game/gameState'
import { useBotDriver } from '@/hooks/useBotDriver'
import { useIsPhone } from '@/hooks/useIsPhone'
import { useI18n } from '@/i18n/useI18n'
import { diceTotal, useDice } from '@/store/dice'
import { useGame } from '@/store/game'
import { ActionPanel } from '@/ui/ActionPanel'
import { Board } from '@/ui/Board'
import { FlightLayer } from '@/ui/effects/FlightLayer'
import { Button } from '@/ui/inputs/Button'
import { DICE_FADE_MS, GAME_OVER_PAUSE_MS } from '@/ui/motion'
import { PhoneGame } from '@/ui/phone/PhoneGame'
import { PlayersPanel } from '@/ui/PlayersPanel'
import { GameOverScreen } from '@/ui/gameover/GameOverScreen'
import { GameHeader } from '@/ui/layout/GameHeader'
import { AnytimePanel, HeldCardsPanel, TableLogPanel, TurnPanel } from '@/ui/layout/SidePanels'

// Three.js + the Rapier physics engine are ~1 MB gzipped, so they load on demand.
const loadDiceOverlay = () => import('@/dice/DiceOverlay')
const DiceOverlay = lazy(loadDiceOverlay)

// How long the settled dice stay where they landed before moving under the title.
const RESULT_LINGER_MS = 900

export function GamePage() {
  const { status, target, results, rollId, parked, roll, dismiss } = useDice()
  const { t, number } = useI18n()
  const state = useGame((s) => s.state)
  const rollDice = useGame((s) => s.rollDice)

  const appliedRollId = useRef(0)
  const [revealed, setRevealed] = useState<GameState | null>(null)
  useBotDriver()
  const isPhone = useIsPhone()

  useEffect(() => {
    if (status !== 'settled') return
    const timer = setTimeout(dismiss, RESULT_LINGER_MS)
    return () => clearTimeout(timer)
  }, [status, dismiss])

  // Plays the turn once the throw has settled, exactly once, and only while the game is still
  // on the RNG state the throw was drawn from: the engine then draws the same dice the throw
  // showed.
  useEffect(() => {
    if (status !== 'settled') return
    if (rollId === appliedRollId.current) return
    appliedRollId.current = rollId
    if (state?.phase.type === 'awaitingRoll' && state.rng === target?.seed) {
      rollDice()
    }
  }, [status, rollId, target, state, rollDice])

  // The last bankruptcy plays out on the board before the game over screen takes over.
  useEffect(() => {
    if (state?.phase.type !== 'gameOver') return
    const timer = setTimeout(() => setRevealed(state), GAME_OVER_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [state])

  // No game in progress (never started, or "New game" was pressed): back to setup.
  if (!state) return <Navigate to="/" replace />

  if (state.phase.type === 'gameOver' && revealed === state) {
    return <GameOverScreen state={state} winnerId={state.phase.winnerId} />
  }

  const canRoll = state.phase.type === 'awaitingRoll' && !state.players[state.phase.playerId].isBot

  const rollButton = (
    <Button
      size="large"
      cover="full"
      onClick={() => roll({ values: nextDice(state), seed: state.rng })}
      onPointerEnter={loadDiceOverlay}
      onFocus={loadDiceOverlay}
      disabled={!canRoll || status === 'rolling'}
    >
      {status === 'rolling' ? t('dice.rolling') : t('dice.roll')}
    </Button>
  )

  return (
    <>
      {isPhone ? (
        <PhoneGame state={state} rollButton={rollButton} />
      ) : (
        <div className="flex h-screen flex-col">
          <GameHeader state={state} />

          <div className="grid min-h-0 flex-1 grid-cols-[17rem_minmax(0,1fr)_19rem] gap-4 px-2.5 pb-2.5">
            <aside className="flex min-h-0 flex-col gap-4 overflow-y-auto">
              <PlayersPanel state={state} />
              <TableLogPanel />
            </aside>

            {/* The board is the largest square that fits the middle column. */}
            <div className="@container-size flex min-h-0 items-center justify-center">
              <div className="size-[min(100cqw,100cqh)]">
                <Board state={state} />
              </div>
            </div>

            <aside className="flex min-h-0 flex-col gap-4 overflow-y-auto">
              <TurnPanel state={state}>
                {rollButton}
                <output aria-live="polite" className="min-h-6 px-1 text-sm">
                  <AnimatePresence mode="wait">
                    {results.length > 0 && (
                      <motion.span
                        key={rollId}
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        className="inline-block"
                      >
                        {t('dice.rolled')} <strong>{number(diceTotal(results))}</strong>
                        {results.length > 1 && (
                          <span className="text-muted"> ({results.join(' + ')})</span>
                        )}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </output>
              </TurnPanel>
              <ActionPanel state={state} />
              <AnytimePanel state={state} />
              <HeldCardsPanel state={state} />
            </aside>
          </div>
        </div>
      )}

      <FlightLayer />

      <AnimatePresence>
        {(status !== 'idle' || parked) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DICE_FADE_MS / 1000 }}
          >
            <Suspense fallback={null}>
              <DiceOverlay />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
