export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

const GAP = 10
const SMALLEST = 0.45

/** How to place the centre's text so it clears the decks: in the area's own pixels, with the
 * text's unscaled size. It sits in the band between them, shrunk only as far as that takes. */
export function centreFit(
  area: { width: number; height: number },
  content: { width: number; height: number },
  decks: readonly Box[],
): { scale: number; y: number } {
  const middleY = area.height / 2
  const above = decks.filter((deck) => (deck.top + deck.bottom) / 2 < middleY)
  const below = decks.filter((deck) => (deck.top + deck.bottom) / 2 >= middleY)
  const top = Math.max(0, ...above.map((deck) => deck.bottom)) + GAP
  const bottom = Math.min(area.height, ...below.map((deck) => deck.top)) - GAP

  const fit = Math.min(1, (bottom - top) / content.height, (area.width - GAP * 2) / content.width)
  return {
    scale: Math.max(SMALLEST, fit),
    y: (top + bottom) / 2 - middleY,
  }
}
