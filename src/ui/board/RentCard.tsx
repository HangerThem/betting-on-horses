import { motion } from 'motion/react'
import { getSpace, type SpaceId } from '@/data/spaces'
import { ownedBy, rentToConfirm, type GameState, type RentPayment } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { Token } from '@/ui/board/Token'
import { Money } from '@/ui/feedback/Money'
import { Button } from '@/ui/inputs/Button'
import { spaceColor } from '@/ui/spaceColor'

/** The space's whole rent ladder, with the rung just paid marked. */
function useRentRows(state: GameState, rent: RentPayment) {
  const { t, money } = useI18n()
  const space = getSpace(rent.spaceId as SpaceId)
  const { raceLevel } = state.ownership[rent.spaceId]

  if (space.type === 'horse') {
    const prepared = space.raceProfits.slice(0, 4).map((amount, i) => ({
      label: i === 0 ? t('rent.onePrep') : t('rent.preps', { count: i + 1 }),
      value: money(amount),
      current: raceLevel === i + 1,
    }))
    return [
      { label: t('rent.unprepared'), value: money(space.horseRentPrice), current: raceLevel === 0 },
      ...prepared,
      { label: t('rent.seasonal'), value: money(space.raceProfits[4]), current: raceLevel === 5 },
    ]
  }
  if (space.type === 'coach') {
    const held = ownedBy(state, rent.ownerId).filter(
      (id) => getSpace(id as SpaceId).type === 'coach',
    ).length
    return space.licensePrices.map((amount, i) => ({
      label: t('rent.coaches', { count: i + 1 }),
      value: money(amount),
      current: Math.min(held, space.licensePrices.length) === i + 1,
    }))
  }
  if (space.type === 'utility') {
    const paired = state.ownership[space.pairedWith].ownerId === rent.ownerId
    return [
      {
        label: t('rent.oneService'),
        value: t('rent.dice', { multiplier: space.rent.base }),
        current: !paired,
      },
      {
        label: t('rent.bothServices'),
        value: t('rent.dice', { multiplier: space.rent.paired }),
        current: paired,
      },
    ]
  }
  return []
}

/** Rent just taken on landing: the ladder, where the money went, and the payer's confirmation.
 * A bot's payment just shows, until its turn moves on. */
export function RentCard({ state, rent }: { state: GameState; rent: RentPayment }) {
  const { t, text, money, number } = useI18n()
  const acknowledgeRent = useGame((s) => s.acknowledgeRent)
  const rows = useRentRows(state, rent)
  const space = getSpace(rent.spaceId as SpaceId)
  const payer = state.players[rent.payerId]
  const owner = state.players[rent.ownerId]
  const icon =
    space.type === 'horse' ? 'horse_head.svg' : space.type === 'coach' ? 'stop_watch.svg' : null

  return (
    <div className="w-[min(26rem,100%)] overflow-hidden rounded-2xl bg-card text-card-ink shadow-2xl shadow-black/50">
      <div className="h-3" style={{ backgroundColor: spaceColor(space) }} />
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <span className="type-label text-card-muted">
              {t('rent.owner', { name: owner.name })}
            </span>
            <span className="truncate type-heading">{text(space.name)}</span>
          </div>
          {icon && <img src={icon} alt="" className="size-10 shrink-0" />}
        </div>

        <ul className="flex flex-col gap-0.5 text-sm">
          {rows.map(({ label, value, current }) => (
            <motion.li
              key={label}
              animate={current ? { scale: [1, 1.04, 1] } : undefined}
              transition={{ duration: 0.4, delay: 0.2 }}
              aria-current={current || undefined}
              className={`flex justify-between gap-3 rounded-lg px-2.5 py-1.5 ${current ? 'bg-card-ink font-medium text-card' : 'text-card-muted'}`}
            >
              <span>{label}</span>
              <span className="tabular-nums">{value}</span>
            </motion.li>
          ))}
        </ul>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-card-line/70 px-3 py-2 text-sm tabular-nums">
          <span className="flex items-center gap-2">
            <Token name={payer.name} color={payer.color} size={TOKEN_SIZE.list} />
            <span>
              {number(rent.payerBefore)} →{' '}
              <strong>
                <Money plain from={rent.payerBefore} amount={rent.payerBefore - rent.amount} />
              </strong>
            </span>
          </span>
          <span aria-hidden>→</span>
          <span className="flex items-center gap-2">
            <Token name={owner.name} color={owner.color} size={TOKEN_SIZE.list} />
            <span>
              {number(rent.ownerBefore)} →{' '}
              <strong>
                <Money plain from={rent.ownerBefore} amount={rent.ownerBefore + rent.amount} />
              </strong>
            </span>
          </span>
        </div>

        {rentToConfirm(state) && (
          <Button
            size="large"
            cover="full"
            className="bg-card-ink text-card shadow-none hover:bg-field"
            onClick={acknowledgeRent}
          >
            {t('rent.pay', { amount: money(rent.amount) })}
          </Button>
        )}
      </div>
    </div>
  )
}
