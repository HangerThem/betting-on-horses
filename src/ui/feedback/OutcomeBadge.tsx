import type { PlayerColorId } from '@/data/playerColors'
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { Token } from '@/ui/board/Token'

/** A player's token with how their answer went: a tick for yes, a cross for no. */
export function OutcomeBadge({
  name,
  color,
  accepted,
  size = TOKEN_SIZE.hero,
}: {
  name: string
  color: PlayerColorId
  accepted: boolean
  size?: number
}) {
  return (
    <div className="relative">
      <Token name={name} color={color} size={size} active={accepted} />
      <span
        aria-hidden
        className={`absolute -right-1 -bottom-1 flex items-center justify-center rounded-full border-2 border-panel text-sm font-bold ${accepted ? 'bg-gain text-page' : 'bg-field text-ink'}`}
        style={{ width: size * 0.38, height: size * 0.38 }}
      >
        {accepted ? '✓' : '✕'}
      </span>
    </div>
  )
}
