import { motion } from 'motion/react'
import { useState } from 'react'
import { getSpace, type SpaceId } from '@/data/spaces'
import { ownableBuyPrice } from '@/game/engine'
import type { GamePhase, GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { CentreCard, SpaceCard } from '@/ui/cards/SpaceCard'
import { Button } from '@/ui/inputs/Button'
import { Input } from '@/ui/inputs/Input'
import { playerColor } from '@/ui/playerColors'

type AuctionPhase = Extract<GamePhase, { type: 'auction' }>

// The quick bids, as raises on the current high bid.
const QUICK_RAISES = [100, 500, 1000]

function BidForm({ state, phase }: { state: GameState; phase: AuctionPhase }) {
  const { t, money, number } = useI18n()
  const placeBid = useGame((s) => s.placeBid)
  const passAuction = useGame((s) => s.passAuction)
  const bidder = state.players[phase.currentBidderId]
  const [input, setInput] = useState(String(phase.highBid + QUICK_RAISES[0]))
  const bid = Number(input)
  const valid = Number.isInteger(bid) && bid > phase.highBid && bid <= bidder.money

  return (
    <>
      <span className="text-sm text-ink">
        {t('auction.toBid', { name: bidder.name, cash: money(bidder.money) })}
      </span>
      <div className="grid grid-cols-3 gap-2">
        {QUICK_RAISES.map((raise) => {
          const amount = phase.highBid + raise
          return (
            <Button
              key={raise}
              variant="chip"
              disabled={amount > bidder.money}
              onClick={() => setInput(String(amount))}
            >
              {number(amount)}
            </Button>
          )
        })}
      </div>
      <div className="flex gap-2">
        <Input
          aria-label={t('auction.customBid')}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={input}
          onChange={(e) => {
            if (/^\d*$/.test(e.target.value)) setInput(e.target.value)
          }}
          cover="full"
        />
        <Button
          locked={valid ? undefined : t('auction.invalidBid')}
          onClick={() => placeBid(bidder.id, bid)}
        >
          {t('auction.bid')}
        </Button>
      </div>
      <button
        type="button"
        onClick={() => passAuction(bidder.id)}
        className="cursor-pointer text-sm font-medium text-ink underline underline-offset-4 hover:text-felt-text"
      >
        {t('auction.pass')}
      </button>
    </>
  )
}

/** A space nobody bought, going round the table. Bots' bids land here as they make them. */
export function AuctionSheet({ state, phase }: { state: GameState; phase: AuctionPhase }) {
  const { t, text, money, number } = useI18n()
  const bidder = state.players[phase.currentBidderId]
  const highBidder = phase.highBidderId ? state.players[phase.highBidderId] : null

  return (
    <motion.div
      className="flex w-full items-center justify-center gap-6"
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      <CentreCard>
        <SpaceCard id={phase.spaceId} />
      </CentreCard>
      <div className="flex w-72 shrink-0 flex-col gap-3">
        <span className="text-xs font-semibold tracking-[0.15em] text-felt-text uppercase">
          {t('auction.eyebrow', { price: money(ownableBuyPrice(phase.spaceId)) })}
        </span>
        <div className="flex items-baseline gap-3">
          <span className="font-katari text-5xl font-semibold text-ink">
            {number(phase.highBid)}
          </span>
          <span className="truncate text-sm text-felt-text">
            {highBidder
              ? t('auction.highBid', { name: highBidder.name })
              : t('auction.noBids', { space: text(getSpace(phase.spaceId as SpaceId).name) })}
          </span>
        </div>
        <ul className="flex flex-wrap gap-1.5">
          {state.turnOrder.map((id) => {
            const player = state.players[id]
            const out = phase.passed.includes(id)
            const current = id === phase.currentBidderId
            return (
              <li
                key={id}
                aria-current={current || undefined}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                  current ? 'bg-ink text-page' : 'bg-felt-deepest/60 text-ink'
                } ${out ? 'line-through opacity-60' : ''}`}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: playerColor(state, id) }}
                  aria-hidden
                />
                {out
                  ? t('auction.out', { name: player.name })
                  : id === phase.highBidderId
                    ? `${player.name} ${number(phase.highBid)}`
                    : player.name}
              </li>
            )
          })}
        </ul>
        <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-felt-deepest/50 p-3">
          {bidder.isBot ? (
            <span className="text-sm text-ink">
              {t('action.botThinking', { name: bidder.name })}
            </span>
          ) : (
            <BidForm key={`${bidder.id}-${phase.highBid}`} state={state} phase={phase} />
          )}
        </div>
      </div>
    </motion.div>
  )
}
