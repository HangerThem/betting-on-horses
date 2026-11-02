import { useI18n } from '@/i18n/useI18n'
import { Card } from './Card'
import { UTILITY_COLOR, utilityMap, type UtilityId } from '@/data/utilities'

export function UtilityCard({ utilityId }: { utilityId: UtilityId }) {
  const utility = utilityMap.get(utilityId)

  if (!utility) {
    throw new Error(`Utility with ID ${utilityId} not found`)
  }

  if (!utility.pairedWith) {
    throw new Error(`Utility with ID ${utilityId} has no paired utility`)
  }

  const partner = utilityMap.get(utility.pairedWith as UtilityId)

  if (!partner) {
    throw new Error(
      `Paired utility with ID ${utility.pairedWith} not found for utility ${utilityId}`,
    )
  }

  const { text, money, t } = useI18n()

  return (
    <Card color={UTILITY_COLOR}>
      <h3 className="font-katari text-3xl font-semibold">{text(utility.name)}</h3>

      <img src={utility.icon + '.svg'} alt={text(utility.altText)} className="my-2 h-24 w-24" />

      <div className="flex w-full justify-between border-b-2 border-neutral-300 pb-1 text-sm">
        <span>{t('utility.buyPrice')}</span>
        <span className="font-medium">{money(utility.buyPrice)}</span>
      </div>

      <div className="w-full space-y-1 text-sm">
        <p className="border-b-2 border-neutral-300 pb-1 text-sm font-semibold">
          {t('utility.rentHeading')}
        </p>

        <div className="flex items-center justify-between">
          <span>{t('utility.rentAlone')}</span>
          <span className="font-medium">× {utility.rent.base}</span>
        </div>

        <div className="flex items-center justify-between">
          <span>{t('utility.rentPaired', { name: text(partner.name) })}</span>
          <span className="font-medium">× {utility.rent.paired}</span>
        </div>
      </div>
    </Card>
  )
}
