import { motion } from 'motion/react'
import { doublesThisTurn, MAX_CONSECUTIVE_DOUBLES } from '@/game/engine'
import type { GameState, PlayerId } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { DieSlot } from '@/ui/board/DieSlot'
import { LandingLine } from '@/ui/board/LandingLine'
import type { MoveTrail } from '@/ui/board/moveTrail'
import { DICE_PARK_MS } from '@/ui/motion'
import { playerColor } from '@/ui/playerColors'

const TONE = [
  { title: 'text-doubles', chip: 'bg-doubles', glow: 'var(--color-doubles)' },
  { title: 'text-doubles-warn', chip: 'bg-doubles-warn', glow: 'var(--color-doubles-warn)' },
  { title: 'text-loss', chip: 'bg-loss', glow: 'var(--color-loss)' },
]

// The dice go first: everything else comes in around them once they've arrived.
const REVEAL_S = DICE_PARK_MS / 1000

function Reveal({
  order,
  className,
  children,
}: {
  order: number
  className?: string
  children: React.ReactNode
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: REVEAL_S + order * 0.07, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

/** Doubles in the board's centre: the rolled dice, the run so far, and what comes next. */
export function DoublesStage({
  state,
  playerId,
  trail,
}: {
  state: GameState
  playerId: PlayerId
  trail: MoveTrail
}) {
  const { t, number } = useI18n()
  const count = doublesThisTurn(state)
  const out = count >= MAX_CONSECUTIVE_DOUBLES
  const tone = TONE[Math.min(count, TONE.length) - 1]
  const { name } = state.players[playerId]
  const dice = state.turnRolls.at(-1)?.dice ?? []
  const seat = playerColor(state, playerId)

  const stage = (['first', 'second', 'third'] as const)[count - 1]
  return (
    <div className="flex max-w-88 flex-col items-center gap-3 text-center">
      <Reveal order={0}>
        <span className={`type-heading text-[2.75rem] ${tone.title}`}>
          {t(`doubles.${stage}.title`)}
        </span>
      </Reveal>
      <Reveal order={1}>
        <span className="type-label text-felt-text">
          {t(out ? 'doubles.outLabel' : 'doubles.label')}
        </span>
      </Reveal>
      <span className="flex gap-2">
        {(['left', 'right'] as const).map((die, i) => (
          <span key={die} className="relative rounded-[26%]">
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-[26%]"
              style={{ boxShadow: `0 0 0 5px color-mix(in oklab, ${tone.glow} 45%, transparent)` }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25, delay: REVEAL_S }}
            />
            <DieSlot value={dice[i] ?? 1} seatColor={seat} rotate={i === 0 ? -5 : 7} />
          </span>
        ))}
      </span>
      <Reveal order={2} className="text-ink">
        <LandingLine trail={trail} />
      </Reveal>
      <Reveal order={3}>
        <ul className="flex gap-2">
          {Array.from({ length: MAX_CONSECUTIVE_DOUBLES }, (_, i) => {
            const roll = state.turnRolls[i]
            if (roll) {
              return (
                <li
                  key={i}
                  className={`rounded-full px-4 py-1 text-sm font-semibold text-page ${tone.chip}`}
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
      </Reveal>
      <Reveal order={4}>
        <span className={`text-sm font-medium ${count === 1 ? 'text-ink' : tone.title}`}>
          {t(`doubles.${stage}.line`, { name })}
        </span>
      </Reveal>
    </div>
  )
}
