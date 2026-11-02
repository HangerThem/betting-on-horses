import { useSkin } from '@/store/skin'
import { inkOn } from '@/ui/color'
import { playerColorMap, type PlayerColor, type PlayerColorId } from '@/data/playerColors'
import {
  defaultTokenSkinId,
  silkPatterns,
  tokenMap,
  type TokenSkin,
  type TokenSkinId,
} from '@/data/skins/token'

interface TokenProps {
  // The player's chosen colour, which also picks the silks pattern.
  color: PlayerColorId
  name: string
  // Diameter in pixels; everything inside scales with it.
  size?: number
  className?: string
  // UI kit states. Waiting is the default; active rings the token in its own colour,
  // disqualified rings it in the loss colour, bankrupt greys it out.
  active?: boolean
  bankrupt?: boolean
  disqualified?: boolean
  // A skin to show instead of the chosen one, as in the style picker.
  skinId?: TokenSkinId
}

// The ring is an outline with an offset, so the gap shows whatever the token sits on.
function stateClass({ active, bankrupt, disqualified }: Partial<TokenProps>) {
  if (bankrupt) return 'opacity-45 grayscale'
  if (disqualified) return 'outline-2 outline-offset-2 outline-loss'
  if (active) return 'outline-2 outline-offset-2 outline-(--token-color)'
  return ''
}

function TokenFace({
  skin,
  color: { hex: color, pattern: patternId },
  name,
  size,
}: {
  skin: TokenSkin
  color: PlayerColor
  name: string
  size: number
}) {
  switch (skin.fill) {
    case 'silks': {
      const pattern = silkPatterns.find((p) => p.id === patternId)!
      return (
        <div
          className="h-full w-full overflow-hidden rounded-full"
          style={{ backgroundColor: pattern.contrast }}
        >
          <span
            className={`block silk-${pattern.id} size-full rounded-full object-center`}
            style={{ backgroundColor: color, color: pattern.contrast }}
          />
        </div>
      )
    }
    case 'horse':
      return (
        <span
          className="flex size-full items-center justify-center rounded-full bg-ink"
          style={{ boxShadow: `inset 0 0 0 ${size * 0.12}px ${color}` }}
        >
          <img src="horse_head.svg" alt="" className="h-[58%] w-[58%]" />
        </span>
      )
    default:
      return (
        <span
          className="flex size-full items-center justify-center rounded-full font-bold"
          style={{
            backgroundColor: color,
            color: inkOn(color),
            fontSize: size * 0.42,
          }}
        >
          {skin.showInitial && name.charAt(0).toUpperCase()}
        </span>
      )
  }
}

export function Token({
  color,
  name,
  size = 48,
  className = '',
  active = false,
  bankrupt = false,
  disqualified = false,
  skinId,
}: TokenProps) {
  const chosenSkinId = useSkin((s) => s.token)
  const skin = tokenMap.get(skinId ?? chosenSkinId) ?? tokenMap.get(defaultTokenSkinId)!
  const playerColor = playerColorMap.get(color)!

  return (
    <span
      aria-label={name}
      title={name}
      className={`inline-flex shrink-0 rounded-full bg-card shadow-sm transition-[opacity,outline-color,filter] duration-500 select-none ${stateClass({ active, bankrupt, disqualified })} ${className}`}
      style={
        {
          width: size,
          height: size,
          padding: Math.max(1, size * 0.08),
          '--token-color': playerColor.hex,
        } as React.CSSProperties
      }
    >
      <TokenFace skin={skin} color={playerColor} name={name} size={size} />
    </span>
  )
}
