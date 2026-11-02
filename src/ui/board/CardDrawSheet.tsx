import { motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { financeCardMap } from '@/data/finance'
import { fortuneCardMap } from '@/data/fortune'
import { board } from '@/data/board'
import { getSpace } from '@/data/spaces'
import { renderCardText } from '@/game/cardText'
import type { DrawnCard } from '@/game/engine'
import type { GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { FinanceCardBack, FinanceCardFace } from '@/ui/cards/FinanceCard'
import { FortuneCardBack, FortuneCardFace } from '@/ui/cards/FortuneCard'
import { CentreCard } from '@/ui/cards/SpaceCard'
import { Button } from '@/ui/inputs/Button'
import { BOT_CARD_MAX_HOLD_MS, BOT_CARD_TURN_MS, CARD_FLIP_MS, cardReadingMs } from '@/ui/motion'

const TICK_MS = 50
// Where each deck sits on the board, for the card to lift off it.
const FROM_DECK = {
  finance: { x: -220, y: -200, rotate: -14 },
  fortune: { x: 220, y: 200, rotate: 14 },
}
const hidden = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' } as const

function useCardWords(drawn: DrawnCard): number {
  const { language } = useI18n()
  const parts = (() => {
    if (drawn.type === 'fortune') {
      return [renderCardText(fortuneCardMap.get(drawn.cardId)!, language)]
    }
    const card = financeCardMap.get(drawn.cardId)!
    return 'actions' in card
      ? card.actions.map((action) => renderCardText(action, language))
      : [renderCardText(card, language)]
  })()
  return parts.join(' ').split(/\s+/).length
}

/** What the card is about to do, in words. */
function useOutcome(state: GameState, drawn: DrawnCard) {
  const { t, text, number } = useI18n()
  const name = state.players[drawn.playerId].name
  const fortune = drawn.type === 'fortune' ? fortuneCardMap.get(drawn.cardId)! : null
  const { after } = drawn
  const parts: string[] = []

  if (after.money < 0) parts.push(t('draw.cantPay', { name }))
  else if (drawn.amount > 0) parts.push(t('draw.paidByBank', { name, cash: number(after.money) }))
  else if (drawn.amount < 0) parts.push(t('draw.paidToBank', { name, cash: number(after.money) }))

  if (fortune?.keep) parts.push(t('draw.kept', { name }))
  if (after.disqualified) parts.push(t('draw.disqualified', { name }))
  else if (board[after.position] !== drawn.spaceId) {
    parts.push(t('draw.moved', { name, space: text(getSpace(board[after.position]).name) }))
  }
  if (fortune?.effects.some((effect) => effect.type === 'skip-turns')) {
    parts.push(t('draw.skips', { name, count: after.skipTurns }))
  }
  return parts.join(' ')
}

/**
 * A drawn card. It arrives face down; turning it over slides it left and tilts it, and what it
 * will do appears beside it. That happens once it's dismissed, not before. A person turns it and
 * carries on with clicks. A bot "clicks" by itself
 * and leaves the card up just long enough to read: hovering holds it, a click dismisses it.
 */
export function CardDrawSheet({ state, drawn }: { state: GameState; drawn: DrawnCard }) {
  const { t, text, money } = useI18n()
  const applyDrawnCard = useGame((s) => s.applyDrawnCard)
  // The sheet lingers while it animates out, so a dismissal can only count once.
  const dismissed = useRef(false)
  const dismiss = useCallback(() => {
    if (dismissed.current) return
    dismissed.current = true
    applyDrawnCard()
  }, [applyDrawnCard])
  const words = useCardWords(drawn)
  const outcome = useOutcome(state, drawn)
  const drawer = state.players[drawn.playerId]
  const isBot = drawer.isBot

  const [turned, setTurned] = useState(false)
  const heldRef = useRef(false)
  const heldFor = useRef(0)
  const [elapsed, setElapsed] = useState(0)
  const readingMs = cardReadingMs(words)

  useEffect(() => {
    if (!isBot || turned) return
    const timer = setTimeout(() => setTurned(true), BOT_CARD_TURN_MS)
    return () => clearTimeout(timer)
  }, [isBot, turned])

  // Hovering holds the card for a while, never for good: a pointer left resting here mustn't
  // stop the game.
  useEffect(() => {
    if (!isBot || !turned) return
    const timer = setInterval(() => {
      if (heldRef.current && heldFor.current < BOT_CARD_MAX_HOLD_MS) heldFor.current += TICK_MS
      else setElapsed((ms) => ms + TICK_MS)
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [isBot, turned])

  useEffect(() => {
    if (isBot && elapsed >= readingMs) dismiss()
  }, [isBot, elapsed, readingMs, dismiss])

  const isFortune = drawn.type === 'fortune'
  const deckName = text(getSpace(isFortune ? 'fortune-1' : 'finance-1').name)
  const title = text(
    drawn.type === 'fortune'
      ? fortuneCardMap.get(drawn.cardId)!.title
      : financeCardMap.get(drawn.cardId)!.title,
  )
  const kept = drawn.type === 'fortune' && Boolean(fortuneCardMap.get(drawn.cardId)!.keep)

  return (
    <div
      role="presentation"
      className={`flex w-fit items-center justify-center gap-7 ${turned ? 'phone:grid phone:w-full phone:flex-1 phone:grid-cols-[auto_minmax(0,1fr)] phone:grid-rows-[auto_auto_1fr] phone:gap-3' : 'phone:flex-1'}`}
      onMouseEnter={() => {
        heldRef.current = true
      }}
      onMouseLeave={() => {
        heldRef.current = false
      }}
    >
      <motion.div
        layout
        className="flex flex-col items-center gap-3"
        initial={{ opacity: 0, scale: 0.35, ...FROM_DECK[drawn.type] }}
        animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: turned ? -4 : 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      >
        <button
          type="button"
          aria-label={turned ? title : t('draw.turnOver')}
          disabled={turned && !isBot}
          className={turned && !isBot ? 'cursor-default' : 'cursor-pointer'}
          style={{ perspective: 1200 }}
          onClick={() => {
            if (!turned) setTurned(true)
            else if (isBot) dismiss()
          }}
        >
          <CentreCard>
            <motion.div
              className="relative h-112 w-82"
              style={{ transformStyle: 'preserve-3d' }}
              initial={false}
              animate={{ rotateY: turned ? 180 : 0 }}
              transition={{ duration: CARD_FLIP_MS / 1000 }}
            >
              <div className="absolute inset-0" style={hidden}>
                {isFortune ? <FortuneCardBack /> : <FinanceCardBack />}
              </div>
              <div className="absolute inset-0" style={{ ...hidden, transform: 'rotateY(180deg)' }}>
                {drawn.type === 'fortune' ? (
                  <FortuneCardFace fortuneCardId={drawn.cardId} />
                ) : (
                  <FinanceCardFace financeCardId={drawn.cardId} />
                )}
              </div>
            </motion.div>
          </CentreCard>
        </button>
        {isBot && turned && (
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/15" aria-hidden>
            <div
              className="h-full rounded-full bg-felt-text transition-[width] duration-75 ease-linear"
              style={{ width: `${Math.max(0, 100 - (elapsed / readingMs) * 100)}%` }}
            />
          </div>
        )}
        {!turned && !isBot && <p className="text-sm text-felt-text">{t('draw.turnOver')}</p>}
      </motion.div>

      {turned && (
        <motion.div
          className="flex w-60 shrink-0 flex-col gap-3 phone:contents"
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25, delay: (CARD_FLIP_MS / 1000) * 0.6 }}
        >
          <div className="flex flex-col gap-3 phone:min-w-0 phone:self-center">
            <span className="type-label text-felt-text">
              {t('draw.eyebrow', { deck: deckName, name: drawer.name })}
            </span>
            {drawn.amount === 0 ? (
              <span className="type-heading text-ink">{title}</span>
            ) : (
              <span className={`type-stat ${drawn.amount > 0 ? 'text-gain' : 'text-loss'}`}>
                {drawn.amount > 0 ? '+' : '−'}
                {money(Math.abs(drawn.amount))}
              </span>
            )}
            {outcome && <p className="text-sm text-ink">{outcome}</p>}
          </div>
          {!isBot && (
            <Button
              size="large"
              cover="full"
              className="phone:sticky phone:bottom-0 phone:order-last phone:col-span-2 phone:self-end"
              onClick={dismiss}
            >
              {t('draw.continue')}
            </Button>
          )}
          <p className="text-xs text-felt-text phone:col-span-2">
            {t(kept ? 'draw.footKept' : 'draw.footDiscard')}
          </p>
        </motion.div>
      )}
    </div>
  )
}
