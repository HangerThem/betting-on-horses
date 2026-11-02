import { useState, type ReactNode } from 'react'
import { coaches } from '@/data/coaches'
import { horseMap, horses, type HorseId } from '@/data/horses'
import { getSpace, type SpaceId } from '@/data/spaces'
import { stables } from '@/data/stables'
import { utilities } from '@/data/utilities'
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
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { Token } from '@/ui/board/Token'
import { SpaceCard } from '@/ui/cards/SpaceCard'
import { StatusPill } from '@/ui/feedback/StatusPill'
import { Button } from '@/ui/inputs/Button'
import { Sheet, SheetFooter, SheetHeader, SheetTitle } from '@/ui/layout/Sheet'
import { spaceColor } from '@/ui/spaceColor'
import { tradingPlayerId } from '@/ui/trade/tradeText'

type StableTab = 'races' | 'mortgages'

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
      <span className={level === SEASONAL_LEVEL ? 'text-warning' : 'text-muted'}>★</span>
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
  mortgaged,
}: {
  id: OwnableId
  mortgaged: boolean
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
        className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3 transition-colors lg:grid-cols-[9rem_minmax(0,1fr)_4.5rem_auto] ${
          selected
            ? 'border-accent/70 bg-accent/10'
            : 'border-white/10 bg-panel hover:border-white/25'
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
            style={
              mortgaged
                ? {
                    background: `repeating-linear-gradient(135deg, ${spaceColor(space)} 0 3px, transparent 3px 6px)`,
                  }
                : { backgroundColor: spaceColor(space) }
            }
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate type-name text-ink">{text(space.name)}</span>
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

// What the selected space's main action would do.
function ActionPreview({
  state,
  playerId,
  id,
  tab,
}: {
  state: GameState
  playerId: PlayerId
  id: OwnableId
  tab: StableTab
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
  } else if (tab === 'mortgages') {
    title = raceLevel > 0 ? t('stable.locked.sellFirst') : t('stable.preview.mortgage', { name })
    if (raceLevel === 0) {
      rows.push({ label: t('stable.preview.pays'), value: money(mortgageValue(id)) })
    }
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
  initialTab,
  onClose,
}: {
  state: GameState
  playerId: PlayerId
  initialTab: StableTab
  onClose: () => void
}) {
  const { t, text, money } = useI18n()
  const game = useGame()
  const prepareProblem = usePrepareProblem(state, playerId)
  const player = state.players[playerId]
  const owned = ownedBy(state, playerId)
  const [selection, setSelection] = useState<OwnableId | null>(null)
  const [tab, setTab] = useState(initialTab)
  const mortgagedCount = owned.filter((id) => state.ownership[id].mortgaged).length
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
        mortgaged={state.ownership[id].mortgaged}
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
    <>
      <SheetHeader>
        <div className="flex min-w-0 items-center gap-4">
          <Token name={player.name} color={player.color} size={TOKEN_SIZE.turn} />
          <div className="flex min-w-0 flex-col gap-1">
            <SheetTitle>{t('stable.title', { name: player.name })}</SheetTitle>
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
      </SheetHeader>

      <div role="tablist" className="flex gap-6 border-b border-white/10 px-6">
        {(['races', 'mortgages'] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex cursor-pointer items-center gap-2 border-b-2 py-3 text-sm font-medium transition-colors ${tab === id ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {t(id === 'races' ? 'stable.tab.races' : 'stable.tab.mortgages')}
            {id === 'mortgages' && mortgagedCount > 0 && (
              <StatusPill tone="warning">{mortgagedCount}</StatusPill>
            )}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 divide-white/10 md:grid-cols-[minmax(0,1fr)_21rem] md:divide-x">
        <div className="flex min-h-0 flex-col gap-6 overflow-y-auto p-6">
          {owned.length === 0 && <p className="text-sm text-muted">{t('stable.empty')}</p>}

          {tab === 'mortgages' && owned.length > 0 && (
            <ul className="flex flex-col gap-2">
              {owned
                .toSorted(
                  (a, b) =>
                    Number(state.ownership[b].mortgaged) - Number(state.ownership[a].mortgaged),
                )
                .map((id) => (
                  <AssetRow
                    key={id}
                    id={id}
                    mortgaged={state.ownership[id].mortgaged}
                    selected={selected === id}
                    onSelect={() => setSelection(id)}
                    rent={rentNow(id)}
                    middle={
                      <span className="text-xs text-muted">
                        {t(
                          state.ownership[id].mortgaged
                            ? 'stable.mortgaged'
                            : 'stable.tab.notMortgaged',
                        )}
                      </span>
                    }
                    actions={mortgageButton(id)}
                  />
                ))}
            </ul>
          )}

          {tab === 'races' && (
            <>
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
                          <StatusPill tone="complete">{t('stable.complete')}</StatusPill>
                        ) : (
                          <span>
                            {t('stable.ownedOf', { count: mine.length, total: all.length })}
                          </span>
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
                        {t('stable.coachesNote', {
                          count: myCoaches.length,
                          total: coaches.length,
                        })}
                      </span>
                    </>
                  }
                >
                  {myCoaches.map(({ id, licensePrices }) => {
                    const current = Math.min(myCoaches.length, licensePrices.length) - 1
                    return (
                      <AssetRow
                        key={id}
                        mortgaged={state.ownership[id].mortgaged}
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
                      mortgaged={state.ownership[id].mortgaged}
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
            </>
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
              <ActionPreview state={state} playerId={playerId} id={selected} tab={tab} />
            </div>
          </aside>
        )}
      </div>

      <SheetFooter>
        <p className="text-sm text-muted">{t('stable.footer')}</p>
        <Button variant="confirm" size="large" data-focus-default onClick={onClose}>
          {t('stable.done')}
        </Button>
      </SheetFooter>
    </>
  )
}

/** "My stable": the current player's spaces, with everything they can do to them. Closes itself
 * once it's no longer their moment to manage them. */
export function StableDialog({
  state,
  open,
  tab = 'races',
  onClose,
}: {
  state: GameState
  open: boolean
  tab?: StableTab
  onClose: () => void
}) {
  const playerId = open ? tradingPlayerId(state) : null

  return (
    <Sheet open={playerId !== null} onDismiss={onClose} className="h-full max-h-[52rem] max-w-6xl">
      {playerId && (
        <StableForm state={state} playerId={playerId} initialTab={tab} onClose={onClose} />
      )}
    </Sheet>
  )
}
