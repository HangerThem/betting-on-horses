import { motion } from 'motion/react'
import { coaches } from '@/data/coaches'
import { horses } from '@/data/horses'
import { getSpace, type SpaceId } from '@/data/spaces'
import { stableMap } from '@/data/stables'
import { ownableBuyPrice } from '@/game/engine'
import { ownedBy, type GamePhase, type GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { CentreCard, SpaceCard } from '@/ui/cards/SpaceCard'
import { Button } from '@/ui/inputs/Button'

type PurchasePhase = Extract<GamePhase, { type: 'awaitingPurchase' }>

/** What this space would do for the buyer: its stable, or how many of its kind they'd hold. */
function SetBox({ state, phase }: { state: GameState; phase: PurchasePhase }) {
  const { t, text, money } = useI18n()
  const space = getSpace(phase.spaceId as SpaceId)
  const owned = ownedBy(state, phase.playerId)

  if (space.type === 'horse') {
    const stable = stableMap.get(space.stableId)!
    const members = horses.filter((horse) => horse.stableId === space.stableId)
    const others = members.filter((horse) => horse.id !== space.id)
    const finishes = others.every((horse) => owned.includes(horse.id))
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-felt-deepest/50 p-3 text-sm">
        <span className="flex items-center gap-2 text-ink">
          <span className="size-3 rounded" style={{ backgroundColor: stable.color }} aria-hidden />
          {t('buy.stable', { stable: text(stable.name), count: members.length })}
        </span>
        <ul className="flex flex-wrap gap-1.5">
          {members.map((horse) => {
            const ownerId = state.ownership[horse.id].ownerId
            const isThis = horse.id === space.id
            let label = text(horse.name)
            if (!isThis) {
              const holder =
                ownerId === null
                  ? t('buy.free')
                  : ownerId === phase.playerId
                    ? t('buy.yours')
                    : state.players[ownerId].name
              label = `${label} · ${holder}`
            }
            return (
              <li
                key={horse.id}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${isThis ? 'text-page' : 'border border-dashed border-white/25 text-ink'}`}
                style={isThis ? { backgroundColor: stable.color } : undefined}
              >
                {label}
              </li>
            )
          })}
        </ul>
        <span className="text-xs text-felt-text">
          {t(finishes ? 'buy.finishes' : 'buy.ownAll')}
        </span>
      </div>
    )
  }

  if (space.type === 'coach') {
    const held = owned.filter((id) => getSpace(id as SpaceId).type === 'coach').length
    const rent = space.licensePrices[Math.min(held, space.licensePrices.length - 1)]
    return (
      <p className="rounded-xl border border-white/10 bg-felt-deepest/50 p-3 text-sm text-ink">
        {t('buy.coaches', { count: held + 1, total: coaches.length, rent: money(rent) })}
      </p>
    )
  }

  if (space.type === 'utility') {
    const paired = owned.includes(space.pairedWith)
    return (
      <p className="rounded-xl border border-white/10 bg-felt-deepest/50 p-3 text-sm text-ink">
        {t('buy.service', { multiplier: paired ? space.rent.paired : space.rent.base })}
      </p>
    )
  }
  return null
}

/** Landed on a free space: the card, what it would mean for the buyer, and the choice. */
export function PurchaseSheet({ state, phase }: { state: GameState; phase: PurchasePhase }) {
  const { t, text, money } = useI18n()
  const buySpace = useGame((s) => s.buySpace)
  const declinePurchase = useGame((s) => s.declinePurchase)
  const player = state.players[phase.playerId]
  const price = ownableBuyPrice(phase.spaceId)
  const name = text(getSpace(phase.spaceId as SpaceId).name)
  const canAfford = player.money >= price

  return (
    <motion.div
      className="flex w-full items-center justify-center gap-6 phone:grid phone:flex-1 phone:grid-cols-[auto_minmax(0,1fr)] phone:content-start phone:gap-3"
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      <CentreCard>
        <SpaceCard id={phase.spaceId} />
      </CentreCard>
      <div className="flex w-64 shrink-0 flex-col gap-3 phone:contents phone:[&>*:not(:first-child)]:col-span-2">
        <div className="flex flex-col">
          <span className="type-label text-felt-text">{t('buy.eyebrow')}</span>
          <span className="truncate type-heading text-ink">{name}</span>
        </div>
        <SetBox state={state} phase={phase} />
        <div className="flex items-center justify-between gap-3 text-sm text-ink">
          <span>{t('buy.cashAfter')}</span>
          <span className="tabular-nums">
            {money(player.money)} →{' '}
            <strong className={canAfford ? '' : 'text-loss'}>{money(player.money - price)}</strong>
          </span>
        </div>
        <Button
          size="large"
          cover="full"
          locked={canAfford ? undefined : t('buy.cantAfford')}
          onClick={() => buySpace(phase.playerId)}
        >
          {t('buy.buy', { price: money(price) })}
        </Button>
        <Button variant="felt" size="large" cover="full" onClick={declinePurchase}>
          {t(state.config.auctionOnDecline ? 'buy.declineAuction' : 'buy.decline')}
        </Button>
      </div>
    </motion.div>
  )
}
