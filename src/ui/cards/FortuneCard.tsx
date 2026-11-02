import { useI18n } from '@/i18n/useI18n'
import { Card, DoubleSidedCard } from './Card'
import { FORTUNE_COLOR, fortuneCardMap, type FortuneCardId } from '@/data/fortune'
import { renderCardText, renderText } from '@/game/cardText'
import { useGame } from '@/store/game'

export function FortuneCardBack() {
  const { t } = useI18n()

  return (
    <Card color={FORTUNE_COLOR}>
      <img src="four_leaf_clover.svg" alt={t('fortune.imgAlt')} className="h-48 w-48" />
    </Card>
  )
}

/** The face of a fortune card, on its own. */
export function FortuneCardFace({ fortuneCardId }: { fortuneCardId: FortuneCardId }) {
  const fortune = fortuneCardMap.get(fortuneCardId)

  if (!fortune) {
    throw new Error(`Fortune card with ID ${fortuneCardId} not found`)
  }

  const { text, language, t } = useI18n()
  const passStartBonus = useGame((s) => s.state?.config.passStartBonus)

  return (
    <Card color={FORTUNE_COLOR}>
      <img
        src="four_leaf_clover.svg"
        alt={t('fortune.imgAlt')}
        className="absolute h-48 w-48 opacity-10"
      />
      <h3 className="mb-2 font-katari text-2xl font-semibold">{text(fortune.title)}</h3>
      <p
        className="text-center text-lg"
        dangerouslySetInnerHTML={{
          __html: renderText(renderCardText(fortune, language, passStartBonus), language),
        }}
      />
    </Card>
  )
}

export function FortuneCard({ fortuneCardId }: { fortuneCardId: FortuneCardId }) {
  return (
    <DoubleSidedCard
      initiallyFlipped={true}
      front={<FortuneCardFace fortuneCardId={fortuneCardId} />}
      back={<FortuneCardBack />}
    />
  )
}
