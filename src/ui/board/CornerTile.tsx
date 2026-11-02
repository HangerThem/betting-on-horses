import { defaultTileSkinId, tileMap } from '@/data/skins/tile'
import { getSpace, type SpaceId } from '@/data/spaces'
import { MAX_DISQUALIFICATION_TURNS } from '@/game/engine'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { useSkin } from '@/store/skin'

// Corners are drawn as the Start corner, whose inner corner is top left, then turned so that
// corner faces the board's centre. That also sets their labels at 45°, reading along the edge.
const TURN = { bottom: '', left: 'rotate-90', top: 'rotate-180', right: '-rotate-90' } as const

const CORNERS: Partial<Record<SpaceId, { accent: string; icon: string }>> = {
  start: { accent: 'var(--color-corner-start)', icon: 'start' },
  disqualification: { accent: 'var(--color-corner-disqualification)', icon: 'disqualification' },
  'free-parking': { accent: 'var(--color-corner-parking)', icon: 'free_parking' },
  doping: { accent: 'var(--color-corner-doping)', icon: 'doping' },
}

const INK = 'var(--color-card-ink)'
const FACE = 'var(--color-card)'

export function CornerTile({ spaceId, side }: { spaceId: SpaceId; side: keyof typeof TURN }) {
  const { t, text } = useI18n()
  const skinId = useSkin((s) => s.tile)
  const skin = tileMap.get(skinId) ?? tileMap.get(defaultTileSkinId)!
  const space = getSpace(spaceId)
  const passStartBonus = useGame((s) => s.state?.config.passStartBonus)
  const { accent, icon } = CORNERS[spaceId]!

  const isStart = space.type === 'start'
  const classic = skin.face === 'stable'
  const minimal = skin.band === 'rule'
  // Gold is too light for white on it, so Start keeps dark ink.
  const darkOnAccent = isStart
  const inkOnFace = classic && !darkOnAccent ? FACE : INK

  let disc = { background: accent, border: 'transparent', icon: darkOnAccent ? INK : FACE }
  if (classic) {
    const iconColor = isStart ? `color-mix(in oklab, ${accent} 60%, black)` : accent
    disc = { background: FACE, border: 'transparent', icon: iconColor }
  } else if (minimal) {
    disc = { background: 'transparent', border: accent, icon: accent }
  }

  let note: string | null = null
  if (space.type === 'start') {
    note = t('tile.startNote', { amount: passStartBonus ?? space.money })
  } else if (space.type === 'disqualification') {
    note = t('tile.disqualificationNote', { turns: MAX_DISQUALIFICATION_TURNS })
  }

  return (
    <div
      className={`absolute inset-0 ${TURN[side]}`}
      style={{ backgroundColor: classic ? accent : FACE, color: inkOnFace }}
    >
      {!classic && !minimal && (
        <span
          aria-hidden
          className="absolute inset-0"
          style={{ backgroundColor: accent, clipPath: 'polygon(0 0, 30% 0, 0 30%)' }}
        />
      )}
      <span
        aria-hidden
        className="absolute top-[13%] left-[13%] flex size-[44%] items-center justify-center rounded-full border-[1.5cqw]"
        style={{ backgroundColor: disc.background, borderColor: disc.border }}
      >
        {/* Turned to read the same way as the label. */}
        <span
          className="size-[92%] -rotate-45 mask-contain mask-center mask-no-repeat"
          style={{ maskImage: `url(${icon}.svg)`, backgroundColor: disc.icon }}
        />
      </span>
      <span className="absolute top-[66%] left-[66%] flex -translate-1/2 -rotate-45 flex-col items-center leading-none">
        <span className="font-katari text-[11cqw] font-semibold whitespace-nowrap">
          {text(space.name)}
        </span>
        {note && (
          <span className="mt-[2cqw] text-[7.5cqw] whitespace-nowrap opacity-70">{note}</span>
        )}
      </span>
    </div>
  )
}
