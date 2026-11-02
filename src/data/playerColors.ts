import type { Text } from '@/i18n/text'
import type { SilkPatternId } from './skins/token'

export interface PlayerColor {
  id: string
  name: Text
  hex: string
  // Silks pattern drawn with this colour, so the silks skin follows the colour too.
  pattern: SilkPatternId
}

// Colours players pick from at setup, mirrored as --color-player-* in index.css. The first
// six are the UI kit's seat order, which new seats take by default; two spares mean the last
// player to choose still has a choice.
export const playerColors = [
  { id: 'red', name: { en: 'Red', cs: 'Červená' }, hex: '#e63946', pattern: 'stripes' },
  { id: 'blue', name: { en: 'Blue', cs: 'Modrá' }, hex: '#457b9d', pattern: 'hoops' },
  { id: 'teal', name: { en: 'Teal', cs: 'Tyrkysová' }, hex: '#2a9d8f', pattern: 'quarters' },
  { id: 'orange', name: { en: 'Orange', cs: 'Oranžová' }, hex: '#f4a261', pattern: 'diagonals' },
  { id: 'purple', name: { en: 'Purple', cs: 'Fialová' }, hex: '#8338ec', pattern: 'spots' },
  { id: 'yellow', name: { en: 'Yellow', cs: 'Žlutá' }, hex: '#ffbe0b', pattern: 'zigzag' },
  { id: 'pink', name: { en: 'Pink', cs: 'Růžová' }, hex: '#f78687', pattern: 'star' },
  { id: 'green', name: { en: 'Green', cs: 'Zelená' }, hex: '#57cc99', pattern: 'diamonds' },
] as const satisfies readonly PlayerColor[]

export type PlayerColorId = (typeof playerColors)[number]['id']

export const playerColorMap = new Map(
  playerColors.map((color) => [color.id, color]),
) as ReadonlyMap<PlayerColorId, PlayerColor>

/** The first colour nobody in `taken` has, for seats that haven't picked one. */
export function firstFreeColor(taken: readonly PlayerColorId[]): PlayerColorId {
  return (playerColors.find((color) => !taken.includes(color.id)) ?? playerColors[0]).id
}
