import { getSpace, type SpaceId } from '@/data/spaces'
import type { GameState, PlayerId } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { Token } from '@/ui/board/Token'
import { Button } from '@/ui/inputs/Button'
import { spaceColor } from '@/ui/spaceColor'

/** A fee to the bank that's due. Nothing moves until the payer confirms, as with rent. */
export function FeeCard({
  state,
  playerId,
  spaceId,
  amount,
}: {
  state: GameState
  playerId: PlayerId
  spaceId: SpaceId
  amount: number
}) {
  const { t, text, money, number } = useI18n()
  const payFee = useGame((s) => s.payFee)
  const space = getSpace(spaceId)
  const payer = state.players[playerId]

  return (
    <div className="w-[min(26rem,100%)] overflow-hidden rounded-2xl bg-card text-card-ink shadow-2xl shadow-black/50">
      <div className="h-3" style={{ backgroundColor: spaceColor(space) }} />
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <span className="type-label text-card-muted">{t('fee.eyebrow')}</span>
            <span className="truncate type-heading">{text(space.name)}</span>
          </div>
          <img src="veterinary.svg" alt="" className="size-10 shrink-0" />
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-card-line/70 px-3 py-2 text-sm tabular-nums">
          <span className="flex items-center gap-2">
            <Token name={payer.name} color={payer.color} size={TOKEN_SIZE.list} />
            <span>
              {number(payer.money)} → <strong>{number(payer.money - amount)}</strong>
            </span>
          </span>
          <span className="text-card-muted">{t('fee.toBank')}</span>
        </div>

        {!payer.isBot && (
          <Button
            size="large"
            cover="full"
            className="bg-card-ink text-card shadow-none hover:bg-field"
            data-focus-default
            onClick={payFee}
          >
            {t('fee.pay', { amount: money(amount) })}
          </Button>
        )}
      </div>
    </div>
  )
}
