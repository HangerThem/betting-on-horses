import { motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import { getSpace, type SpaceId } from '@/data/spaces'
import { ownableBuyPrice } from '@/game/engine'
import { activePlayerId, type AuctionResult, type GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { IMPACT_S, SoldStamp } from '@/ui/board/SoldStamp'
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { Token } from '@/ui/board/Token'
import { CentreCard, SpaceCard } from '@/ui/cards/SpaceCard'
import { BidChip } from '@/ui/inputs/BidChip'
import { Button } from '@/ui/inputs/Button'
import { BOT_RESULT_MS } from '@/ui/motion'
import { playerColor } from '@/ui/playerColors'
import { useStableProgress } from '@/ui/useStableProgress'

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
    <div className="flex w-full items-center justify-center gap-6 phone:grid phone:flex-1 phone:grid-cols-[auto_minmax(0,1fr)] phone:grid-rows-[auto_auto_auto_1fr] phone:gap-3">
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
        className="flex w-72 shrink-0 flex-col gap-3 phone:contents"
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: IMPACT_S + 0.1, duration: 0.25 }}
      >
        <div className="flex flex-col gap-3 phone:min-w-0 phone:self-center">
          <span className="type-label text-felt-text">{t('auction.soldEyebrow')}</span>
          <div className="flex items-center gap-3">
            <Token name={winner.name} color={winner.color} size={TOKEN_SIZE.stage} active />
            <div className="flex min-w-0 flex-col">
              <span className="truncate type-heading text-ink phone:whitespace-normal">
                {t('auction.wins', { name: winner.name })}
              </span>
              <span className="truncate text-sm text-felt-text phone:hidden">
                {t('auction.joins', { space, name: winner.name })}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <span className="type-stat text-ink">{number(result.amount)}</span>
            <span className="text-sm text-felt-text">
              {difference === 0
                ? t('auction.atList')
                : t(difference < 0 ? 'auction.underList' : 'auction.overList', {
                    amount: money(Math.abs(difference)),
                  })}
            </span>
          </div>
        </div>
        <ul className="flex flex-wrap gap-1.5 phone:col-span-2">
          {state.turnOrder.map((id) => {
            const player = state.players[id]
            const won = id === winner.id
            return (
              <BidChip key={id} color={playerColor(state, id)} state={won ? 'current' : 'quiet'}>
                {won
                  ? `${player.name} ${number(result.amount)}`
                  : t('auction.passed', { name: player.name })}
              </BidChip>
            )
          })}
        </ul>
        <div className="flex flex-col gap-1.5 rounded-xl border border-white/10 bg-felt-deepest/50 p-3 text-sm text-ink phone:col-span-2">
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
          <Button
            size="large"
            cover="full"
            className="phone:sticky phone:bottom-0 phone:col-span-2 phone:self-end"
            onClick={acknowledgeAuction}
          >
            {t('auction.backTo', { name: mover.name })}
          </Button>
        )}
      </motion.div>
    </div>
  )
}
