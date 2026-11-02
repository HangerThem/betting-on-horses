import { AnimatePresence, motion } from 'motion/react'
import { MAX_CONSECUTIVE_DOUBLES } from '@/game/engine'
import type { GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useDice } from '@/store/dice'

/** Doubles called out over the dice as they settle, with a warning when one more would end it. */
export function DoublesFlash({ state }: { state: GameState }) {
  const { t } = useI18n()
  const settled = useDice((d) => d.status === 'settled')
  const results = useDice((d) => d.results)
  const rollId = useDice((d) => d.rollId)
  const isDoubles = settled && results.length === 2 && results[0] === results[1]

  const { phase } = state
  const count = phase.type === 'moving' ? phase.doublesCount : 0
  const sentOff = phase.type === 'awaitingEndTurn' && state.players[phase.playerId].disqualified
  const warning = count === MAX_CONSECUTIVE_DOUBLES - 1

  return (
    <AnimatePresence>
      {isDoubles && (
        <motion.div
          key={rollId}
          className={`pointer-events-none absolute top-[14%] z-40 rounded-full px-4 py-1.5 type-name text-xl whitespace-nowrap shadow-xl shadow-black/40 ${sentOff || warning ? 'bg-loss text-page' : 'bg-card text-card-ink'}`}
          initial={{ opacity: 0, scale: 0.5, y: 12 }}
          animate={{ opacity: 1, scale: [0.5, 1.15, 1], y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35 }}
        >
          {t(sentOff ? 'dice.doublesOut' : warning ? 'dice.doublesWarning' : 'dice.doubles')}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
