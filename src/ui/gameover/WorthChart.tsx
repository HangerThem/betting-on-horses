import { motion } from 'motion/react'
import { useId, useState } from 'react'
import type { GameState, PlayerId } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { Token } from '@/ui/board/Token'
import { playerColor } from '@/ui/playerColors'

const WIDTH = 520
const HEIGHT = 150
// Room for the tokens that end each line.
const PAD = { top: 14, right: 16, bottom: 12, left: 4 }
const END_TOKEN = 20
const TOOLTIP_WIDTH = 170

/** Every player's net worth over the game on one axis from zero. Colours are the players' own and
 * some sit close together, so each line also ends in its player's token, and hovering names them. */
export function WorthChart({ state, order }: { state: GameState; order: PlayerId[] }) {
  const { t, money } = useI18n()
  const captionId = useId()
  const history = state.worthHistory ?? []
  const [hovered, setHovered] = useState<number | null>(null)

  if (history.length < 2) return null

  const firstRound = history[0].round
  const lastRound = history.at(-1)!.round
  const highest = Math.max(1, ...history.flatMap(({ worth }) => Object.values(worth)))
  const x = (round: number) =>
    PAD.left +
    ((round - firstRound) / Math.max(1, lastRound - firstRound)) * (WIDTH - PAD.left - PAD.right)
  const y = (worth: number) =>
    HEIGHT - PAD.bottom - (worth / highest) * (HEIGHT - PAD.top - PAD.bottom)

  const series = order.map((id) => {
    const points = history.flatMap(({ round, worth }) =>
      worth[id] === undefined ? [] : [{ round, worth: worth[id] }],
    )
    return { id, color: playerColor(state, id), points, end: points.at(-1) }
  })

  const shown = hovered === null ? null : history[hovered]
  const shownRows = shown
    ? order
        .filter((id) => shown.worth[id] !== undefined)
        .toSorted((a, b) => shown.worth[b] - shown.worth[a])
    : []
  const shownX = shown ? (x(shown.round) / WIDTH) * 100 : 0

  return (
    <figure className="flex flex-col gap-2">
      <figcaption id={captionId} className="text-sm text-felt-text">
        {t('final.chartTitle')}
      </figcaption>
      <div
        role="presentation"
        className="relative"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          const at = ((e.clientX - box.left) / box.width) * WIDTH
          let nearest = 0
          history.forEach(({ round }, i) => {
            if (Math.abs(x(round) - at) < Math.abs(x(history[nearest].round) - at)) nearest = i
          })
          setHovered(nearest)
        }}
        onPointerLeave={() => setHovered(null)}
      >
        {/* The game plays out left to right. */}
        <motion.div
          initial={{ clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0% 0 0)' }}
          transition={{ duration: 1.6, delay: 0.5, ease: 'easeInOut' }}
        >
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            className="block h-36 w-full"
            aria-hidden
          >
            <line
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={y(0)}
              y2={y(0)}
              stroke="currentColor"
              className="text-ink/15"
              vectorEffect="non-scaling-stroke"
            />
            {shown && (
              <line
                x1={x(shown.round)}
                x2={x(shown.round)}
                y1={PAD.top}
                y2={y(0)}
                stroke="currentColor"
                className="text-ink/40"
                vectorEffect="non-scaling-stroke"
              />
            )}
            {series.map(({ id, color, points }) => (
              <polyline
                key={id}
                fill="none"
                stroke={color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                points={points.map((p) => `${x(p.round)},${y(p.worth)}`).join(' ')}
              />
            ))}
          </svg>
        </motion.div>

        {series.map(
          ({ id, end }) =>
            end && (
              <motion.span
                key={id}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 2, duration: 0.3 }}
                className="pointer-events-none absolute"
                aria-hidden
                style={{
                  left: `calc(${(x(end.round) / WIDTH) * 100}% - ${END_TOKEN / 2}px)`,
                  top: `calc(${(y(end.worth) / HEIGHT) * 100}% - ${END_TOKEN / 2}px)`,
                }}
              >
                <Token
                  name={state.players[id].name}
                  color={state.players[id].color}
                  size={END_TOKEN}
                />
              </motion.span>
            ),
        )}

        {shown && (
          <div
            className="pointer-events-none absolute top-0 z-10 flex flex-col gap-1 rounded-lg border border-white/15 bg-page/95 p-2.5 text-xs text-ink shadow-xl"
            style={{
              width: TOOLTIP_WIDTH,
              ...(shownX > 55
                ? { right: `calc(${100 - shownX}% + 10px)` }
                : { left: `calc(${shownX}% + 10px)` }),
            }}
          >
            <span className="font-semibold">{t('final.round', { round: shown.round })}</span>
            {shownRows.map((id) => (
              <span key={id} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: playerColor(state, id) }}
                  />
                  <span className="truncate">{state.players[id].name}</span>
                </span>
                <span className="tabular-nums">{money(shown.worth[id])}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-felt-text">
        {series.map(({ id, color }) => (
          <li key={id} className="flex items-center gap-1.5">
            <span
              className="h-0.5 w-4 rounded-full"
              style={{ backgroundColor: color }}
              aria-hidden
            />
            {state.players[id].name}
          </li>
        ))}
      </ul>

      {/* Hidden by a wrapper: a table ignores sr-only's 1px height and would stretch the page. */}
      <div className="sr-only">
        <table aria-labelledby={captionId}>
          <thead>
            <tr>
              <th scope="col">{t('final.roundHeader')}</th>
              {order.map((id) => (
                <th key={id} scope="col">
                  {state.players[id].name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.map(({ round, worth }) => (
              <tr key={round}>
                <th scope="row">{round}</th>
                {order.map((id) => (
                  <td key={id}>{worth[id] === undefined ? '' : money(worth[id])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
