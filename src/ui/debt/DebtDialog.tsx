import { motion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { fortuneCardMap, type FortuneCardId } from '@/data/fortune'
import { horseMap, type HorseId } from '@/data/horses'
import { getSpace, type SpaceId } from '@/data/spaces'
import { canUndoRaise, raisedCash } from '@/game/debt'
import { mortgageValue, unmortgageCost } from '@/game/engine'
import {
  ownedBy,
  type DebtPhase,
  type GameState,
  type OwnableId,
  type RaceLevel,
  type RaisedCash,
} from '@/game/gameState'
import { horseRent, preparationRefund } from '@/game/race'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { Token } from '@/ui/board/Token'
import { Button } from '@/ui/inputs/Button'
import { Sheet, SheetFooter, SheetHeader, SheetTitle } from '@/ui/layout/Sheet'
import { spaceColor } from '@/ui/spaceColor'
import { TradeDialog } from '@/ui/trade/TradeDialog'

const BAR_SPRING = { type: 'spring', stiffness: 160, damping: 22 } as const

const DONE = 'border-accent/60 bg-accent/15'
const OPEN = 'border-white/10 bg-panel'

export function WayRow({
  color,
  title,
  note,
  amount,
  tone = OPEN,
  dim = false,
  action,
}: {
  color: string
  title: string
  note: string
  amount: string
  tone?: string
  dim?: boolean
  action: ReactNode
}) {
  return (
    <li className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 ${tone}`}>
      <span
        className={`h-9 w-1.5 shrink-0 rounded-full ${dim ? 'opacity-40' : ''}`}
        style={{ backgroundColor: color }}
      />
      <span className={`flex min-w-0 flex-1 flex-col ${dim ? 'opacity-50' : ''}`}>
        <span className="truncate font-medium text-ink">{title}</span>
        <span className="truncate text-xs text-muted">{note}</span>
      </span>
      <span className={`shrink-0 type-money text-accent-soft ${dim ? 'opacity-50' : ''}`}>
        {amount}
      </span>
      <div className="flex w-24 shrink-0 justify-end">{action}</div>
    </li>
  )
}

function usePreparationRows(state: GameState, phase: DebtPhase) {
  const { t, text, money } = useI18n()
  const game = useGame()
  const raised = phase.raised ?? []
  const rows: { key: string; order: number; node: ReactNode }[] = []

  const sellRow = (horseId: HorseId, level: RaceLevel, total: number, step?: RaisedCash) => {
    const lost = horseRent(horseId, level) - horseRent(horseId, (level - 1) as RaceLevel)
    const undoable = step && canUndoRaise(state, step)
    rows.push({
      key: `sell-${horseId}-${level}`,
      order: lost,
      node: (
        <WayRow
          key={`sell-${horseId}-${level}`}
          color={spaceColor(getSpace(horseId))}
          title={t('debt.sell', { name: text(getSpace(horseId).name) })}
          note={t('debt.sellNote', {
            level,
            total,
            from: money(horseRent(horseId, level)),
            to: money(horseRent(horseId, (level - 1) as RaceLevel)),
          })}
          amount={`+${money(preparationRefund(horseId, level))}`}
          tone={step ? DONE : OPEN}
          action={
            step ? (
              <Button
                variant="secondary"
                cover="full"
                locked={undoable ? undefined : t('debt.undoLocked')}
                onClick={() => game.undoRaise(step)}
              >
                {t('debt.undo')}
              </Button>
            ) : (
              <Button variant="confirm" cover="full" onClick={() => game.raiseBySelling(horseId)}>
                {t('debt.doIt')}
              </Button>
            )
          }
        />
      ),
    })
  }

  for (const id of ownedBy(state, phase.debtorId)) {
    if (!horseMap.has(id as HorseId)) continue
    const horseId = id as HorseId
    const current = state.ownership[horseId].raceLevel
    const sold = raised.filter(
      (step): step is Extract<RaisedCash, { kind: 'sell' }> =>
        step.kind === 'sell' && step.horseId === horseId,
    )
    const total = current + sold.length
    if (current > 0) sellRow(horseId, current, total)
    for (const step of sold) sellRow(horseId, step.level, total, step)
  }
  return rows.toSorted((a, b) => a.order - b.order).map((row) => row.node)
}

// Rough order for mortgages: taken ones and open ones by what they pay, locked ones last.
function useMortgageRows(state: GameState, phase: DebtPhase) {
  const { t, text, money } = useI18n()
  const game = useGame()
  const raised = phase.raised ?? []
  const stepFor = (id: OwnableId) =>
    raised.find((step) => step.kind === 'mortgage' && step.spaceId === id)

  return ownedBy(state, phase.debtorId)
    .filter((id) => !state.ownership[id].mortgaged || stepFor(id))
    .toSorted(
      (a, b) =>
        Number(state.ownership[a].raceLevel > 0) - Number(state.ownership[b].raceLevel > 0) ||
        mortgageValue(b) - mortgageValue(a),
    )
    .map((id) => {
      const step = stepFor(id)
      const name = text(getSpace(id as SpaceId).name)
      const locked = state.ownership[id].raceLevel > 0
      return (
        <WayRow
          key={id}
          color={spaceColor(getSpace(id as SpaceId))}
          title={t('debt.mortgage', { name })}
          note={
            locked
              ? t('debt.mortgageLocked')
              : t('debt.mortgageNote', { cost: money(unmortgageCost(id)) })
          }
          amount={`+${money(mortgageValue(id))}`}
          tone={step ? DONE : OPEN}
          dim={locked}
          action={
            step ? (
              <Button
                variant="secondary"
                cover="full"
                locked={canUndoRaise(state, step) ? undefined : t('debt.undoLocked')}
                onClick={() => game.undoRaise(step)}
              >
                {t('debt.undo')}
              </Button>
            ) : locked ? (
              <Button cover="full" locked={t('debt.mortgageLocked')}>
                {t('debt.locked')}
              </Button>
            ) : (
              <Button variant="confirm" cover="full" onClick={() => game.raiseByMortgaging(id)}>
                {t('debt.doIt')}
              </Button>
            )
          }
        />
      )
    })
}

/** What's owed, how far the player's cash and what they've raised cover it, and every way of
 * raising the rest. It stays up until the debt is settled, one way or the other. */
export function DebtDialog({ state, phase }: { state: GameState; phase: DebtPhase }) {
  const { t, text, money } = useI18n()
  const game = useGame()
  const [sellingCard, setSellingCard] = useState<FortuneCardId | null>(null)
  const [confirmingBankruptcy, setConfirmingBankruptcy] = useState(false)
  const preparationRows = usePreparationRows(state, phase)
  const mortgageRows = useMortgageRows(state, phase)

  const debtor = state.players[phase.debtorId]
  const creditor = phase.creditorId === 'bank' ? null : state.players[phase.creditorId]
  const creditorName = creditor ? creditor.name : t('log.bank')
  const raised = raisedCash(phase)
  const cash = debtor.money - raised
  const covered = debtor.money >= phase.amount

  const cashShare = Math.min(cash / phase.amount, 1) * 100
  const raisedShare = Math.min(raised / phase.amount, 1 - Math.min(cash / phase.amount, 1)) * 100

  function reasonText(): string {
    const { reason } = phase
    if (reason?.kind === 'rent') {
      const space = text(getSpace(reason.spaceId).name)
      const level = state.ownership[reason.spaceId as OwnableId].raceLevel
      if (level === 1) return t('debt.reason.rentOne', { space })
      if (level > 1 && level < 5) return t('debt.reason.rentMany', { space, count: level })
      if (level === 5) return t('debt.reason.rentSeasonal', { space })
      return t('debt.reason.rent', { space })
    }
    if (reason?.kind === 'fee') {
      return t('debt.reason.fee', { space: text(getSpace(reason.spaceId).name) })
    }
    return t(reason?.kind === 'card' ? 'debt.reason.card' : 'debt.reason.other')
  }

  if (sellingCard) {
    return (
      <TradeDialog
        state={state}
        open
        proposerId={debtor.id}
        offering={sellingCard}
        onClose={() => setSellingCard(null)}
      />
    )
  }

  return (
    <Sheet className="max-w-3xl border-loss/40">
      <SheetHeader className="flex-col flex-nowrap items-stretch">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="type-label text-loss">{t('debt.eyebrow')}</span>
            <SheetTitle>
              {t('debt.title', {
                name: debtor.name,
                creditor: creditorName,
                amount: money(phase.amount),
              })}
            </SheetTitle>
            <p className="text-sm text-muted">{reasonText()}</p>
          </div>
          {creditor && <Token name={creditor.name} color={creditor.color} size={TOKEN_SIZE.turn} />}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex h-3 overflow-hidden rounded-full bg-field">
            <motion.div
              className={`h-full transition-colors ${covered ? 'bg-gain' : 'bg-ink'}`}
              initial={false}
              animate={{ width: `${cashShare}%` }}
              transition={BAR_SPRING}
            />
            <motion.div
              className="h-full"
              style={{
                background:
                  'repeating-linear-gradient(135deg, var(--color-accent) 0 6px, var(--color-accent-start) 6px 12px)',
              }}
              initial={false}
              animate={{ width: `${raisedShare}%` }}
              transition={BAR_SPRING}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-ink">{t('debt.cash', { amount: money(cash) })}</span>
            <span className="text-accent-soft">{t('debt.raised', { amount: money(raised) })}</span>
            {covered ? (
              <span className="font-medium text-gain">
                {t('debt.covered', { amount: money(debtor.money - phase.amount) })}
              </span>
            ) : (
              <span className="font-medium text-loss">
                {t('debt.short', { amount: money(phase.amount - debtor.money) })}
              </span>
            )}
          </div>
        </div>
      </SheetHeader>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6">
        <h3 className="type-label text-muted">{t('debt.ways')}</h3>
        <ul className="flex flex-col gap-2">
          {preparationRows}
          {mortgageRows}
          {[...new Set(debtor.heldCards)].map((id) => (
            <WayRow
              key={id}
              color="var(--color-space-fortune)"
              title={t('debt.sellCard', { card: text(fortuneCardMap.get(id)!.title) })}
              note={t('debt.sellCardNote')}
              amount={t('debt.offer')}
              action={
                <Button variant="confirm" cover="full" onClick={() => setSellingCard(id)}>
                  {t('debt.doIt')}
                </Button>
              }
            />
          ))}
        </ul>
      </div>

      <SheetFooter>
        {confirmingBankruptcy ? (
          <div className="flex gap-2">
            <Button variant="destructive" size="large" padHold onClick={game.declareBankruptcy}>
              {t('debt.confirmBankrupt')}
            </Button>
            <Button
              variant="secondary"
              size="large"
              padAction="back"
              onClick={() => setConfirmingBankruptcy(false)}
            >
              {t('debt.keepPlaying')}
            </Button>
          </div>
        ) : (
          <Button variant="destructive" size="large" onClick={() => setConfirmingBankruptcy(true)}>
            {t('debt.bankrupt')}
          </Button>
        )}
        <div className="flex flex-wrap items-center justify-end gap-4">
          <p className="text-sm text-muted">
            {t(creditor ? 'debt.bankruptNote' : 'debt.bankruptNoteBank', {
              name: debtor.name,
              creditor: creditorName,
            })}
          </p>
          <motion.span
            className="inline-flex"
            initial={false}
            animate={{ scale: covered ? [1, 1.1, 1] : 1 }}
            transition={{ duration: 0.35 }}
          >
            <Button
              size="large"
              locked={
                covered
                  ? undefined
                  : t('debt.short', { amount: money(phase.amount - debtor.money) })
              }
              padDefault
              onClick={game.payDebt}
            >
              {t('debt.pay', { creditor: creditorName, amount: money(phase.amount) })}
            </Button>
          </motion.span>
        </div>
      </SheetFooter>
    </Sheet>
  )
}
