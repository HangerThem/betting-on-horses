import type { Text } from '@/i18n/text'

export interface DiceSkin {
  id: string
  name: Text
  note: Text
  // Body of the die. 'seat' uses the colour of the player who is rolling.
  color: string | 'seat'
  pipColor: string
  outlineColor: string
  // Metalness of the die's surface. 0 = matte, 1 = mirror.
  metalness?: number
  // Roughness of the die's surface. 0 = smooth, 1 = rough.
  roughness?: number
  // Optional texture for the body (e.g. wood grain), relative to public/.
  texture?: string
}

export const dice = [
  {
    id: 'ivory',
    name: { en: 'Ivory', cs: 'Slonovina' },
    note: { en: 'Default. Black pips.', cs: 'Výchozí. Černá oka.' },
    color: '#f7f3ea',
    pipColor: '#1a1a1a',
    outlineColor: '#d2c8b8',
    roughness: 0.35,
    metalness: 0,
  },
  {
    id: 'bone',
    name: { en: 'Bone and red', cs: 'Kost a červená' },
    note: { en: 'Red pips, classic casino.', cs: 'Červená oka jako v kasinu.' },
    color: '#ece2cc',
    pipColor: '#b91c1c',
    outlineColor: '#c2ae8c',
    roughness: 0.45,
    metalness: 0,
  },
  {
    id: 'obsidian',
    name: { en: 'Obsidian', cs: 'Obsidián' },
    note: { en: 'Black glass, gold pips.', cs: 'Černé sklo, zlatá oka.' },
    color: '#1a1a1a',
    pipColor: '#f5d76e',
    outlineColor: '#5c3d2a',
    roughness: 0.1,
    metalness: 0.5,
  },
  {
    id: 'felt',
    name: { en: 'Felt green', cs: 'Zelené sukno' },
    note: { en: 'Matches the board.', cs: 'Ladí s hracím plánem.' },
    color: '#0f5e45',
    pipColor: '#ecfdf5',
    outlineColor: '#5c9582',
    roughness: 0.5,
    metalness: 0,
  },
  {
    id: 'silks',
    name: { en: 'Your colours', cs: 'Vaše barvy' },
    note: { en: 'Takes the roller’s seat colour.', cs: 'Barva hráče, který hází.' },
    color: 'seat',
    pipColor: '#ffffff',
    outlineColor: '#2b2b2b',
    roughness: 0.5,
    metalness: 0,
  },
  {
    id: 'wood',
    name: { en: 'Maple', cs: 'Javor' },
    note: { en: 'Wood grain, burnt pips.', cs: 'Dřevěná kresba, vypálená oka.' },
    color: '#c8955c',
    pipColor: '#3b2412',
    outlineColor: '#5c3d2a',
    texture: 'textures/maple.jpg',
    roughness: 0.5,
    metalness: 0,
  },
] as const satisfies readonly DiceSkin[]

export const diceMap = new Map(dice.map((skin) => [skin.id, skin])) as ReadonlyMap<
  DiceSkinId,
  DiceSkin
>

export type DiceSkinId = (typeof dice)[number]['id']

export const defaultDiceSkinId: DiceSkinId = 'ivory'
