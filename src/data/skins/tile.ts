import type { Text } from '@/i18n/text'

export interface TileSkin {
  id: string
  name: Text
  note: Text
  // What fills the tile face: plain white, or the stable / space colour.
  face: 'white' | 'stable'
  // How the stable colour shows at the top of the tile.
  band: 'full' | 'rule' | 'none'
  // Recolour space icons to dark ink so they stay visible on a coloured face.
  inkIcons: boolean
}

export const tiles = [
  {
    id: 'band',
    name: { en: 'Colour band', cs: 'Barevný pruh' },
    note: { en: 'Default, white face', cs: 'Výchozí, bílé pole' },
    face: 'white',
    band: 'full',
    inkIcons: false,
  },
  {
    id: 'classic',
    name: { en: 'Classic print', cs: 'Klasický tisk' },
    note: { en: 'Whole tile in colour', cs: 'Celé pole v barvě' },
    face: 'stable',
    band: 'none',
    inkIcons: true,
  },
  {
    id: 'minimal',
    name: { en: 'Minimal', cs: 'Minimální' },
    note: { en: 'Thin colour rule', cs: 'Tenká barevná linka' },
    face: 'white',
    band: 'rule',
    inkIcons: false,
  },
] as const satisfies readonly TileSkin[]

export const tileMap = new Map(tiles.map((skin) => [skin.id, skin])) as ReadonlyMap<
  TileSkinId,
  TileSkin
>

export type TileSkinId = (typeof tiles)[number]['id']

export const defaultTileSkinId: TileSkinId = 'band'
