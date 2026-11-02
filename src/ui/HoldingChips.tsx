import { motion } from 'motion/react'
import { useState } from 'react'
import { board } from '@/data/board'
import { horseMap, type HorseId } from '@/data/horses'
import { getSpace, type SpaceId } from '@/data/spaces'
import { ownsStable } from '@/game/race'
import type { GameState, OwnableId, PlayerId } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { HOLDING_PULSE_MS } from '@/ui/motion'
import { spaceColor } from '@/ui/spaceColor'

const CHIP = 'block h-3.5 w-2.5 rounded-[3px]'

function inFullStable(state: GameState, playerId: PlayerId, id: SpaceId): boolean {
  const horse = horseMap.get(id as HorseId)
  return horse !== undefined && ownsStable(state, playerId, horse.stableId)
}

/** One chip per owned space, in board order: filled while earning, an outline while mortgaged. A
 * chip that's just changed hands pulses, so a deal can be seen across the table. */
export function HoldingChips({ state, playerId }: { state: GameState; playerId: PlayerId }) {
  const { text } = useI18n()
  const owned = board.filter((id) => state.ownership[id as OwnableId]?.ownerId === playerId)
  // Chips there from the start aren't news.
  const [atStart] = useState(() => new Set(owned))
  if (owned.length === 0) return null

  return (
    <ul
      className="flex flex-wrap gap-1"
      aria-label={owned.map((id) => text(getSpace(id).name)).join(', ')}
    >
      {owned.map((id) => {
        const color = spaceColor(getSpace(id))
        const mortgaged = state.ownership[id as OwnableId].mortgaged
        return (
          <motion.li
            key={id}
            title={text(getSpace(id).name)}
            initial={atStart.has(id) ? false : { scale: 1.5 }}
            animate={{ scale: 1, y: inFullStable(state, playerId, id) ? [0, -5, 0] : 0 }}
            transition={{ duration: HOLDING_PULSE_MS / 1000, ease: 'easeOut' }}
          >
            <motion.span
              className={CHIP}
              style={
                mortgaged ? { boxShadow: `inset 0 0 0 1.5px ${color}` } : { backgroundColor: color }
              }
              initial={atStart.has(id) ? false : { outline: '2px solid var(--color-ink)' }}
              animate={{ outline: '2px solid transparent' }}
              transition={{ duration: HOLDING_PULSE_MS / 1000 }}
            />
          </motion.li>
        )
      })}
    </ul>
  )
}
