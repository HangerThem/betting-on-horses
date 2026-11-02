import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { fortuneCardMap, type FortuneCardId } from '@/data/fortune'
import { getSpace, type SpaceId } from '@/data/spaces'
import {
  ownedBy,
  type GameState,
  type OwnableId,
  type PlayerId,
  type TradeOffer,
  type TradeSide,
} from '@/game/gameState'
import { lockedByRacePreparations, tradeProblem } from '@/game/trade'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { Token } from '@/ui/board/Token'
import { Button } from '@/ui/inputs/Button'
import { Input } from '@/ui/inputs/Input'
import { spaceColor } from '@/ui/spaceColor'
import { describeSide, sideFaceValue, tradingPlayerId } from './tradeText'

const EMPTY_SIDE: TradeSide = { spaceIds: [], money: 0, cards: [] }

function AssetCard({
  name,
  note,
  color,
  selected,
  locked,
  onToggle,
}: {
  name: string
  note: string
  color: string
  selected: boolean
  locked: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={locked}
      onClick={onToggle}
      className={`relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
        locked
          ? 'cursor-not-allowed border-dashed border-white/10 opacity-55'
          : selected
            ? 'cursor-pointer border-accent bg-accent/15'
            : 'cursor-pointer border-white/10 bg-panel hover:bg-field'
      }`}
    >
      <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span
          className={`truncate font-katari text-base font-semibold ${locked ? 'text-muted' : 'text-ink'}`}
        >
          {name}
        </span>
        <span className="truncate text-xs text-muted">{note}</span>
      </span>
      {selected && (
        <span className="text-ink" aria-hidden>
          ✓
        </span>
      )}
    </button>
  )
}

function cashValue(input: string): number | null {
  if (input === '') return 0
  return /^\d+$/.test(input) ? Number(input) : null
}

// One column of the dialog: what `playerId` hands over.
function SideEditor({
  state,
  playerId,
  side,
  onChange,
  cashLabel,
}: {
  state: GameState
  playerId: PlayerId
  side: TradeSide
  onChange: (side: TradeSide) => void
  cashLabel: string
}) {
  const { t, text, money } = useI18n()
  const player = state.players[playerId]
  const spaces = ownedBy(state, playerId)

  const toggleSpace = (id: OwnableId) =>
    onChange({
      ...side,
      spaceIds: side.spaceIds.includes(id)
        ? side.spaceIds.filter((other) => other !== id)
        : [...side.spaceIds, id],
    })

  const toggleCard = (id: (typeof player.heldCards)[number]) =>
    onChange({
      ...side,
      cards: side.cards.includes(id) ? side.cards.filter((other) => other !== id) : [...side.cards, id],
    })

  function noteFor(id: OwnableId): string {
    const space = getSpace(id as SpaceId)
    const ownership = state.ownership[id]
    const price = 'buyPrice' in space ? space.buyPrice : 0
    if (lockedByRacePreparations(state, id)) {
      return ownership.raceLevel > 0
        ? t('trade.preps', { count: ownership.raceLevel })
        : t('trade.stablePrepared')
    }
    return ownership.mortgaged
      ? t('trade.mortgaged', { amount: money(price) })
      : t('trade.faceValue', { amount: money(price) })
  }

  return (
    <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-6 sm:p-7">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-semibold text-ink">{t('trade.gives', { name: player.name })}</h3>
        <span className="text-sm text-muted">{t('trade.cash', { amount: money(player.money) })}</span>
      </div>

      {spaces.length + player.heldCards.length === 0 ? (
        <p className="text-sm text-muted">{t('trade.nothingToGive')}</p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {spaces.map((id) => (
            <AssetCard
              key={id}
              name={text(getSpace(id as SpaceId).name)}
              note={noteFor(id)}
              color={spaceColor(getSpace(id as SpaceId))}
              selected={side.spaceIds.includes(id)}
              locked={lockedByRacePreparations(state, id)}
              onToggle={() => toggleSpace(id)}
            />
          ))}
          {[...new Set(player.heldCards)].map((id) => (
            <AssetCard
              key={id}
              name={text(fortuneCardMap.get(id)!.title)}
              note={t('trade.heldCard')}
              color="var(--color-space-fortune)"
              selected={side.cards.includes(id)}
              locked={false}
              onToggle={() => toggleCard(id)}
            />
          ))}
        </div>
      )}

      <Input
        label={cashLabel}
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        size="large"
        value={side.money === 0 ? '' : String(side.money)}
        placeholder="0"
        onChange={(e) => {
          const value = cashValue(e.target.value)
          if (value !== null) onChange({ ...side, money: value })
        }}
      />
    </div>
  )
}

function TradeForm({
  state,
  counter,
  proposerId,
  offering,
  draft,
  onClose,
}: {
  state: GameState
  counter?: TradeOffer
  proposerId?: PlayerId
  offering?: FortuneCardId
  draft?: TradeOffer
  onClose: () => void
}) {
  const i18n = useI18n()
  const { t, money } = i18n
  const proposeTrade = useGame((s) => s.proposeTrade)
  const counterTrade = useGame((s) => s.counterTrade)
  const titleId = useId()

  // A counter starts from the offer's terms, seen from the other side, and goes back to its
  // proposer; a new offer starts empty and can go to anyone.
  const fromId = counter ? counter.toId : (proposerId ?? tradingPlayerId(state)!)
  const partners = counter ? [counter.fromId] : state.turnOrder.filter((id) => id !== fromId)
  const [toId, setToId] = useState(draft?.toId ?? partners[0])
  const [give, setGive] = useState<TradeSide>(
    counter?.receive ??
      draft?.give ??
      (offering ? { ...EMPTY_SIDE, cards: [offering] } : EMPTY_SIDE),
  )
  const [receive, setReceive] = useState(counter?.give ?? draft?.receive ?? EMPTY_SIDE)

  const from = state.players[fromId]
  const to = state.players[toId]
  const offer: TradeOffer = { fromId, toId, give, receive }
  const problem = tradeProblem(state, offer)

  return (
    <motion.dialog
      open
      aria-modal
      aria-labelledby={titleId}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="relative m-0 flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-panel p-0 text-ink shadow-2xl shadow-black/60"
    >
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-6 sm:p-7">
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="type-heading text-ink">
            {t(counter ? 'trade.counterTitle' : 'trade.title')}
          </h2>
          <p className="text-sm text-muted">{t('trade.rule')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm text-muted">{t('trade.with')}</span>
          {partners.map((id) => {
            const partner = state.players[id]
            const selected = id === toId
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setToId(id)
                  setReceive(EMPTY_SIDE)
                }}
                className={`flex cursor-pointer items-center gap-2 rounded-full border py-1 pr-4 pl-1 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                  selected
                    ? 'border-transparent bg-ink text-page'
                    : 'border-white/10 text-ink hover:bg-field'
                }`}
              >
                <Token name={partner.name} color={partner.color} size={28} />
                {partner.name}
              </button>
            )
          })}
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 divide-white/10 max-md:divide-y md:grid-cols-2 md:divide-x">
        <SideEditor
          state={state}
          playerId={fromId}
          side={give}
          onChange={setGive}
          cashLabel={t('trade.addCash', { name: from.name })}
        />
        <SideEditor
          state={state}
          playerId={toId}
          side={receive}
          onChange={setReceive}
          cashLabel={t('trade.askCash', { name: to.name })}
        />
      </div>

      <div className="mx-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-white/10 bg-field/40 px-4 py-3 text-sm sm:mx-7">
        <span className="text-muted">{t('trade.gives', { name: from.name })}</span>
        <span className="font-semibold text-ink">{describeSide(give, i18n)}</span>
        <span className="text-muted" aria-hidden>
          ⇄
        </span>
        <span className="text-muted">{t('trade.gives', { name: to.name })}</span>
        <span className="font-semibold text-ink">{describeSide(receive, i18n)}</span>
        <span className="ml-auto text-muted">
          {t('trade.value', {
            give: money(sideFaceValue(give)),
            receive: money(sideFaceValue(receive)),
          })}
        </span>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 p-6 sm:p-7">
        <p className="max-w-md text-sm text-muted">
          {!to.isBot && t('trade.note', { name: to.name })}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" size="large" onClick={onClose}>
            {t('trade.cancel')}
          </Button>
          <Button
            size="large"
            locked={problem ?? undefined}
            onClick={() => {
              if (counter) counterTrade(offer)
              else proposeTrade(offer)
              onClose()
            }}
          >
            {t('trade.send', { name: to.name })}
          </Button>
        </div>
      </footer>
    </motion.dialog>
  )
}

/** "Propose a trade" dialog for the player whose turn it is, or for answering an offer with
 * different terms. Rendered into <body> so no
 * panel's blur or overflow can clip it. */
export function TradeDialog({
  state,
  open,
  counter,
  proposerId,
  offering,
  draft,
  onClose,
}: {
  state: GameState
  open: boolean
  /** The offer being countered, if this isn't a new one. */
  counter?: TradeOffer
  /** Who's offering, when it isn't the current player's normal turn: a debtor raising cash. */
  proposerId?: PlayerId
  /** A held card to start the offer with. */
  offering?: FortuneCardId
  /** Terms to start from: an earlier offer being changed. */
  draft?: TradeOffer
  onClose: () => void
}) {
  const canTrade =
    open &&
    (counter !== undefined || proposerId !== undefined || tradingPlayerId(state) !== null) &&
    state.turnOrder.length > 1

  useEffect(() => {
    if (!canTrade) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [canTrade, onClose])

  return createPortal(
    <AnimatePresence>
      {canTrade && (
        <motion.div
          key="trade"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div aria-hidden className="absolute inset-0 bg-page/70 backdrop-blur-sm" onClick={onClose} />
          <TradeForm
            state={state}
            counter={counter}
            proposerId={proposerId}
            offering={offering}
            draft={draft}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
