import { getSpace, type SpaceId } from '@/data/spaces'
import { MAX_DISQUALIFICATION_TURNS } from '@/game/engine'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'

// Corners are drawn as the Start corner, whose inner corner is top left, then turned so the
// wedge faces the board's centre. That also sets their labels at 45°, reading along the edge.
const TURN = { bottom: '', left: 'rotate-90', top: 'rotate-180', right: '-rotate-90' } as const

const ACCENT: Partial<Record<SpaceId, string>> = {
  start: 'var(--color-corner-start)',
  disqualification: 'var(--color-corner-disqualification)',
  'free-parking': 'var(--color-corner-parking)',
  doping: 'var(--color-corner-doping)',
}

export function CornerTile({ spaceId, side }: { spaceId: SpaceId; side: keyof typeof TURN }) {
  const { t, text } = useI18n()
  const space = getSpace(spaceId)
  const passStartBonus = useGame((s) => s.state?.config.passStartBonus)
  const accent = ACCENT[spaceId]

  let note: string | null = null
  if (space.type === 'start') {
    note = t('tile.startNote', { amount: passStartBonus ?? space.money })
  } else if (space.type === 'disqualification') {
    note = t('tile.disqualificationNote', { turns: MAX_DISQUALIFICATION_TURNS })
  }

  return (
    <div className={`absolute inset-0 bg-card text-card-ink ${TURN[side]}`}>
      <span
        aria-hidden
        className="absolute inset-0"
        style={{
          backgroundColor: accent,
          clipPath: 'polygon(0 0, 30% 0, 0 30%)',
        }}
      />
      <span
        aria-hidden
        className="absolute top-[15%] left-[15%] flex size-[40%] items-center justify-center rounded-full"
        style={{ backgroundColor: accent }}
      >
        <span
          className={`size-1/2 rotate-45 ${space.type === 'start' ? 'bg-card-ink/80' : 'bg-card'}`}
        />
      </span>
      <span className="absolute top-[66%] left-[66%] flex -translate-1/2 -rotate-45 flex-col items-center leading-none">
        <span className="font-katari text-[11cqw] font-semibold whitespace-nowrap">
          {text(space.name)}
        </span>
        {note && (
          <span className="mt-[2cqw] text-[7.5cqw] whitespace-nowrap text-card-muted">{note}</span>
        )}
      </span>
    </div>
  )
}
