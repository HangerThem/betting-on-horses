import type { ReactNode } from 'react'

const DECK_SCALE = 0.32
const WIDTH = 328 * DECK_SCALE
const HEIGHT = 440 * DECK_SCALE

const LAYERS = [
  { offset: 6, brightness: 0.7 },
  { offset: 3, brightness: 0.85 },
]

export function DeckStack({
  back,
  color,
  label,
  labelColor,
  rotate,
  className = '',
}: {
  back: ReactNode
  color: string
  label: string
  labelColor: string
  rotate: number
  className?: string
}) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute flex flex-col items-center gap-2.5 ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      <div className="relative" style={{ width: WIDTH, height: HEIGHT }}>
        {LAYERS.map(({ offset, brightness }) => (
          <div
            key={offset}
            className="absolute rounded-md"
            style={{
              left: offset,
              top: offset,
              width: WIDTH,
              height: HEIGHT,
              backgroundColor: color,
              filter: `brightness(${brightness})`,
            }}
          />
        ))}
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{ transform: `scale(${DECK_SCALE})` }}
        >
          {back}
        </div>
      </div>
      <span
        className="text-xs font-semibold tracking-[0.18em] uppercase"
        style={{ color: labelColor }}
      >
        {label}
      </span>
    </div>
  )
}
