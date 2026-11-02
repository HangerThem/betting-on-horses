import { useEffect, useState, type ReactNode } from 'react'
import { board } from '@/data/board'
import { getSpace } from '@/data/spaces'
import { defaultFeltSkinId, feltMap } from '@/data/skins/felt'
import { MAX_CONSECUTIVE_DOUBLES } from '@/game/engine'
import { activePlayerId, type GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { useMenu } from '@/store/menu'
import { useSkin } from '@/store/skin'
import { ActionPanel } from '@/ui/ActionPanel'
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { Token } from '@/ui/board/Token'
import { LogLine } from '@/ui/feedback/LogLine'
import { feltInk } from '@/ui/feltInk'
import { Button } from '@/ui/inputs/Button'
import { GameMenu } from '@/ui/layout/GameMenu'
import { Sheet, SheetHeader, SheetTitle } from '@/ui/layout/Sheet'
import { AnytimePanel } from '@/ui/layout/SidePanels'
import { useTurnSteps } from '@/ui/layout/turnSteps'
import { playerColor } from '@/ui/playerColors'
import { TableStyleSheet } from '@/ui/style/TableStyleSheet'
import { tradingPlayerId } from '@/ui/trade/tradeText'
import { PhoneBoard } from './PhoneBoard'

const NAV_HEIGHT = '4.5rem'
const LOG_MOVES = 50

function PlayerChips({ state }: { state: GameState }) {
  const { number } = useI18n()
  const activeId = activePlayerId(state.phase)
  return (
    <ul className="flex shrink-0 gap-2 overflow-x-auto px-3 pb-1">
      {Object.values(state.players).map((player) => {
        const out = !state.turnOrder.includes(player.id)
        const active = player.id === activeId
        return (
          <li
            key={player.id}
            data-money-anchor={player.id}
            className={`flex shrink-0 items-center gap-2 rounded-full border bg-panel/80 py-1 pr-3 pl-1 ${out ? 'opacity-40' : ''} ${active ? '' : 'border-white/10'}`}
            style={active ? { borderColor: playerColor(state, player.id) } : undefined}
          >
            <Token name={player.name} color={player.color} size={TOKEN_SIZE.list} />
            <span className="flex flex-col leading-tight">
              <span className="text-xs text-muted">{player.name}</span>
              <span className="type-money text-sm text-ink">{number(player.money)}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function TurnCard({ state, rollButton }: { state: GameState; rollButton: ReactNode }) {
  const { t, text } = useI18n()
  const custom = useTurnSteps(state)
  const endTurn = useGame((s) => s.endTurn)
  const playerId = activePlayerId(state.phase)
  if (!playerId) return null
  const player = state.players[playerId]
  const doubles = state.phase.type === 'awaitingRoll' ? state.phase.doublesCount : 0
  const waiting = state.phase.type === 'trade' || state.phase.type === 'debt'

  return (
    <section className="mx-3 flex flex-col gap-3 rounded-2xl border border-white/10 bg-panel p-4">
      <div className="flex items-center gap-3">
        <Token name={player.name} color={player.color} size={TOKEN_SIZE.turn} active />
        <div className="flex min-w-0 flex-col">
          <span className="truncate type-heading text-ink">
            {custom?.heading?.title ?? t('turn.title', { name: player.name })}
          </span>
          <span className="text-sm text-muted">
            {custom?.heading?.subtitle ??
              t('phone.onSpace', {
                space: text(getSpace(board[player.position]).name),
                count: doubles,
                max: MAX_CONSECUTIVE_DOUBLES,
              })}
          </span>
        </div>
      </div>
      {custom?.note && <p className="text-sm text-muted">{custom.note}</p>}
      {custom?.endTurn && !player.isBot && (
        <Button size="large" cover="full" data-focus-default onClick={endTurn}>
          {t('action.endTurn')}
        </Button>
      )}
      {!custom && player.isBot && (
        <p className="text-sm text-muted">{t('turn.botThinking', { name: player.name })}</p>
      )}
      {!custom && !player.isBot && waiting && (
        <p className="text-sm text-muted">{t('turn.waiting', { name: player.name })}</p>
      )}
      {!custom && !player.isBot && !waiting && rollButton}
    </section>
  )
}

function LogSheet({
  state,
  open,
  onClose,
}: {
  state: GameState
  open: boolean
  onClose: () => void
}) {
  const { t } = useI18n()
  const log = useGame((s) => s.log)
  return (
    <Sheet open={open} onDismiss={onClose} className="h-full">
      <SheetHeader>
        <SheetTitle>{t('log.title')}</SheetTitle>
      </SheetHeader>
      <ol className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-5">
        {log.length === 0 && <li className="text-sm text-muted">{t('log.empty')}</li>}
        {log
          .slice(-LOG_MOVES)
          .toReversed()
          .map((event) => (
            <li key={event.id}>
              <LogLine event={event} state={state} />
            </li>
          ))}
      </ol>
    </Sheet>
  )
}

type Tab = 'table' | 'stable' | 'trade' | 'log'

/** The game on a phone: players along the top, the board, what's going on, and a bottom bar. */
export function PhoneGame({ state, rollButton }: { state: GameState; rollButton: ReactNode }) {
  const { t } = useI18n()
  const feltId = useSkin((s) => s.felt)
  const felt = feltMap.get(feltId) ?? feltMap.get(defaultFeltSkinId)!
  const stageOpen = useMenu((s) => s.stage.open)
  const anytime = useMenu((s) => s.anytime)
  const setAnytime = useMenu((s) => s.setAnytime)
  const setMenuOpen = useMenu((s) => s.setOpen)
  const styleOpen = useMenu((s) => s.styleOpen)
  const setStyleOpen = useMenu((s) => s.setStyleOpen)
  const setStageElement = useMenu((s) => s.setStageElement)
  const [logOpen, setLogOpen] = useState(false)

  // A debt or an offer needs its answer first, so the bar makes way, as it does for a moment.
  const answering = state.phase.type === 'debt' || state.phase.type === 'trade'
  const showNav = !stageOpen && !answering
  const canManage = tradingPlayerId(state) !== null

  useEffect(() => {
    document.documentElement.style.setProperty('--phone-nav', showNav ? NAV_HEIGHT : '0px')
    return () => {
      document.documentElement.style.removeProperty('--phone-nav')
    }
  }, [showNav])

  const current: Tab = logOpen
    ? 'log'
    : anytime === 'trade'
      ? 'trade'
      : anytime
        ? 'stable'
        : 'table'
  const tabs: { id: Tab; label: string; disabled?: boolean; go: () => void }[] = [
    {
      id: 'table',
      label: t('phone.table'),
      go: () => {
        setAnytime(null)
        setLogOpen(false)
      },
    },
    {
      id: 'stable',
      label: t('phone.stable'),
      disabled: !canManage,
      go: () => {
        setLogOpen(false)
        setAnytime('stable')
      },
    },
    {
      id: 'trade',
      label: t('phone.trade'),
      disabled: !canManage || state.turnOrder.length < 2,
      go: () => {
        setLogOpen(false)
        setAnytime('trade')
      },
    },
    {
      id: 'log',
      label: t('phone.log'),
      go: () => {
        setAnytime(null)
        setLogOpen(true)
      },
    },
  ]

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex shrink-0 items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <img src="favicon.svg" alt="" className="size-6" />
          <span className="text-sm text-muted">{t('layout.round', { round: state.round })}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={t('layout.skins')}
            onClick={() => setStyleOpen(true)}
            className="flex size-10 cursor-pointer items-center justify-center rounded-full text-ink"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              aria-hidden
            >
              <path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.4-4-7.8-9-7.8Z" />
              <circle cx="7.5" cy="11" r="1" />
              <circle cx="10.5" cy="7" r="1" />
              <circle cx="15" cy="7.5" r="1" />
            </svg>
          </button>
          <button
            type="button"
            aria-label={t('layout.menu')}
            onClick={() => setMenuOpen(true)}
            className="flex size-10 cursor-pointer items-center justify-center rounded-full text-ink"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.25}
              strokeLinecap="round"
              aria-hidden
            >
              <path d="M5 7h14M5 12h14M5 17h14" />
            </svg>
          </button>
        </div>
      </header>

      <PlayerChips state={state} />

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pt-2">
        <div className="shrink-0 px-3">
          <PhoneBoard state={state} />
        </div>
        {!stageOpen && <TurnCard state={state} rollButton={rollButton} />}
        <div
          ref={setStageElement}
          className="flex flex-1 flex-col rounded-t-3xl border-t border-white/10 p-4 empty:hidden"
          style={{ background: felt.background, ...(feltInk(felt) as React.CSSProperties) }}
        />
        {/* These only show when there's something to do, such as a debt or an offer. */}
        <div className="px-3 empty:hidden">
          <ActionPanel state={state} />
        </div>
      </div>

      {showNav && (
        <nav
          aria-label={t('layout.menu')}
          className="z-40 grid shrink-0 grid-cols-4 gap-1 border-t border-white/10 bg-panel p-2"
          style={{ height: NAV_HEIGHT }}
        >
          {tabs.map(({ id, label, disabled, go }) => (
            <button
              key={id}
              type="button"
              disabled={disabled}
              aria-current={current === id ? 'page' : undefined}
              onClick={go}
              className={`cursor-pointer rounded-xl text-sm disabled:cursor-not-allowed disabled:opacity-40 ${current === id ? 'bg-field font-semibold text-ink' : 'text-muted'}`}
            >
              {label}
            </button>
          ))}
        </nav>
      )}

      <AnytimePanel state={state} rowsHidden />
      <GameMenu onOpenStyle={() => setStyleOpen(true)} />
      <TableStyleSheet state={state} open={styleOpen} onClose={() => setStyleOpen(false)} />
      <LogSheet state={state} open={logOpen} onClose={() => setLogOpen(false)} />
    </div>
  )
}
