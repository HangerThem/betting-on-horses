import { motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import { getSpace, type SpaceId } from '@/data/spaces'
import { ownableBuyPrice } from '@/game/engine'
import { activePlayerId, type AuctionResult, type GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { Token } from '@/ui/board/Token'
import { CentreCard, SpaceCard } from '@/ui/cards/SpaceCard'
import { Button } from '@/ui/inputs/Button'
import { BOT_RESULT_MS } from '@/ui/motion'
import { playerColor } from '@/ui/playerColors'
import { useStableProgress } from '@/ui/useStableProgress'

// The stamp drops for this long after this wait, and everything else reacts to it landing.
const SLAM_DELAY_S = 0.25
const SLAM_S = 0.16
const IMPACT_S = SLAM_DELAY_S + SLAM_S

/** The stamp comes down from above the table, oversized and fast; on impact the card jolts under
 * it and a ring of air bursts out. */
function SoldStamp({ label }: { label: string }) {
  const still = useReducedMotion()
  return (
    <>
      {!still && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 -mt-16 -ml-32 h-32 w-64 rounded-[50%] border-4 border-white/70"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: [0, 0.8, 0], scale: [0.5, 0.9, 1.7] }}
          transition={{ delay: IMPACT_S, duration: 0.45, ease: 'easeOut' }}
        />
      )}
      <motion.span
        className="absolute top-1/2 left-1/2 -mt-7 -ml-20 flex h-14 w-40 items-center justify-center rounded-lg border-4 border-felt bg-card font-katari text-2xl font-bold tracking-[0.15em] text-felt shadow-xl shadow-black/40"
        initial={still ? false : { opacity: 0, scale: 3.4, rotate: -30 }}
        animate={{ opacity: 1, scale: 1, rotate: -11 }}
        transition={{ delay: SLAM_DELAY_S, duration: SLAM_S, ease: [0.55, 0, 1, 0.45] }}
      >
        {label}
      </motion.span>
    </>
  )
}

/** Who won the auction. A person whose turn it is carries on with a click; a bot's turn moves on
 * by itself after a moment. */
export function AuctionResultSheet({ state, result }: { state: GameState; result: AuctionResult }) {
  const { t, text, money, number } = useI18n()
  const acknowledgeAuction = useGame((s) => s.acknowledgeAuction)
  const progress = useStableProgress()
  const still = useReducedMotion()

  const winner = state.players[result.winnerId]
  const moverId = activePlayerId(state.phase)
  const mover = moverId ? state.players[moverId] : null
  const waitsForClick = mover !== null && !mover.isBot
  const list = ownableBuyPrice(result.spaceId)
  const difference = result.amount - list
  const space = text(getSpace(result.spaceId as SpaceId).name)
  const setLine = progress(state, winner.id, result.spaceId)

  useEffect(() => {
    if (waitsForClick) return
    const timer = setTimeout(acknowledgeAuction, BOT_RESULT_MS)
    return () => clearTimeout(timer)
  }, [waitsForClick, acknowledgeAuction])

  return (
    <div className="flex w-full items-center justify-center gap-6">
      <motion.div
        className="relative"
        animate={
          still
            ? undefined
            : { scale: [1, 0.95, 1.015, 1], rotate: [0, -1.4, 0.5, 0], y: [0, 5, -2, 0] }
        }
        transition={{ delay: IMPACT_S, duration: 0.4, ease: 'easeOut' }}
      >
        <CentreCard>
          <SpaceCard id={result.spaceId} />
        </CentreCard>
        <SoldStamp label={t('auction.sold')} />
      </motion.div>

      <motion.div
        className="flex w-72 shrink-0 flex-col gap-3"
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: IMPACT_S + 0.1, duration: 0.25 }}
      >
        <span className="text-xs font-semibold tracking-[0.15em] text-felt-text uppercase">
          {t('auction.soldEyebrow')}
        </span>
        <div className="flex items-center gap-3">
          <Token name={winner.name} color={winner.color} size={48} active />
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-katari text-3xl font-semibold text-ink">
              {t('auction.wins', { name: winner.name })}
            </span>
            <span className="truncate text-sm text-felt-text">
              {t('auction.joins', { space, name: winner.name })}
            </span>
          </div>
        </div>
        <div className="flex items-baseline gap-3">
          <span className="font-katari text-5xl font-semibold text-ink">
            {number(result.amount)}
          </span>
          <span className="text-sm text-felt-text">
            {difference === 0
              ? t('auction.atList')
              : t(difference < 0 ? 'auction.underList' : 'auction.overList', {
                  amount: money(Math.abs(difference)),
                })}
          </span>
        </div>
        <ul className="flex flex-wrap gap-1.5">
          {state.turnOrder.map((id) => {
            const player = state.players[id]
            const won = id === winner.id
            return (
              <li
                key={id}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${won ? 'bg-ink text-page' : 'text-felt-text'}`}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: playerColor(state, id) }}
                  aria-hidden
                />
                {won
                  ? `${player.name} ${number(result.amount)}`
                  : t('auction.passed', { name: player.name })}
              </li>
            )
          })}
        </ul>
        <div className="flex flex-col gap-1.5 rounded-xl border border-white/10 bg-felt-deepest/50 p-3 text-sm text-ink">
          <div className="flex justify-between gap-3">
            <span>{t('auction.winnerCash', { name: winner.name })}</span>
            <span className="tabular-nums">
              {money(result.cashBefore)} →{' '}
              <strong>{money(result.cashBefore - result.amount)}</strong>
            </span>
          </div>
          {setLine && <span className="text-xs text-felt-text">{setLine}</span>}
        </div>
        {waitsForClick && (
          <Button size="large" cover="full" onClick={acknowledgeAuction}>
            {t('auction.backTo', { name: mover.name })}
          </Button>
        )}
      </motion.div>
    </div>
  )
}
