import { motion } from 'motion/react'
import { doublesThisTurn, MAX_CONSECUTIVE_DOUBLES } from '@/game/engine'
import type { GameState, PlayerId } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { DieFace } from '@/ui/board/DieFace'
import { playerColor } from '@/ui/playerColors'

const TONE = [
  { title: 'text-doubles', chip: 'bg-doubles', glow: 'var(--color-doubles)' },
  { title: 'text-doubles-warn', chip: 'bg-doubles-warn', glow: 'var(--color-doubles-warn)' },
  { title: 'text-loss', chip: 'bg-loss', glow: 'var(--color-loss)' },
]

/** Doubles in the board's centre: the rolled dice, the run so far, and what comes next. */
export function DoublesStage({ state, playerId }: { state: GameState; playerId: PlayerId }) {
  const { t, number } = useI18n()
  const count = doublesThisTurn(state)
  const out = count >= MAX_CONSECUTIVE_DOUBLES
  const tone = TONE[Math.min(count, TONE.length) - 1]
  const { name } = state.players[playerId]
  const dice = state.turnRolls.at(-1)?.dice ?? []
  const seat = playerColor(state, playerId)

  const stage = (['first', 'second', 'third'] as const)[count - 1]
  return (
    <motion.div
      className="flex flex-col items-center gap-3 text-center"
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: [0.85, 1.05, 1] }}
      transition={{ duration: 0.35 }}
    >
      <span className={`type-heading text-[2.75rem] ${tone.title}`}>
        {t(`doubles.${stage}.title`)}
      </span>
      <span className="type-label text-felt-text">
        {t(out ? 'doubles.outLabel' : 'doubles.label')}
      </span>
      <span className="flex gap-2">
        {(['left', 'right'] as const).map((die, i) => (
          <span
            key={die}
            className="rounded-[26%]"
            style={{ boxShadow: `0 0 0 5px color-mix(in oklab, ${tone.glow} 45%, transparent)` }}
          >
            <DieFace value={dice[i] ?? 1} size={52} seatColor={seat} />
          </span>
        ))}
      </span>
      <ul className="flex gap-2">
        {Array.from({ length: MAX_CONSECUTIVE_DOUBLES }, (_, i) => {
          const roll = state.turnRolls[i]
          if (roll) {
            return (
              <li
                key={i}
                className={`rounded-full px-4 py-1 text-sm font-semibold text-card-ink ${tone.chip} ${out ? 'text-page' : ''}`}
              >
                {roll.dice.join(' + ')}
              </li>
            )
          }
          const danger = i === MAX_CONSECUTIVE_DOUBLES - 1 && count === i
          return (
            <li
              key={i}
              className={`rounded-full border border-dashed px-4 py-1 text-sm ${danger ? 'border-loss font-semibold text-loss' : 'border-white/25 text-felt-text'}`}
            >
              {danger ? t('doubles.nextOut') : number(i + 1)}
            </li>
          )
        })}
      </ul>
      <span className={`text-sm font-medium ${count === 1 ? 'text-ink' : tone.title}`}>
        {t(`doubles.${stage}.line`, { name })}
      </span>
    </motion.div>
  )
}
