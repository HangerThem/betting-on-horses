import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useId, useState, type ReactNode } from 'react'
import { fortuneCardMap, type FortuneCardId } from '@/data/fortune'
import { MAX_CONSECUTIVE_DOUBLES } from '@/game/engine'
import { stables } from '@/data/stables'
import { activePlayerId, ownedBy, type GameState, type TradeOffer } from '@/game/gameState'
import { ownsStable } from '@/game/race'
import { useI18n } from '@/i18n/useI18n'
import type { MessageKey } from '@/i18n/messages/en'
import { useControllers } from '@/store/controllers'
import { useGame } from '@/store/game'
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { Token } from '@/ui/board/Token'
import { FortuneCardFace } from '@/ui/cards/FortuneCard'
import { LogLine } from '@/ui/feedback/LogLine'
import { Button } from '@/ui/inputs/Button'
import { StableDialog } from '@/ui/stable/StableDialog'
import { TradeDialog } from '@/ui/trade/TradeDialog'
import { TradeResultDialog } from '@/ui/trade/TradeResultDialog'
import { tradingPlayerId } from '@/ui/trade/tradeText'
import { AnytimeRow } from './AnytimeRow'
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
        <p className="px-1 text-sm text-muted">{t('log.empty')}</p>
      ) : (
        <ol className="flex min-h-0 flex-col gap-3 overflow-y-auto px-1">
          <AnimatePresence initial={false}>
            {log.toReversed().map((event) => (
              <motion.li
                key={event.id}
                layout="position"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                <LogLine event={event} state={state} />
              </motion.li>
            ))}
          </AnimatePresence>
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

const NOTE_TONE = {
  neutral: 'border-white/10 bg-white/5 text-muted',
  warning: 'border-doubles-warn/40 bg-doubles-warn/10 text-ink',
  danger: 'border-loss/40 bg-loss/10 text-ink',
}

function Note({
  title,
  tone = 'neutral',
  children,
}: {
  title?: string
  tone?: keyof typeof NOTE_TONE
  children: ReactNode
}) {
  return (
    <p className={`rounded-xl border px-3 py-2.5 text-sm ${NOTE_TONE[tone]}`}>
      {title && (
        <strong
          className={`mb-1 block font-semibold ${tone === 'warning' ? 'text-doubles-warn' : 'text-ink'}`}
        >
          {title}
        </strong>
      )}
      {children}
    </p>
  )
}

export function TurnPanel({ state, children }: { state: GameState; children: ReactNode }) {
  const { t } = useI18n()
  const custom = useTurnSteps(state)
  const endTurn = useGame((s) => s.endTurn)
  const stepDotId = useId()
  const playerId = activePlayerId(state.phase)
  if (!playerId) return null
  const player = state.players[playerId]
  const step = custom ? custom.step : currentStep(state)
  const stepLabels = custom ? custom.labels : STEPS.map((key) => t(key))
  const doubles = state.phase.type === 'awaitingRoll' ? state.phase.doublesCount : 0
  const waitingOnOther = state.phase.type === 'trade' || state.phase.type === 'debt'

  return (
    <Panel>
      <motion.div
        key={playerId}
        className="flex items-center gap-3"
        initial={{ opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <Token name={player.name} color={player.color} size={TOKEN_SIZE.turn} active />
        <div className="flex min-w-0 flex-col">
          <span className="truncate type-heading text-ink">
            {custom?.heading?.title ?? t('turn.title', { name: player.name })}
          </span>
          <span className="text-sm text-muted">
            {custom?.heading?.subtitle ??
              t(player.isBot ? 'turn.seatBot' : 'turn.seatHuman', {
                n: Object.keys(state.players).indexOf(playerId) + 1,
              })}
          </span>
        </div>
      </motion.div>

      <ol className="flex flex-col gap-2 px-1">
        {stepLabels.map((label, i) => (
          <li
            key={label}
            className={`flex items-center gap-2.5 text-sm ${i === step ? 'font-medium text-ink' : 'text-muted'}`}
          >
            <span className="relative size-3 shrink-0" aria-hidden>
              <span
                className={`absolute inset-0 rounded-full border-2 ${i < step ? 'border-muted bg-muted' : 'border-white/25'}`}
              />
              {i === step && (
                <motion.span
                  layoutId={stepDotId}
                  className="absolute inset-0 rounded-full bg-ink ring-2 ring-ink/20 ring-offset-2 ring-offset-panel"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
            </span>
            {label}
          </li>
        ))}
      </ol>

      {custom?.note && (
        <Note title={custom.noteTitle} tone={custom.noteTone}>
          {custom.note}
        </Note>
      )}
      {custom?.endTurn && !player.isBot && (
        <Button size="large" cover="full" onClick={endTurn} padDefault>
          {t('action.endTurn')}
        </Button>
      )}
      {!custom && player.isBot && (
        <Note>
          <span className="mr-2 inline-flex gap-1 align-middle" aria-hidden>
            {[0, 1, 2].map((dot) => (
              <motion.span
                key={dot}
                className="size-1.5 rounded-full bg-warning"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: dot * 0.2 }}
              />
            ))}
          </span>
          {t('turn.botThinking', { name: player.name })}
        </Note>
      )}
      {!custom && !player.isBot && waitingOnOther && (
        <Note>{t('turn.waiting', { name: player.name })}</Note>
      )}
      {!custom && !player.isBot && !waitingOnOther && children}

      {!custom && (
        <p className="px-1 text-right text-xs text-muted">
          {t('turn.doubles', { count: doubles, max: MAX_CONSECUTIVE_DOUBLES })}
        </p>
      )}
    </Panel>
  )
}

const ANYTIME: { id: string; title: MessageKey; padAction?: 'stable' | 'trade' }[] = [
  { id: 'stable', title: 'anytime.stable', padAction: 'stable' },
  { id: 'trade', title: 'anytime.trade', padAction: 'trade' },
  { id: 'mortgages', title: 'anytime.mortgages' },
]

export function AnytimePanel({ state }: { state: GameState }) {
  const { t, text } = useI18n()
  const [open, setOpen] = useState<'trade' | 'stable' | 'mortgages' | null>(null)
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
      onClick: () => setOpen('mortgages'),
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
        {ANYTIME.map(({ id, title, padAction }) => (
          <li key={id}>
            <AnytimeRow
              title={t(title)}
              padAction={padAction}
              {...actions[id]}
              note={actions[id].disabled ? t('anytime.offTurn') : actions[id].note}
            />
          </li>
        ))}
      </ul>
      <TradeDialog state={state} open={open === 'trade'} draft={draft} onClose={close} />
      <StableDialog
        state={state}
        open={open === 'stable' || open === 'mortgages'}
        tab={open === 'mortgages' ? 'mortgages' : 'races'}
        onClose={close}
      />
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

/** A held card: a miniature of it and what it does. */
export function HeldCardRow({ cardId }: { cardId: FortuneCardId }) {
  const { t, text } = useI18n()
  return (
    <li className="flex items-center gap-3">
      <div className="h-[4.5rem] w-[3.3rem] shrink-0 overflow-hidden rounded" aria-hidden>
        <div className="origin-top-left scale-[0.16]">
          <FortuneCardFace fortuneCardId={cardId} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="truncate type-name text-ink">
          {text(fortuneCardMap.get(cardId)!.title)}
        </span>
        <span className="text-xs text-muted">{t('held.note')}</span>
      </div>
    </li>
  )
}

export function HeldCardsPanel({ state }: { state: GameState }) {
  const { t } = useI18n()
  const holderId = activePlayerId(state.phase)
  const holder = holderId ? state.players[holderId] : null
  const cards = holder && !holder.isBot ? [...new Set(holder.heldCards)] : []
  // The controller panel takes this spot until there's a card to show.
  const padActive = useControllers((s) => s.active)
  if (padActive && cards.length === 0) return null

  return (
    <Panel title={t('held.title')} className="min-h-0 flex-1" dataHeldCards>
      {cards.length === 0 ? (
        <p className="px-1 text-sm text-muted">{t('held.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-3 px-1">
          {cards.map((cardId) => (
            <HeldCardRow key={cardId} cardId={cardId} />
          ))}
        </ul>
      )}
    </Panel>
  )
}
