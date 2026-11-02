import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { board } from '@/data/board'
import type { GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useMenu } from '@/store/menu'
import { Board } from '@/ui/Board'
import { GRID_SIZE, position } from '@/ui/board/boardGrid'

// The board is drawn at its full size and zoomed, so it looks like the desktop board everywhere.
const BOARD_SIZE = 800
const CLOSE_ZOOM = 0.62
const CLOSE_HEIGHT = 186
const CORNER_UNITS = 1.6
const TOTAL_UNITS = GRID_SIZE - 2 + CORNER_UNITS * 2

/** A row or column's centre on the board, in board pixels. */
function cellCentre(cell: number): number {
  const units =
    cell === 1
      ? CORNER_UNITS / 2
      : cell === GRID_SIZE
        ? TOTAL_UNITS - CORNER_UNITS / 2
        : CORNER_UNITS + cell - 1.5
  return (units / TOTAL_UNITS) * BOARD_SIZE
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** The board fits the screen, and closes in on the space a moment is about. */
export function PhoneBoard({ state }: { state: GameState }) {
  const { t } = useI18n()
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const spaceId = useMenu((s) => s.stage.spaceId)
  const [wholeFor, setWholeFor] = useState<string | null>(null)

  useEffect(() => {
    const el = frame.current
    if (!el) return
    const observer = new ResizeObserver(() => setWidth(el.clientWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const close = spaceId !== null && wholeFor !== spaceId
  const fit = width / BOARD_SIZE
  // A tablet's board is already large, so it only shows less of it.
  const closeZoom = Math.max(CLOSE_ZOOM, fit)
  const zoom = close ? closeZoom : fit
  const height = close ? (CLOSE_HEIGHT * closeZoom) / CLOSE_ZOOM : width
  let left = 0
  let top = 0
  if (close) {
    const { row, column } = position(board.indexOf(spaceId))
    const scaled = BOARD_SIZE * closeZoom
    left = clamp(width / 2 - cellCentre(column) * closeZoom, width - scaled, 0)
    top = clamp(height / 2 - cellCentre(row) * closeZoom, height - scaled, 0)
  }

  // The dice canvas can't live inside the zoom, which it would be sized by twice. This keeps a
  // layer for it exactly over the board's centre.
  const diceHost = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const host = diceHost.current
    const box = frame.current?.getBoundingClientRect()
    const area = frame.current?.querySelector('[data-dice-area]')?.getBoundingClientRect()
    if (!host || !box || !area) return
    host.style.left = `${area.left - box.left}px`
    host.style.top = `${area.top - box.top}px`
    host.style.width = `${area.width}px`
    host.style.height = `${area.height}px`
  }, [width, left, top, zoom])

  return (
    <div
      ref={frame}
      className="relative mx-auto w-full shrink-0 overflow-hidden rounded-2xl"
      // Short of the full width on a tall screen's board, so the turn card still fits below it.
      style={{
        height: height || undefined,
        aspectRatio: height ? undefined : '1',
        maxWidth: close ? undefined : 'calc(100dvh - 24rem)',
      }}
    >
      {width > 0 && (
        <div className="absolute" style={{ left, top }}>
          <div style={{ zoom, width: BOARD_SIZE, height: BOARD_SIZE }}>
            <Board state={state} />
          </div>
        </div>
      )}
      <div ref={diceHost} data-dice-host className="pointer-events-none absolute z-20" />
      {spaceId && (
        <button
          type="button"
          onClick={() => setWholeFor(close ? spaceId : null)}
          className="absolute top-2 right-2 z-30 cursor-pointer rounded-full bg-page/80 px-3 py-1.5 text-xs font-medium text-ink backdrop-blur"
        >
          ⛶ {t('phone.wholeBoard')}
        </button>
      )}
    </div>
  )
}
