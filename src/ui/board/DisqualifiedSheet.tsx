import { motion } from 'motion/react'
import { nextDice, MAX_DISQUALIFICATION_TURNS } from '@/game/engine'
import type { GameState, PlayerId } from '@/game/gameState'
import { fortuneCardMap } from '@/data/fortune'
import { useI18n } from '@/i18n/useI18n'
import { useDice } from '@/store/dice'
import { useGame } from '@/store/game'
import { Button } from '@/ui/inputs/Button'

const CARD = 'cancel-disqualification'

/** A disqualified person's turn: roll for doubles, or play the card that frees them. */
export function DisqualifiedSheet({ state, playerId }: { state: GameState; playerId: PlayerId }) {
  const { t, text } = useI18n()
  const roll = useDice((s) => s.roll)
  const playHeldCard = useGame((s) => s.playHeldCard)
  const player = state.players[playerId]
  const turn = (player.disqualified?.turnsServed ?? 0) + 1

  return (
    <motion.div
      className="flex w-full max-w-md flex-col items-center gap-4 text-center"
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-10 fill-none stroke-loss stroke-[1.5]">
        <path d="M6 22V3h13l-3 5 3 5H6" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <h2 className="type-heading text-ink">{t('disqualified.title')}</h2>
      <p className="type-body text-ink">{t('disqualified.body', { name: player.name })}</p>
      <div className="flex items-center gap-2">
        {Array.from({ length: MAX_DISQUALIFICATION_TURNS }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 w-10 rounded-full ${i < turn ? 'bg-loss' : 'bg-white/20'}`}
          />
        ))}
        <span className="ml-2 text-sm text-felt-text">
          {t('disqualified.turn', { turn, max: MAX_DISQUALIFICATION_TURNS })}
        </span>
      </div>
      <Button
        size="large"
        cover="full"
        padDefault
        onClick={() => roll({ values: nextDice(state), seed: state.rng })}
      >
        {t('disqualified.roll')}
      </Button>
      {player.heldCards.includes(CARD) && (
        <Button variant="felt" size="large" cover="full" onClick={() => playHeldCard(playerId)}>
          {t('disqualified.playCard', { card: text(fortuneCardMap.get(CARD)!.title) })}
        </Button>
      )}
      <p className="text-sm text-felt-text">{t('disqualified.foot', { name: player.name })}</p>
    </motion.div>
  )
}
