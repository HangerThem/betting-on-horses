import { motion } from 'motion/react'
import { useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { fortuneCardMap } from '@/data/fortune'
import { horseMap, type HorseId } from '@/data/horses'
import { getSpace, type SpaceId } from '@/data/spaces'
import { stableMap } from '@/data/stables'
import { rentQuote } from '@/game/engine'
import {
  ownedBy,
  type GameState,
  type OwnableId,
  type PlayerId,
  type TradeSide,
} from '@/game/gameState'
import { ownsStable } from '@/game/race'
import { tradeProblem } from '@/game/trade'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { Token } from '@/ui/board/Token'
import { Button } from '@/ui/inputs/Button'
import { spaceColor } from '@/ui/spaceColor'
import { TradeDialog } from './TradeDialog'
import { sideFaceValue } from './tradeText'

const CASH_COLOR = '#e0a92e'

function OfferRow({
  color,
  name,
  note,
  amount,
}: {
  color: string
  name: string
  note: string
  amount?: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-panel px-4 py-3">
      <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-katari text-base font-semibold text-ink">{name}</span>
        <span className="truncate text-xs text-muted">{note}</span>
      </span>
      {amount && <span className="shrink-0 type-money text-ink">{amount}</span>}
    </div>
  )
}

// One column: what the recipient gets or gives. `spaceNote` explains each space from their side.
function OfferSide({
  state,
  title,
  counterpart,
  side,
  ownerId,
  answeringId,
  spaceNote,
}: {
  state: GameState
  title: string
  counterpart: string
  side: TradeSide
  ownerId: PlayerId
  answeringId: PlayerId
  spaceNote: (id: OwnableId) => string
}) {
  const { t, text, money, number } = useI18n()
  const holder = state.players[ownerId]
  const isEmpty = side.spaceIds.length === 0 && side.cards.length === 0 && side.money === 0

  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-y-auto p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-semibold text-ink">{title}</h3>
        <span className="text-sm text-muted">{counterpart}</span>
      </div>
      {isEmpty && <p className="text-sm text-muted">{t('trade.nothing')}</p>}
      {side.spaceIds.map((id) => {
        const space = getSpace(id as SpaceId)
        const price = 'buyPrice' in space ? space.buyPrice : 0
        return (
          <OfferRow
            key={id}
            color={spaceColor(space)}
            name={text(space.name)}
            note={spaceNote(id)}
            amount={money(price)}
          />
        )
      })}
      {[...new Set(side.cards)].map((id) => {
        const count = side.cards.filter((card) => card === id).length
        const cardTitle = text(fortuneCardMap.get(id)!.title)
        return (
          <OfferRow
            key={id}
            color="var(--color-space-fortune)"
            name={count > 1 ? `${cardTitle} × ${count}` : cardTitle}
            note={t('trade.heldCard')}
          />
        )
      })}
      {side.money > 0 && (
        <OfferRow
          color={CASH_COLOR}
          name={t('offer.cash')}
          note={
            ownerId === answeringId
              ? t('offer.cashFromYou', { amount: number(holder.money) })
              : t('offer.cashFrom', { name: holder.name, amount: number(holder.money) })
          }
          amount={money(side.money)}
        />
      )}
    </div>
  )
}

/** What a trade offer means for the player answering it, and the answer: accept, decline or
 * counter. It stays up until they choose, since the game is waiting on them. */
export function TradeOfferDialog({ state }: { state: GameState }) {
  const i18n = useI18n()
  const { t, text, money } = i18n
  const acceptTrade = useGame((s) => s.acceptTrade)
  const declineTrade = useGame((s) => s.declineTrade)
  const [countering, setCountering] = useState(false)
  const titleId = useId()

  if (state.phase.type !== 'trade') return null
  const { offer } = state.phase
  const from = state.players[offer.fromId]
  const to = state.players[offer.toId]
  const problem = tradeProblem(state, offer)

  if (countering) {
    return <TradeDialog state={state} open counter={offer} onClose={() => setCountering(false)} />
  }

  const stableName = (id: HorseId) => text(stableMap.get(horseMap.get(id)!.stableId)!.name)

  // A space about to be received: what it would do for them.
  function arrivingNote(id: OwnableId): string {
    const space = getSpace(id as SpaceId)
    const mortgaged = state.ownership[id].mortgaged
    let note: string
    if (space.type === 'coach') {
      const held = ownedBy(state, to.id).filter((own) => getSpace(own as SpaceId).type === 'coach')
      const rent = space.licensePrices[Math.min(held.length, space.licensePrices.length - 1)]
      note =
        held.length === 0
          ? t('offer.firstCoach', { rent: money(rent) })
          : t('offer.nthCoach', { n: held.length + 1, rent: money(rent) })
    } else if (space.type === 'horse') {
      const incoming = new Set<string>(offer.give.spaceIds)
      const stable = horseMap.get(id as HorseId)!.stableId
      const finishes = [...horseMap.values()]
        .filter((horse) => horse.stableId === stable)
        .every(
          (horse) =>
            incoming.has(horse.id) || state.ownership[horse.id as HorseId]?.ownerId === to.id,
        )
      note = t(finishes ? 'offer.finishesStable' : 'offer.stable', {
        stable: stableName(id as HorseId),
      })
    } else {
      note = t('offer.service')
    }
    return mortgaged ? t('offer.mortgagedNote', { note }) : note
  }

  // A space about to be given up: what it's doing for them now.
  function leavingNote(id: OwnableId): string {
    const space = getSpace(id as SpaceId)
    const ownership = state.ownership[id]
    if (ownership.mortgaged) return t('offer.mortgaged')
    if (space.type === 'horse') {
      const stable = horseMap.get(id as HorseId)!.stableId
      return t(ownsStable(state, to.id, stable) ? 'offer.breaksStable' : 'offer.noPreps', {
        stable: stableName(id as HorseId),
      })
    }
    const quote = rentQuote(state, id)
    return quote.type === 'flat'
      ? t('offer.earning', { rent: money(quote.amount) })
      : t('offer.earningDice', { multiplier: quote.multiplier })
  }

  const getsValue = sideFaceValue(offer.give)
  const givesValue = sideFaceValue(offer.receive)
  const net = getsValue - givesValue
  const cashAfter = to.money + offer.give.money - offer.receive.money

  return createPortal(
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div aria-hidden className="absolute inset-0 bg-page/70 backdrop-blur-sm" />
      <motion.dialog
        open
        aria-modal
        aria-labelledby={titleId}
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="relative m-0 flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-panel p-0 text-ink shadow-2xl shadow-black/60"
      >
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-6">
          <div className="flex min-w-0 items-center gap-4">
            <Token name={from.name} color={from.color} size={56} active />
            <div className="flex min-w-0 flex-col gap-1">
              <h2 id={titleId} className="type-heading text-ink">
                {t('trade.offerTitle', { from: from.name })}
              </h2>
              <p className="text-sm text-muted">{t('offer.subtitle')}</p>
            </div>
          </div>
          <span className="flex items-center gap-2 rounded-full border border-white/10 py-1 pr-4 pl-1 text-sm text-ink">
            <Token name={to.name} color={to.color} size={28} />
            {t('offer.forPlayer', { name: to.name })}
          </span>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 divide-white/10 max-md:divide-y md:grid-cols-2 md:divide-x">
          <OfferSide
            state={state}
            title={t('trade.youGet')}
            counterpart={t('offer.from', { name: from.name })}
            side={offer.give}
            ownerId={from.id}
            answeringId={to.id}
            spaceNote={arrivingNote}
          />
          <OfferSide
            state={state}
            title={t('trade.youGive')}
            counterpart={t('offer.to', { name: from.name })}
            side={offer.receive}
            ownerId={to.id}
            answeringId={to.id}
            spaceNote={leavingNote}
          />
        </div>

        <dl className="mx-6 grid grid-cols-3 gap-4 rounded-xl border border-white/10 bg-field/40 px-4 py-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm text-muted">{t('offer.faceValue')}</dt>
            <dd className="font-semibold text-ink">
              {t('offer.valueFor', { get: money(getsValue), give: money(givesValue) })}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm text-muted">{t('offer.cashAfter')}</dt>
            <dd className="font-semibold text-ink">
              {money(to.money)} → {money(cashAfter)}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm text-muted">{t('offer.net')}</dt>
            <dd
              className={`font-semibold ${net > 0 ? 'text-gain' : net < 0 ? 'text-amber-400' : 'text-ink'}`}
            >
              {net > 0 ? '+' : net < 0 ? '−' : ''}
              {money(Math.abs(net))}
            </dd>
          </div>
        </dl>

        <footer className="flex flex-wrap items-center justify-between gap-4 p-6">
          <p className="max-w-md text-sm text-muted">
            {t('offer.counterNote', { name: from.name })}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="large" onClick={declineTrade}>
              {t('trade.decline')}
            </Button>
            <Button variant="secondary" size="large" onClick={() => setCountering(true)}>
              {t('offer.counter')}
            </Button>
            <Button size="large" locked={problem ?? undefined} onClick={acceptTrade}>
              {t('trade.accept')}
            </Button>
          </div>
        </footer>
      </motion.dialog>
    </motion.div>,
    document.body,
  )
}
