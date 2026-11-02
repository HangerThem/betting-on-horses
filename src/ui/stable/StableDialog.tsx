import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { coaches, type CoachId } from '@/data/coaches'
import { horseMap, horses, type HorseId } from '@/data/horses'
import { getSpace, type SpaceId } from '@/data/spaces'
import { stables } from '@/data/stables'
import { utilities, type UtilityId } from '@/data/utilities'
import { raisableCash } from '@/game/assets'
import { mortgageValue, rentQuote, unmortgageCost } from '@/game/engine'
import {
  ownedBy,
  type GameState,
  type OwnableId,
  type PlayerId,
  type RaceLevel,
} from '@/game/gameState'
import { horseRent, ownsStable, preparationRefund, seasonalRacePreparationPrice } from '@/game/race'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { Token } from '@/ui/board/Token'
import { CoachCard } from '@/ui/cards/CoachCard'
import { HorseCard } from '@/ui/cards/HorseCard'
import { UtilityCard } from '@/ui/cards/UtilityCard'
import { Button } from '@/ui/inputs/Button'
import { spaceColor } from '@/ui/spaceColor'
import { tradingPlayerId } from '@/ui/trade/tradeText'

const MAX_PREPARATIONS = 4
const SEASONAL_LEVEL = 5
const ENGLISH_ORDINALS = ['1st', '2nd', '3rd', '4th']

function isHorse(id: OwnableId): id is HorseId {
  return horseMap.has(id as HorseId)
}

/** What the next preparation on this horse costs and which step it is. */
function nextPreparation(horseId: HorseId, level: RaceLevel) {
  return level === MAX_PREPARATIONS
    ? { seasonal: true, cost: seasonalRacePreparationPrice(horseId) }
    : { seasonal: false, cost: horseMap.get(horseId)!.racePreparationPrice }
}

/** Why this horse can't be prepared right now, if it can't. */
function usePrepareProblem(state: GameState, playerId: PlayerId) {
  const { t } = useI18n()
  return (horseId: HorseId): string | undefined => {
    const { mortgaged, raceLevel } = state.ownership[horseId]
    if (raceLevel === SEASONAL_LEVEL) return t('stable.locked.max')
    if (mortgaged) return t('stable.locked.mortgaged')
    if (!ownsStable(state, playerId, horseMap.get(horseId)!.stableId)) {
      return t('stable.locked.incomplete')
    }
    if (state.players[playerId].money < nextPreparation(horseId, raceLevel).cost) {
      return t('stable.locked.money')
    }
    return undefined
  }
}

function PreparationPips({ color, level }: { color: string; level: RaceLevel }) {
  return (
    <span className="flex items-center gap-1" aria-hidden>
      {Array.from({ length: MAX_PREPARATIONS }, (_, i) => (
        <span
          key={i}
          className="h-2.5 w-5 rounded-full border border-white/20"
          style={i < level ? { backgroundColor: color, borderColor: color } : undefined}
        />
      ))}
      <span className={level === SEASONAL_LEVEL ? 'text-amber-300' : 'text-neutral-600'}>★</span>
    </span>
  )
}

// One owned space. Hovering, focusing or clicking it shows it in the preview.
function AssetRow({
  id,
  selected,
  onSelect,
  middle,
  rent,
  actions,
}: {
  id: OwnableId
  selected: boolean
  onSelect: () => void
  middle: ReactNode
  rent: string
  actions: ReactNode
}) {
  const { t, text, money } = useI18n()
  const space = getSpace(id as SpaceId)
  const price = 'buyPrice' in space ? space.buyPrice : 0

  return (
    <li>
      <div
        role="presentation"
        onMouseEnter={onSelect}
        onFocusCapture={onSelect}
        className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3 lg:grid-cols-[9rem_minmax(0,1fr)_4.5rem_auto] ${
          selected ? 'border-accent/70 bg-accent/10' : 'border-white/10 bg-panel'
        }`}
      >
        <button
          type="button"
          aria-label={text(space.name)}
          onClick={onSelect}
          className="flex min-w-0 cursor-pointer items-center gap-3 rounded text-left focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span
            className="h-9 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: spaceColor(space) }}
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-katari text-base font-semibold text-ink">
              {text(space.name)}
            </span>
            <span className="truncate text-xs text-muted">
              {t('stable.buyPrice', { amount: money(price) })}
            </span>
          </span>
        </button>
        <div className="min-w-0 max-lg:order-last max-lg:col-span-2">{middle}</div>
        <div className="flex flex-col max-lg:items-end">
          <span className="text-xs text-muted">{t('stable.rentNow')}</span>
          <span className="font-semibold text-ink tabular-nums">{rent}</span>
        </div>
        <div className="flex flex-wrap justify-end gap-1.5 max-lg:col-span-2">{actions}</div>
      </div>
    </li>
  )
}

function Group({ heading, children }: { heading: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="flex flex-wrap items-center gap-2 text-sm text-muted">{heading}</h3>
      <ul className="flex flex-col gap-2">{children}</ul>
    </section>
  )
}

function GroupTitle({ color, title }: { color: string; title: string }) {
  return (
    <>
      <span className="size-3.5 rounded" style={{ backgroundColor: color }} aria-hidden />
      <span className="font-semibold text-ink">{title}</span>
    </>
  )
}

function SpaceCard({ id }: { id: OwnableId }) {
  const space = getSpace(id as SpaceId)
  if (space.type === 'horse') return <HorseCard horseId={id as HorseId} />
  if (space.type === 'coach') return <CoachCard coachId={id as CoachId} />
  return <UtilityCard utilityId={id as UtilityId} />
}

// What the selected space's main action would do.
function ActionPreview({
  state,
  playerId,
  id,
}: {
  state: GameState
  playerId: PlayerId
  id: OwnableId
}) {
  const { t, text, money, language } = useI18n()
  const prepareProblem = usePrepareProblem(state, playerId)
  const { mortgaged, raceLevel } = state.ownership[id]
  const name = text(getSpace(id as SpaceId).name)

  let title: string
  const rows: { label: string; value: ReactNode }[] = []

  if (mortgaged) {
    title = t('stable.preview.lift', { name })
    rows.push({ label: t('stable.preview.cost'), value: money(unmortgageCost(id)) })
  } else if (isHorse(id) && !prepareProblem(id) && raceLevel < SEASONAL_LEVEL) {
    const next = nextPreparation(id, raceLevel)
    const ordinal = language === 'en' ? ENGLISH_ORDINALS[raceLevel] : `${raceLevel + 1}.`
    title = next.seasonal
      ? t('stable.preview.seasonal', { name })
      : t('stable.preview.prepare', { name, ordinal })
    rows.push({
      label: t('stable.preview.rent'),
      value: (
        <>
          {money(horseRent(id, raceLevel))} →{' '}
          <strong className="text-ink">{money(horseRent(id, (raceLevel + 1) as RaceLevel))}</strong>
        </>
      ),
    })
    rows.push({ label: t('stable.preview.cost'), value: money(next.cost) })
  } else if (isHorse(id) && prepareProblem(id)) {
    title = prepareProblem(id)!
  } else {
    title = t('stable.preview.mortgage', { name })
    rows.push({ label: t('stable.preview.pays'), value: money(mortgageValue(id)) })
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-accent/40 bg-accent/10 p-4 text-sm">
      <p className="font-semibold text-ink">{title}</p>
      {rows.map(({ label, value }) => (
        <div key={label} className="flex justify-between gap-3 text-muted">
          <span>{label}</span>
          <span className="tabular-nums">{value}</span>
        </div>
      ))}
    </div>
  )
}

function StableForm({
  state,
  playerId,
  onClose,
}: {
  state: GameState
  playerId: PlayerId
  onClose: () => void
}) {
  const { t, text, money } = useI18n()
  const titleId = useId()
  const game = useGame()
  const prepareProblem = usePrepareProblem(state, playerId)
  const player = state.players[playerId]
  const owned = ownedBy(state, playerId)
  const [selection, setSelection] = useState<OwnableId | null>(null)
  const selected = selection && owned.includes(selection) ? selection : (owned[0] ?? null)

  const rentNow = (id: OwnableId) => {
    if (state.ownership[id].mortgaged) return t('stable.noRent')
    const quote = rentQuote(state, id)
    return quote.type === 'flat'
      ? money(quote.amount)
      : t('stable.diceRent', { multiplier: quote.multiplier })
  }

  // Mortgage, or buying back what's already mortgaged.
  const mortgageButton = (id: OwnableId) => {
    const ownership = state.ownership[id]
    if (ownership.mortgaged) {
      const cost = unmortgageCost(id)
      return (
        <Button
          variant="secondary"
          locked={player.money < cost ? t('stable.locked.money') : undefined}
          onClick={() => game.unmortgageSpace(playerId, id)}
        >
          {t('stable.lift', { amount: money(cost) })}
        </Button>
      )
    }
    const prepared = ownership.raceLevel > 0
    return (
      <Button
        variant="secondary"
        locked={prepared ? t('stable.locked.sellFirst') : undefined}
        onClick={() => game.mortgageSpace(playerId, id)}
      >
        {prepared
          ? t('stable.mortgage')
          : t('stable.mortgageFor', { amount: money(mortgageValue(id)) })}
      </Button>
    )
  }

  const horseRow = (id: HorseId) => {
    const { mortgaged, raceLevel } = state.ownership[id]
    const next = raceLevel < SEASONAL_LEVEL ? nextPreparation(id, raceLevel) : null
    return (
      <AssetRow
        key={id}
        id={id}
        selected={selected === id}
        onSelect={() => setSelection(id)}
        rent={rentNow(id)}
        middle={
          <div className="flex flex-col gap-1">
            <PreparationPips color={spaceColor(getSpace(id))} level={raceLevel} />
            <span className="truncate text-xs text-muted">
              {mortgaged
                ? t('stable.mortgaged')
                : raceLevel === SEASONAL_LEVEL
                  ? t('stable.seasonal')
                  : t('stable.preparations', { count: raceLevel, max: MAX_PREPARATIONS })}
            </span>
          </div>
        }
        actions={
          <>
            <Button
              locked={prepareProblem(id)}
              onClick={() =>
                next?.seasonal
                  ? game.prepareForSeasonalRace(playerId, id)
                  : game.prepareForRace(playerId, id)
              }
            >
              {next?.seasonal
                ? t('stable.enterSeasonal', { amount: money(next.cost) })
                : t('stable.prepare', { amount: money(next?.cost ?? 0) })}
            </Button>
            <Button
              variant="secondary"
              locked={raceLevel === 0 ? t('stable.locked.noPreps') : undefined}
              onClick={() => game.sellRacePreparation(playerId, id)}
            >
              {raceLevel === 0
                ? t('stable.sellNone')
                : t('stable.sell', { amount: money(preparationRefund(id, raceLevel)) })}
            </Button>
            {mortgageButton(id)}
          </>
        }
      />
    )
  }

  const ownedStables = stables.flatMap((stable) => {
    const all = horses.filter((horse) => horse.stableId === stable.id)
    const mine = all.filter((horse) => owned.includes(horse.id)).map((horse) => horse.id)
    return mine.length > 0 ? [{ stable, all, mine }] : []
  })
  const myCoaches = coaches.filter((coach) => owned.includes(coach.id))
  const myUtilities = utilities.filter((utility) => owned.includes(utility.id))

  // Stables nobody else has a horse in: the ones still within reach, nearest first.
  const gettingClose = stables
    .flatMap((stable) => {
      const all = horses.filter((horse) => horse.stableId === stable.id)
      const holders = all.map((horse) => state.ownership[horse.id].ownerId)
      if (holders.some((id) => id !== null && id !== playerId)) return []
      const unowned = all.filter((horse) => state.ownership[horse.id].ownerId === null)
      if (unowned.length === 0) return []
      return [{ stable, all, unowned }]
    })
    .toSorted((a, b) => a.unowned.length - b.unowned.length)
    .slice(0, 2)

  return (
    <motion.dialog
      open
      aria-modal
      aria-labelledby={titleId}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="relative m-0 flex h-full max-h-[52rem] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-panel p-0 text-ink shadow-2xl shadow-black/60"
    >
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-6">
        <div className="flex min-w-0 items-center gap-4">
          <Token name={player.name} color={player.color} size={44} />
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id={titleId} className="type-heading text-ink">
              {t('stable.title', { name: player.name })}
            </h2>
            <p className="text-sm text-muted">{t('stable.subtitle')}</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-xs text-muted">{t('stable.cash')}</span>
            <span className="type-money text-2xl text-ink">{money(player.money)}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-xs text-muted">{t('stable.couldRaise')}</span>
            <span className="type-money text-2xl text-ink">
              {money(raisableCash(state, playerId))}
            </span>
          </div>
          <Button variant="secondary" size="large" aria-label={t('stable.close')} onClick={onClose}>
            ✕
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 divide-white/10 md:grid-cols-[minmax(0,1fr)_21rem] md:divide-x">
        <div className="flex min-h-0 flex-col gap-6 overflow-y-auto p-6">
          {owned.length === 0 && <p className="text-sm text-muted">{t('stable.empty')}</p>}

          {ownedStables.map(({ stable, all, mine }) => {
            const complete = mine.length === all.length
            return (
              <Group
                key={stable.id}
                heading={
                  <>
                    <GroupTitle
                      color={stable.color}
                      title={t('stable.stableName', { name: text(stable.name) })}
                    />
                    {complete ? (
                      <span className="rounded-full bg-gain/15 px-2 py-0.5 text-xs font-medium text-gain">
                        {t('stable.complete')}
                      </span>
                    ) : (
                      <span>{t('stable.ownedOf', { count: mine.length, total: all.length })}</span>
                    )}
                  </>
                }
              >
                {mine.map(horseRow)}
              </Group>
            )
          })}

          {myCoaches.length > 0 && (
            <Group
              heading={
                <>
                  <GroupTitle color="var(--color-space-coach)" title={t('stable.coaches')} />
                  <span>
                    {t('stable.coachesNote', { count: myCoaches.length, total: coaches.length })}
                  </span>
                </>
              }
            >
              {myCoaches.map(({ id, licensePrices }) => {
                const current = Math.min(myCoaches.length, licensePrices.length) - 1
                return (
                  <AssetRow
                    key={id}
                    id={id}
                    selected={selected === id}
                    onSelect={() => setSelection(id)}
                    rent={rentNow(id)}
                    middle={
                      <span className="flex flex-wrap gap-1">
                        {licensePrices.map((price, tier) => (
                          <span
                            key={price}
                            className={`rounded px-1.5 py-0.5 text-xs tabular-nums ${
                              tier === current
                                ? 'bg-space-coach font-semibold text-page'
                                : 'border border-white/10 text-muted'
                            }`}
                          >
                            {money(price)}
                          </span>
                        ))}
                      </span>
                    }
                    actions={mortgageButton(id)}
                  />
                )
              })}
            </Group>
          )}

          {myUtilities.length > 0 && (
            <Group
              heading={
                <>
                  <GroupTitle color="var(--color-space-service)" title={t('stable.services')} />
                  <span>{t('stable.servicesNote')}</span>
                </>
              }
            >
              {myUtilities.map(({ id }) => (
                <AssetRow
                  key={id}
                  id={id}
                  selected={selected === id}
                  onSelect={() => setSelection(id)}
                  rent={rentNow(id)}
                  middle={null}
                  actions={mortgageButton(id)}
                />
              ))}
            </Group>
          )}

          {gettingClose.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <h3 className="font-semibold text-ink">{t('stable.gettingClose')}</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {gettingClose.map(({ stable, all, unowned }) => (
                  <li
                    key={stable.id}
                    className="flex items-center gap-3 rounded-xl border border-dashed border-white/15 px-4 py-3 text-sm text-muted"
                  >
                    <span
                      className="size-3.5 shrink-0 rounded"
                      style={{ backgroundColor: stable.color }}
                      aria-hidden
                    />
                    {t('stable.closeNote', {
                      stable: text(stable.name),
                      count: all.length - unowned.length,
                      total: all.length,
                      missing: unowned.map((horse) => text(horse.name)).join(', '),
                    })}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {selected && (
          <aside className="flex min-h-0 flex-col items-center gap-4 overflow-y-auto p-6 max-md:hidden">
            {/* The card has a fixed size; this draws it at about three quarters of that. */}
            <div className="h-84 w-61.5 shrink-0">
              <div className="origin-top-left scale-75">
                <SpaceCard id={selected} />
              </div>
            </div>
            <div className="w-full">
              <ActionPreview state={state} playerId={playerId} id={selected} />
            </div>
          </aside>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 p-6">
        <p className="text-sm text-muted">{t('stable.footer')}</p>
        <Button variant="confirm" size="large" onClick={onClose}>
          {t('stable.done')}
        </Button>
      </footer>
    </motion.dialog>
  )
}

/** "My stable": the current player's spaces, with everything they can do to them. Closes itself
 * once it's no longer their moment to manage them. */
export function StableDialog({
  state,
  open,
  onClose,
}: {
  state: GameState
  open: boolean
  onClose: () => void
}) {
  const playerId = open ? tradingPlayerId(state) : null

  useEffect(() => {
    if (!playerId) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [playerId, onClose])

  return createPortal(
    <AnimatePresence>
      {playerId && (
        <motion.div
          key="stable"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            aria-hidden
            className="absolute inset-0 bg-page/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <StableForm state={state} playerId={playerId} onClose={onClose} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
