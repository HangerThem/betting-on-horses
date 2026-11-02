import type { Text } from '@/i18n/text'

export const UTILITY_COLOR = '#8f9aa8'

export type Utility = {
  id: string
  type: 'utility'
  name: Text
  buyPrice: number
  /** Rent = dice roll × multiplier */
  rent: {
    base: number // owner has only this card
    paired: number // owner also has the card in `pairedWith`
  }
  pairedWith: Utility['id'] // id of the partner utility
  icon: string // name of the icon file (without extension)
  altText: Text // alt text for the icon image
}

export const utilities = [
  {
    id: 'transport',
    type: 'utility',
    name: { en: 'Transport', cs: 'Přeprava' },
    buyPrice: 3000,
    rent: { base: 80, paired: 200 },
    pairedWith: 'stable',
    icon: 'wagon_wheel',
    altText: { en: 'Wagon wheel', cs: 'Kolo vozu' },
  },
  {
    id: 'stable',
    type: 'utility',
    name: { en: 'Stable', cs: 'Stáje' },
    buyPrice: 3000,
    rent: { base: 80, paired: 200 },
    pairedWith: 'transport',
    icon: 'horseshoe',
    altText: { en: 'Horseshoe', cs: 'Podkova' },
  },
] as const satisfies readonly Utility[]

export const utilityLabels = {
  rent: { en: 'Rent = dice roll ×', cs: 'Nájemné = hod kostkou ×' },
  buyPrice: { en: 'Purchase price', cs: 'Kupní cena' },
  alone: { en: 'This card only', cs: 'Samotná karta' },
  paired: {
    en: (name: string) => `Owner also has the ${name} card`,
    cs: (name: string) => `Majitel vlastní i kartu ${name}`,
  },
} as const

export const utilityMap = new Map(utilities.map((utility) => [utility.id, utility])) as ReadonlyMap<
  UtilityId,
  Utility
>

export type UtilityId = (typeof utilities)[number]['id']
