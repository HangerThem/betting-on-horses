import { useCallback, useState, type ReactNode } from 'react'
import { MAX_CONSECUTIVE_DOUBLES } from '@/game/engine'
import { stables } from '@/data/stables'
import { activePlayerId, ownedBy, type GameState, type TradeOffer } from '@/game/gameState'
import { ownsStable } from '@/game/race'
import { useI18n } from '@/i18n/useI18n'
import type { MessageKey } from '@/i18n/messages/en'
import { useGame } from '@/store/game'
import { Token } from '@/ui/board/Token'
import { LogLine } from '@/ui/feedback/LogLine'
import { StableDialog } from '@/ui/stable/StableDialog'
import { TradeDialog } from '@/ui/trade/TradeDialog'
import { TradeResultDialog } from '@/ui/trade/TradeResultDialog'
import { tradingPlayerId } from '@/ui/trade/tradeText'
import { Panel } from './Panel'
import { useTurnSteps } from './turnSteps'

// Panels for the game screen. Some still show only their shape and empty states.

export function TableLogPanel() {
  const { t } = useI18n()
  const log = useGame((s) => s.log)
  const state = useGame((s) => s.state)

  return (
    <Panel title={t('log.title')} className="min-h-0 flex-1">
      {log.length === 0 || !state ? (
        <p className="px-1 text-sm text-neutral-500">{t('log.empty')}</p>
      ) : (
        <ol className="flex min-h-0 flex-col gap-3 overflow-y-auto px-1">
          {log.toReversed().map((event) => (
            <li key={event.id}>
              <LogLine event={event} state={state} />
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}

const STEPS: MessageKey[] = [
  'turn.step.roll',
  'turn.step.move',
  'turn.step.resolve',
  'turn.step.end',
]

function currentStep(state: GameState): number {
  switch (state.phase.type) {
    case 'awaitingRoll':
      return 0
    case 'moving':
      return 1
    case 'awaitingEndTurn':
      return 3
    default:
      return 2
  }
}

export function TurnPanel({ state, children }: { state: GameState; children: ReactNode }) {
  const { t } = useI18n()
  const custom = useTurnSteps(state)
  const playerId = activePlayerId(state.phase)
  if (!playerId) return null
  const player = state.players[playerId]
  const step = custom ? custom.step : currentStep(state)
  const stepLabels = custom ? custom.labels : STEPS.map((key) => t(key))
  const doubles = state.phase.type === 'awaitingRoll' ? state.phase.doublesCount : 0

  return (
    <Panel>
      <div className="flex items-center gap-3">
        <Token name={player.name} color={player.color} size={52} active />
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-katari text-2xl font-semibold text-neutral-50">
            {custom?.heading?.title ?? t('turn.title', { name: player.name })}
          </span>
          <span className="text-sm text-neutral-400">
            {custom?.heading?.subtitle ??
              t('turn.seat', { n: state.turnOrder.indexOf(playerId) + 1 })}
          </span>
        </div>
      </div>

      <ol className="flex flex-col gap-2 px-1">
        {stepLabels.map((label, i) => (
          <li
            key={label}
            className={`flex items-center gap-2.5 text-sm ${i === step ? 'font-medium text-neutral-50' : 'text-neutral-500'}`}
          >
            <span
              className={`size-3 rounded-full border-2 ${
                i === step
                  ? 'border-neutral-50 bg-neutral-50 ring-2 ring-neutral-50/20 ring-offset-2 ring-offset-neutral-900'
                  : custom && i < step
                    ? 'border-neutral-500 bg-neutral-500'
                    : 'border-neutral-600'
              }`}
              aria-hidden
            />
            {label}
          </li>
        ))}
      </ol>

      {custom
        ? custom.note && (
            <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-neutral-300">
              {custom.note}
            </p>
          )
        : children}

      <p className="px-1 text-right text-xs text-neutral-500">
        {t('turn.doubles', { count: doubles, max: MAX_CONSECUTIVE_DOUBLES })}
      </p>
    </Panel>
  )
}

const ANYTIME: { id: string; title: MessageKey }[] = [
  { id: 'stable', title: 'anytime.stable' },
  { id: 'trade', title: 'anytime.trade' },
  { id: 'mortgages', title: 'anytime.mortgages' },
]

export function AnytimePanel({ state }: { state: GameState }) {
  const { t, text } = useI18n()
  const [open, setOpen] = useState<'trade' | 'stable' | null>(null)
  const [draft, setDraft] = useState<TradeOffer | undefined>()
  const close = useCallback(() => {
    setOpen(null)
    setDraft(undefined)
  }, [])
  const currentId = tradingPlayerId(state)
  const canTrade = currentId !== null && state.turnOrder.length > 1

  const owned = currentId ? ownedBy(state, currentId) : []
  const mortgaged = owned.filter((id) => state.ownership[id].mortgaged).length
  const completeStable = currentId
    ? stables.find((stable) => ownsStable(state, currentId, stable.id))
    : undefined

  const actions: Record<string, { onClick: () => void; disabled: boolean; note: string }> = {
    stable: {
      onClick: () => setOpen('stable'),
      disabled: currentId === null,
      note: completeStable
        ? t('anytime.stable.complete', { stable: text(completeStable.name) })
        : t('anytime.stable.note'),
    },
    trade: {
      onClick: () => setOpen('trade'),
      disabled: !canTrade,
      note: t('anytime.trade.note'),
    },
    mortgages: {
      onClick: () => setOpen('stable'),
      disabled: currentId === null,
      note:
        mortgaged > 0
          ? t('anytime.mortgages.some', { count: mortgaged })
          : t('anytime.mortgages.none'),
    },
  }

  return (
    <Panel title={t('anytime.title')}>
      <ul className="flex flex-col">
        {ANYTIME.map(({ id, title }) => (
          <li key={id}>
            <button
              type="button"
              onClick={actions[id].onClick}
              disabled={actions[id].disabled}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-1 py-2.5 text-left transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <span className="flex flex-col">
                <span className="text-sm font-medium text-neutral-100">{t(title)}</span>
                <span className="text-xs text-neutral-500">{actions[id].note}</span>
              </span>
              <span className="text-neutral-400" aria-hidden>
                ›
              </span>
            </button>
          </li>
        ))}
      </ul>
      <TradeDialog state={state} open={open === 'trade'} draft={draft} onClose={close} />
      <StableDialog state={state} open={open === 'stable'} onClose={close} />
      {state.lastTradeResult && (
        <TradeResultDialog
          state={state}
          result={state.lastTradeResult}
          onDismiss={close}
          onOpenStable={() => setOpen('stable')}
          onChangeOffer={() => {
            setDraft(state.lastTradeResult?.offer)
            setOpen('trade')
          }}
        />
      )}
    </Panel>
  )
}

export function HeldCardsPanel() {
  const { t } = useI18n()
  return (
    <Panel title={t('held.title')} className="min-h-0 flex-1">
      <p className="px-1 text-sm text-neutral-500">{t('held.empty')}</p>
    </Panel>
  )
}
