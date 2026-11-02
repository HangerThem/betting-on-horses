import type { Text } from '@/i18n/text'

export interface Veterinary {
  id: string
  type: 'veterinary'
  name: Text
  // Fee paid when landing on the space.
  price: number
}

export const veterinaries = [
  {
    id: 'veterinary-1',
    type: 'veterinary',
    name: { en: '1. Veterinary', cs: '1. Veterinární vyšetření' },
    price: 500,
  },
  {
    id: 'veterinary-2',
    type: 'veterinary',
    name: { en: '2. Veterinary', cs: '2. Veterinární vyšetření' },
    price: 1000,
  },
] as const satisfies readonly Veterinary[]

export const veterinaryMap = new Map(
  veterinaries.map((veterinary) => [veterinary.id, veterinary]),
) as ReadonlyMap<VeterinaryId, Veterinary>

export type VeterinaryId = (typeof veterinaries)[number]['id']
