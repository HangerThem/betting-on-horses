export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

const GAP = 10
const NOTE_MARGIN = 22
const SMALLEST = 0.45

/** How to place the centre's text so it clears the decks and the landing note: all in the area's
 * own pixels, with the text's unscaled size. It sits in the band between the decks and to the side of a note, shrunk
 * only as far as that takes. */
export function centreFit(
  area: { width: number; height: number },
  content: { width: number; height: number },
  decks: readonly Box[],
  notes: readonly Box[],
): { scale: number; x: number; y: number } {
  const middleY = area.height / 2
  const above = decks.filter((deck) => (deck.top + deck.bottom) / 2 < middleY)
  const below = decks.filter((deck) => (deck.top + deck.bottom) / 2 >= middleY)
  const top = Math.max(0, ...above.map((deck) => deck.bottom)) + GAP
  const bottom = Math.min(area.height, ...below.map((deck) => deck.top)) - GAP

  let left = GAP
  let right = area.width - GAP
  for (const note of notes) {
    if (note.bottom < top || note.top > bottom) continue
    if ((note.left + note.right) / 2 < area.width / 2)
      left = Math.max(left, note.right + NOTE_MARGIN)
    else right = Math.min(right, note.left - NOTE_MARGIN)
  }

  const fit = Math.min(1, (bottom - top) / content.height, (right - left) / content.width)
  return {
    scale: Math.max(SMALLEST, fit),
    x: (left + right) / 2 - area.width / 2,
    y: (top + bottom) / 2 - middleY,
  }
}
