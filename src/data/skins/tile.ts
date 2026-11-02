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
    note: {
      en: 'Default. White face, stable colour toward the centre, prep dots on the band.',
      cs: 'Výchozí. Bílé pole, barva stáje směrem ke středu, tečky dostihů na pruhu.',
    },
    face: 'white',
    band: 'full',
    inkIcons: false,
  },
  {
    id: 'classic',
    name: { en: 'Classic print', cs: 'Klasický tisk' },
    note: {
      en: 'Whole tile in the stable colour, as on the original board.',
      cs: 'Celé pole v barvě stáje jako na původním plánu.',
    },
    face: 'stable',
    band: 'none',
    inkIcons: true,
  },
  {
    id: 'minimal',
    name: { en: 'Minimal', cs: 'Minimální' },
    note: {
      en: 'White face with a thin colour rule. Calmest, for long games.',
      cs: 'Bílé pole s tenkou barevnou linkou. Nejklidnější na dlouhé hry.',
    },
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
