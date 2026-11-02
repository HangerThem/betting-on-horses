import { stableMap } from '@/data/stables'

import { horseMap, type HorseId } from '@/data/horses'
import { useI18n } from '@/i18n/useI18n'
import { seasonalRacePreparationPrice } from '@/game/race'
import { Card } from './Card'

export function HorseCard({ horseId }: { horseId: HorseId }) {
  const horse = horseMap.get(horseId)

  if (!horse) {
    throw new Error(`Horse with ID ${horseId} not found`)
  }

  const { t, text, money } = useI18n()

  const stableColor = stableMap.get(horse.stableId)?.color

  return (
    <Card color={stableColor}>
      <h3 className="font-katari text-3xl font-semibold">{text(horse.name)}</h3>
      <img src="horse_head.svg" alt={t('horse.imageAlt')} className="my-2 h-16 w-16" />
      <div className="w-full space-y-1 text-sm">
        <div className="flex justify-between">
          <span>{t('horse.buyPrice')}</span>
          <span className="font-medium">{money(horse.buyPrice)}</span>
        </div>
        <div className="flex justify-between border-b-2 border-neutral-300 pb-1">
          <span>{t('horse.rentPrice')}</span>
          <span className="font-medium">{money(horse.horseRentPrice)}</span>
        </div>
        {horse.raceProfits.slice(0, -1).map((profit, i) => (
          <div className="flex justify-between" key={horse.id + '-profit-' + profit}>
            <span>{t('horse.raceProfit', { count: i + 1 })}</span>
            <span className="font-medium">{money(profit)}</span>
          </div>
        ))}
        <div className="flex justify-between border-t-2 border-neutral-300 pt-1">
          <span>{t('horse.seasonalRaceProfit')}</span>
          <span className="font-medium">{money(horse.raceProfits[4])}</span>
        </div>
        <div className="flex justify-between border-t-2 border-neutral-300 pt-1">
          <span>{t('horse.racePreparationPrice')}</span>
          <span className="font-medium">{money(horse.racePreparationPrice)}</span>
        </div>
        <div className="flex justify-between">
          <span>{t('horse.seasonalRacePreparationPrice')}</span>
          <span className="font-medium">{money(seasonalRacePreparationPrice(horse.id))}</span>
        </div>
      </div>
    </Card>
  )
}
