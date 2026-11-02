import { defaultDiceSkinId, diceMap, type DiceSkinId } from '@/data/skins/dice'
import { useSkin } from '@/store/skin'

// Which of a 3 × 3 grid's cells hold a pip, for each face.
const PIPS: Record<number, readonly number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

/** One flat die in a dice skin, for where the 3D dice aren't thrown: swatches and previews. */
export function DieFace({
  value,
  size,
  seatColor,
  skinId,
  rotate = 0,
}: {
  value: number
  size: number
  /** The body of the "Your colours" skin. */
  seatColor: string
  /** A skin to show instead of the chosen one. */
  skinId?: DiceSkinId
  rotate?: number
}) {
  const chosen = useSkin((s) => s.dice)
  const skin = diceMap.get(skinId ?? chosen) ?? diceMap.get(defaultDiceSkinId)!

  return (
    <span
      aria-hidden
      className="grid shrink-0 grid-cols-3 grid-rows-3 place-items-center rounded-[22%] bg-cover shadow-md shadow-black/40"
      style={{
        width: size,
        height: size,
        padding: size * 0.14,
        rotate: `${rotate}deg`,
        backgroundColor: skin.color === 'seat' ? seatColor : skin.color,
        backgroundImage: skin.texture ? `url(${skin.texture})` : undefined,
      }}
    >
      {Array.from({ length: 9 }, (_, cell) => (
        <span
          key={cell}
          className="rounded-full"
          style={{
            width: size * 0.17,
            height: size * 0.17,
            backgroundColor: PIPS[value]?.includes(cell) ? skin.pipColor : undefined,
          }}
        />
      ))}
    </span>
  )
}
