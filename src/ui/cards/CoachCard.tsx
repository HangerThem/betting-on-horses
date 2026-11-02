import { useI18n } from '@/i18n/useI18n'
import { Card } from './Card'
import { COACH_COLOR, coachMap, type CoachId } from '@/data/coaches'

export function CoachCard({ coachId }: { coachId: CoachId }) {
  const coach = coachMap.get(coachId)

  if (!coach) {
    throw new Error(`Coach with ID ${coachId} not found`)
  }

  const { text, money, t } = useI18n()

  return (
    <Card color={COACH_COLOR}>
      <h3 className="font-katari text-3xl font-semibold">{text(coach.name)}</h3>

      <img src="stop_watch.svg" alt={t('coach.imageAlt')} className="my-2 h-24 w-24" />

      <div className="flex w-full justify-between border-b-2 border-neutral-300 pb-1 text-sm">
        <span>{t('coach.buyPrice')}</span>
        <span className="font-medium">{money(coach.buyPrice)}</span>
      </div>

      <div className="w-full space-y-1 text-sm">
        <p className="border-b-2 border-neutral-300 pb-1 text-sm font-semibold">
          {t('coach.rentHeading')}
        </p>

        {coach.licensePrices.map((licensePrice, i) => (
          <div
            className="flex items-center justify-between"
            key={coach.id + '-license-' + licensePrice}
          >
            <span>
              {i + 1}. {t('coach.license')}
            </span>
            <span className="font-medium">{money(licensePrice)}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}
