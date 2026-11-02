import type { Text } from '@/i18n/text'

export interface TokenSkin {
  id: string
  name: Text
  note: Text
  // What fills the token: seat colour, the seat's silks pattern, or a horse head.
  fill: 'color' | 'silks' | 'horse'
  // Show the player's initial on the token.
  showInitial: boolean
}

export const tokens = [
  {
    id: 'disc',
    name: { en: 'Discs', cs: 'Kotouče' },
    note: { en: 'Default. Seat colour with an initial.', cs: 'Výchozí. Barva hráče s iniciálou.' },
    fill: 'color',
    showInitial: true,
  },
  {
    id: 'silks',
    name: { en: 'Racing silks', cs: 'Dostihové barvy' },
    note: {
      en: 'Stripes, hoops, quarters, diamonds, zig-zags. Readable without colours.',
      cs: 'Pruhy, obruče, čtvrtky, kosočtverce, cikcaky. Čitelné i bez barev.',
    },
    fill: 'silks',
    showInitial: false,
  },
  {
    id: 'horse',
    name: { en: 'Horse heads', cs: 'Koňské hlavy' },
    note: {
      en: 'Horse head in a seat-coloured ring.',
      cs: 'Koňská hlava v kroužku barvy hráče.',
    },
    fill: 'horse',
    showInitial: false,
  },
] as const satisfies readonly TokenSkin[]

export const tokenMap = new Map(tokens.map((skin) => [skin.id, skin])) as ReadonlyMap<
  TokenSkinId,
  TokenSkin
>

export type TokenSkinId = (typeof tokens)[number]['id']

export const defaultTokenSkinId: TokenSkinId = 'disc'

export interface SilkPattern {
  id: string
  name: Text
  // Second colour drawn over the player's colour.
  contrast: string
}

// Each player colour names one of these (see playerColors). Turned into CSS in sliks.css.
export const silkPatterns = [
  { id: 'star', name: { en: 'Star', cs: 'Hvězda' }, contrast: '#0a0a0a' },
  { id: 'stripes', name: { en: 'Stripes', cs: 'Pruhy' }, contrast: '#ffffff' },
  { id: 'hoops', name: { en: 'Hoops', cs: 'Obruče' }, contrast: '#ffffff' },
  { id: 'quarters', name: { en: 'Quarters', cs: 'Čtvrtky' }, contrast: '#0a0a0a' },
  { id: 'diagonals', name: { en: 'Diagonals', cs: 'Šikminy' }, contrast: '#0a0a0a' },
  { id: 'spots', name: { en: 'Spots', cs: 'Puntíky' }, contrast: '#ffffff' },
  { id: 'diamonds', name: { en: 'Diamonds', cs: 'Kosočtverce' }, contrast: '#0a0a0a' },
  { id: 'zigzag', name: { en: 'Zig-zag', cs: 'Cikcak' }, contrast: '#0a0a0a' },
] as const satisfies readonly SilkPattern[]

export type SilkPatternId = (typeof silkPatterns)[number]['id']
