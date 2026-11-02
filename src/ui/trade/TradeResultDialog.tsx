import type { ReactNode } from 'react'
import { fortuneCardMap } from '@/data/fortune'
import { getSpace, type SpaceId } from '@/data/spaces'
import type { GameState, TradeResult, TradeSide } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { OutcomeBadge } from '@/ui/feedback/OutcomeBadge'
import { Button } from '@/ui/inputs/Button'
import { Sheet, SheetTitle } from '@/ui/layout/Sheet'
import { spaceColor } from '@/ui/spaceColor'
import { useStableProgress } from '@/ui/useStableProgress'
import { tradingPlayerId } from './tradeText'

const CASH_COLOR = 'var(--color-warning)'

function SideBox({
  title,
  side,
  accepted,
  gained,
}: {
  title: string
  side: TradeSide
  accepted: boolean
  /** This side's cash is coming the proposer's way. */
  gained: boolean
}) {
  const { t, text, money } = useI18n()
  const isEmpty = side.spaceIds.length === 0 && side.cards.length === 0 && side.money === 0
  const row = (key: string, color: string, name: string, amount?: string) => (
    <li key={key} className={`flex items-center gap-3 ${accepted ? '' : 'opacity-60'}`}>
      <span className="h-6 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="min-w-0 flex-1 truncate type-name text-ink">{name}</span>
      {amount && <span className="shrink-0 text-sm text-muted tabular-nums">{amount}</span>}
    </li>
  )

  return (
    <div
      className={`flex min-w-0 flex-1 flex-col gap-3 rounded-xl p-4 ${accepted ? 'border border-white/10 bg-panel' : 'border border-dashed border-white/15'}`}
    >
      <span className="text-sm text-muted">{title}</span>
      <ul className="flex flex-col gap-2.5">
        {isEmpty && <li className="text-sm text-muted">{t('trade.nothing')}</li>}
        {side.spaceIds.map((id) => {
          const space = getSpace(id as SpaceId)
          const price = 'buyPrice' in space ? money(space.buyPrice) : undefined
          return row(id, spaceColor(space), text(space.name), price)
        })}
        {[...new Set(side.cards)].map((id) =>
          row(id, 'var(--color-space-fortune)', text(fortuneCardMap.get(id)!.title)),
        )}
        {side.money > 0 &&
          row(
            'cash',
            CASH_COLOR,
            t('offer.cash'),
            accepted && gained ? `+${money(side.money)}` : money(side.money),
          )}
      </ul>
    </div>
  )
}

/** Tells the proposer how their offer went, once the other player has answered. */
export function TradeResultDialog({
  state,
  result,
  onDismiss,
  onOpenStable,
  onChangeOffer,
}: {
  state: GameState
  result: TradeResult
  onDismiss: () => void
  onOpenStable: () => void
  onChangeOffer: () => void
}) {
  const { t, money } = useI18n()
  const acknowledgeTrade = useGame((s) => s.acknowledgeTrade)
  const progress = useStableProgress()
  const { offer, accepted, cashBefore } = result
  const other = state.players[offer.toId]
  const proposer = state.players[offer.fromId]
  // Editing an offer or a stable only works on the proposer's own turn.
  const onOwnTurn = tradingPlayerId(state) === offer.fromId

  const close = (then?: () => void) => {
    acknowledgeTrade()
    onDismiss()
    then?.()
  }

  let summary: ReactNode = t('tradeResult.tryAgain')
  if (accepted) {
    const parts: string[] = []
    if (proposer.money !== cashBefore) {
      parts.push(t('tradeResult.cash', { from: money(cashBefore), to: money(proposer.money) }))
    }
    const line =
      offer.receive.spaceIds[0] && progress(state, proposer.id, offer.receive.spaceIds[0])
    if (line) parts.push(line)
    summary = parts.join(' · ') || t('tradeResult.done')
  }

  return (
    <Sheet className="z-60 max-w-2xl items-center gap-5 overflow-y-auto p-8">
      <OutcomeBadge name={other.name} color={other.color} accepted={accepted} />
      <div className="flex flex-col items-center gap-1 text-center">
        <span className={`type-label ${accepted ? 'text-gain' : 'text-muted'}`}>
          {t(accepted ? 'tradeResult.acceptedEyebrow' : 'tradeResult.declinedEyebrow')}
        </span>
        <SheetTitle>
          {t(accepted ? 'tradeResult.acceptedTitle' : 'tradeResult.declinedTitle', {
            name: other.name,
          })}
        </SheetTitle>
        <p className="text-sm text-muted">
          {t(
            accepted
              ? 'tradeResult.acceptedNote'
              : onOwnTurn
                ? 'tradeResult.declinedNote'
                : 'tradeResult.declinedNoteLater',
          )}
        </p>
      </div>

      <div className="flex w-full items-stretch gap-3">
        <SideBox
          title={t(accepted ? 'tradeResult.got' : 'tradeResult.askedFor')}
          side={offer.receive}
          accepted={accepted}
          gained
        />
        <span className="self-center text-muted" aria-hidden>
          ⇄
        </span>
        <SideBox
          title={t(accepted ? 'tradeResult.gave' : 'tradeResult.offered')}
          side={offer.give}
          accepted={accepted}
          gained={false}
        />
      </div>

      {(accepted || onOwnTurn) && (
        <p
          className={`w-full rounded-xl border px-4 py-3 text-sm ${accepted ? 'border-gain/30 bg-gain/10 text-ink' : 'border-white/10 bg-field/40 text-ink'}`}
        >
          {summary}
        </p>
      )}

      <div className="flex w-full gap-3">
        {onOwnTurn && (
          <Button
            variant="secondary"
            size="large"
            cover="full"
            onClick={() => close(accepted ? onOpenStable : onChangeOffer)}
          >
            {t(accepted ? 'tradeResult.openStable' : 'tradeResult.change')}
          </Button>
        )}
        <Button size="large" cover="full" data-focus-default onClick={() => close()}>
          {t(accepted ? 'tradeResult.back' : 'tradeResult.ok')}
        </Button>
      </div>
    </Sheet>
  )
}
