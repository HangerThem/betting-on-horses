import { board } from '@/data/board'
import { getSpace, type SpaceId } from '@/data/spaces'
import { rentQuote } from '@/game/engine'
import type { GameState, OwnableId } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { position } from './boardGrid'
import type { Side } from './Tile'

// Toward the board's centre, so it never runs off the edge.
const PLACE: Record<Side, string> = {
  bottom: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  top: 'top-full left-1/2 mt-2 -translate-x-1/2',
  left: 'top-1/2 left-full ml-2 -translate-y-1/2',
  right: 'top-1/2 right-full mr-2 -translate-y-1/2',
}

/** What the controller's inspect cursor is pointing at: the tile, its owner and rent. */
export function InspectLabel({
  state,
  spaceId,
  template,
}: {
  state: GameState
  spaceId: SpaceId
  template: string
}) {
  const { t, text, money } = useI18n()
  const space = getSpace(spaceId)
  const { row, column, side } = position(board.indexOf(spaceId))
  const ownership = state.ownership[spaceId as OwnableId]
  const owner = ownership?.ownerId ? state.players[ownership.ownerId] : null

  let detail: string | null = null
  if (ownership?.mortgaged) detail = t('pad.mortgaged')
  else if (owner) {
    const quote = rentQuote(state, spaceId as OwnableId)
    detail = t('pad.rentTo', {
      amount: quote.type === 'flat' ? money(quote.amount) : `× ${quote.multiplier}`,
      name: owner.name,
    })
  } else if ('buyPrice' in space) detail = t('pad.free', { amount: money(space.buyPrice) })

  return (
    <div
      className="pointer-events-none absolute inset-1.5 z-30 grid gap-0.5"
      style={{ gridTemplateColumns: template, gridTemplateRows: template }}
    >
      <div className="relative" style={{ gridRow: row, gridColumn: column }}>
        <div
          className={`absolute w-max max-w-56 rounded-xl border border-accent bg-panel px-3 py-2 shadow-xl shadow-black/50 ${PLACE[side]}`}
        >
          <div className="font-semibold text-ink">{text(space.name)}</div>
          {detail && <div className="text-xs text-felt-text">{detail}</div>}
        </div>
      </div>
    </div>
  )
}
