import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { MAX_CONSECUTIVE_DOUBLES } from '@/game/engine'
import { activePlayerId, type GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import type { MessageKey } from '@/i18n/messages/en'
import { useGame } from '@/store/game'
import { Token } from '@/ui/board/Token'
import { LogLine } from '@/ui/feedback/LogLine'
import { TradeDialog } from '@/ui/trade/TradeDialog'
import { tradingPlayerId } from '@/ui/trade/tradeText'
import { Panel } from './Panel'

// Panels for the game screen. Some still show only their shape and empty states.

export function TableLogPanel() {
  const { t } = useI18n()
  const log = useGame((s) => s.log)
  const state = useGame((s) => s.state)
  const end = useRef<HTMLLIElement>(null)

  // Keeps the newest line in view; the log's length changes with every move until it's full.
  const latest = log.at(-1)
  useEffect(() => {
    if (latest) end.current?.scrollIntoView({ block: 'nearest' })
  }, [latest])

  return (
    <Panel title={t('log.title')} className="min-h-0 flex-1">
      {log.length === 0 || !state ? (
        <p className="px-1 text-sm text-neutral-500">{t('log.empty')}</p>
      ) : (
        <ol className="flex min-h-0 flex-col gap-1.5 overflow-y-auto">
          {log.map((event) => (
            <li key={event.id}>
              <LogLine event={event} state={state} />
            </li>
          ))}
          <li ref={end} aria-hidden />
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
    case 'awaitingEndTurn':
      return 3
    default:
      return 2
  }
}

export function TurnPanel({ state, children }: { state: GameState; children: ReactNode }) {
  const { t } = useI18n()
  const playerId = activePlayerId(state.phase)
  if (!playerId) return null
  const player = state.players[playerId]
  const step = currentStep(state)
  const doubles = state.phase.type === 'awaitingRoll' ? state.phase.doublesCount : 0

  return (
    <Panel>
      <div className="flex items-center gap-3">
        <Token name={player.name} color={player.color} size={52} active />
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-katari text-2xl font-semibold text-neutral-50">
            {t('turn.title', { name: player.name })}
          </span>
          <span className="text-sm text-neutral-400">
            {t('turn.seat', { n: state.turnOrder.indexOf(playerId) + 1 })}
          </span>
        </div>
      </div>

      <ol className="flex flex-col gap-2 px-1">
        {STEPS.map((key, i) => (
          <li
            key={key}
            className={`flex items-center gap-2.5 text-sm ${i === step ? 'font-medium text-neutral-50' : 'text-neutral-500'}`}
          >
            <span
              className={`size-3 rounded-full border-2 ${i === step ? 'border-neutral-50 bg-neutral-50 ring-2 ring-neutral-50/20 ring-offset-2 ring-offset-neutral-900' : 'border-neutral-600'}`}
              aria-hidden
            />
            {t(key)}
          </li>
        ))}
      </ol>

      {children}

      <p className="px-1 text-right text-xs text-neutral-500">
        {t('turn.doubles', { count: doubles, max: MAX_CONSECUTIVE_DOUBLES })}
      </p>
    </Panel>
  )
}

const ANYTIME: { id: string; title: MessageKey; note: MessageKey }[] = [
  { id: 'stable', title: 'anytime.stable', note: 'anytime.stable.note' },
  { id: 'trade', title: 'anytime.trade', note: 'anytime.trade.note' },
  { id: 'mortgages', title: 'anytime.mortgages', note: 'anytime.mortgages.note' },
]

export function AnytimePanel({ state }: { state: GameState }) {
  const { t } = useI18n()
  const [tradeOpen, setTradeOpen] = useState(false)
  const closeTrade = useCallback(() => setTradeOpen(false), [])
  const canTrade = tradingPlayerId(state) !== null && state.turnOrder.length > 1

  // Only the trade row does something yet; the others are layout placeholders.
  const actions: Record<string, { onClick?: () => void; disabled?: boolean }> = {
    trade: { onClick: () => setTradeOpen(true), disabled: !canTrade },
  }

  return (
    <Panel title={t('anytime.title')}>
      <ul className="flex flex-col">
        {ANYTIME.map(({ id, title, note }) => (
          <li key={id}>
            <button
              type="button"
              onClick={actions[id]?.onClick}
              disabled={actions[id]?.disabled}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-1 py-2.5 text-left transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <span className="flex flex-col">
                <span className="text-sm font-medium text-neutral-100">{t(title)}</span>
                <span className="text-xs text-neutral-500">{t(note)}</span>
              </span>
              <span className="text-neutral-400" aria-hidden>
                ›
              </span>
            </button>
          </li>
        ))}
      </ul>
      <TradeDialog state={state} open={tradeOpen} onClose={closeTrade} />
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
