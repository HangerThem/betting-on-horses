import type { GameState } from '@/game/gameState'
import { tradeProblem } from '@/game/trade'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { Button } from '@/ui/inputs/Button'
import { Panel } from '@/ui/layout/Panel'
import { describeSide } from './tradeText'

/** What the recipient of a trade sees once the device is passed: the offer, from their side,
 * and Accept / Decline. */
export function TradeResponse({ state }: { state: GameState }) {
  const i18n = useI18n()
  const { t } = i18n
  const acceptTrade = useGame((s) => s.acceptTrade)
  const declineTrade = useGame((s) => s.declineTrade)
  if (state.phase.type !== 'trade') return null

  const { offer } = state.phase
  const problem = tradeProblem(state, offer)

  return (
    <Panel>
      <h3 className="font-katari text-xl font-semibold text-ink">
        {t('trade.offerTitle', { from: state.players[offer.fromId].name })}
      </h3>
      <dl className="flex flex-col gap-2 px-1 text-sm">
        <div className="flex flex-col">
          <dt className="type-label text-muted">{t('trade.youGive')}</dt>
          <dd className="text-ink">{describeSide(offer.receive, i18n)}</dd>
        </div>
        <div className="flex flex-col">
          <dt className="type-label text-muted">{t('trade.youGet')}</dt>
          <dd className="text-ink">{describeSide(offer.give, i18n)}</dd>
        </div>
      </dl>
      <div className="flex gap-2">
        <Button variant="confirm" cover="full" locked={problem ?? undefined} onClick={acceptTrade}>
          {t('trade.accept')}
        </Button>
        <Button variant="secondary" cover="full" onClick={declineTrade}>
          {t('trade.decline')}
        </Button>
      </div>
    </Panel>
  )
}
