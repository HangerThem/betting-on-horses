import { useI18n } from '@/i18n/useI18n'
import { Card, DoubleSidedCard } from './Card'
import { FINANCE_COLOR, financeCardMap, type FinanceCardId } from '@/data/finance'
import { renderCardText, renderText } from '@/game/cardText'

export function FinanceCardBack() {
  const { t } = useI18n()

  return (
    <Card color={FINANCE_COLOR}>
      <img src="coins.svg" alt={t('finance.imgAlt')} className="h-48 w-48" />
    </Card>
  )
}

/** The face of a finance card, on its own. */
export function FinanceCardFace({ financeCardId }: { financeCardId: FinanceCardId }) {
  const finance = financeCardMap.get(financeCardId)

  if (!finance) {
    throw new Error(`Finance card with ID ${financeCardId} not found`)
  }

  const { text, language, t } = useI18n()

  return (
    <Card color={FINANCE_COLOR}>
      <img src="coins.svg" alt={t('finance.imgAlt')} className="absolute h-48 w-48 opacity-10" />
      <h3 className="mb-2 font-katari text-2xl font-semibold">{text(finance.title)}</h3>
      {'text' in finance ? (
        <p
          className="text-center text-lg"
          dangerouslySetInnerHTML={{
            __html: renderText(renderCardText(finance, language), language),
          }}
        />
      ) : (
        finance.actions.map((action) => (
          <div
            key={finance.id + '-action-' + action.text.en}
            className="flex justify-between space-y-4"
          >
            <span
              dangerouslySetInnerHTML={{
                __html: renderText(renderCardText(action, language), language),
              }}
            />
          </div>
        ))
      )}
    </Card>
  )
}

export function FinanceCard({ financeCardId }: { financeCardId: FinanceCardId }) {
  return (
    <DoubleSidedCard
      initiallyFlipped={true}
      front={<FinanceCardFace financeCardId={financeCardId} />}
      back={<FinanceCardBack />}
    />
  )
}
