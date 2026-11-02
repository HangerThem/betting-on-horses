import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { centreFit, type Box } from './centreFit'

// The centre's width at which the decks are at full size; they shrink with a smaller board.
const FULL_SIZE_DECKS_AT = 600

/** Keeps the board centre's text clear of the decks and the landing note, whatever its length and
 * the board's size. */
export function FitBetweenDecks({
  deckSize = 1,
  children,
}: {
  /** How far the decks tuck into their corners to make room, as a share of their usual size. */
  deckSize?: number
  children: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  const settled = useRef<{ key: string; boxes: Box[] } | null>(null)

  const measure = () => {
    const el = root.current
    const area = el?.closest<HTMLElement>('[data-board-centre]')
    const board = el?.closest('[data-board]')
    if (!el || !area || !board) return

    const deckFit = String(Math.min(1, area.offsetWidth / FULL_SIZE_DECKS_AT) * deckSize)
    const box = area.getBoundingClientRect()
    // The board itself can be scaled, as in the style preview.
    const k = box.width / area.offsetWidth || 1
    const inArea = (node: Element): Box => {
      const rect = node.getBoundingClientRect()
      return {
        left: (rect.left - box.left) / k,
        top: (rect.top - box.top) / k,
        right: (rect.right - box.left) / k,
        bottom: (rect.bottom - box.top) / k,
      }
    }

    // The decks may be gliding to a new size: fit to where they'll end up, read once with their
    // transition off, then let them go there.
    const key = `${deckFit}:${area.offsetWidth}:${area.offsetHeight}`
    if (settled.current?.key !== key) {
      const decks = [...board.querySelectorAll<HTMLElement>('[data-deck]')]
      const before = area.style.getPropertyValue('--deck-fit')
      for (const deck of decks) deck.style.transition = 'none'
      area.style.setProperty('--deck-fit', deckFit)
      settled.current = { key, boxes: decks.map(inArea) }
      if (before) area.style.setProperty('--deck-fit', before)
      void area.offsetWidth
      for (const deck of decks) deck.style.transition = ''
      area.style.setProperty('--deck-fit', deckFit)
    }

    const { scale, x, y } = centreFit(
      { width: area.offsetWidth, height: area.offsetHeight },
      { width: el.offsetWidth, height: el.offsetHeight },
      settled.current.boxes,
      [...board.querySelectorAll('[data-trail-note]')].map(inArea),
    )
    el.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
  }
  const latest = useRef(measure)

  // Every render, as a landing note can have come or gone.
  useLayoutEffect(() => {
    latest.current = measure
    measure()
  })

  useLayoutEffect(() => {
    const el = root.current
    const area = el?.closest('[data-board-centre]')
    if (!el || !area) return
    const observer = new ResizeObserver(() => latest.current())
    observer.observe(el)
    observer.observe(area)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={root} className="transition-transform duration-300 ease-out">
      {children}
    </div>
  )
}
