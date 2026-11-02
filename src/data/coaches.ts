import type { Text } from '@/i18n/text'

export const COACH_COLOR = '#e58a8a'

export interface Coach {
  id: string
  type: 'coach'
  name: Text
  buyPrice: number
  // Price of the 1st–4th license.
  licensePrices: readonly [number, number, number, number]
}

export const coaches = [
  {
    id: 'coach-1',
    type: 'coach',
    name: { en: '1. Coach', cs: '1. Trenér' },
    buyPrice: 4000,
    licensePrices: [1000, 2000, 3000, 4000],
  },
  {
    id: 'coach-2',
    type: 'coach',
    name: { en: '2. Coach', cs: '2. Trenér' },
    buyPrice: 4000,
    licensePrices: [1000, 2000, 3000, 4000],
  },
  {
    id: 'coach-3',
    type: 'coach',
    name: { en: '3. Coach', cs: '3. Trenér' },
    buyPrice: 4000,
    licensePrices: [1000, 2000, 3000, 4000],
  },
  {
    id: 'coach-4',
    type: 'coach',
    name: { en: '4. Coach', cs: '4. Trenér' },
    buyPrice: 4000,
    licensePrices: [1000, 2000, 3000, 4000],
  },
] as const satisfies readonly Coach[]

export const coachMap = new Map(coaches.map((coach) => [coach.id, coach])) as ReadonlyMap<
  CoachId,
  Coach
>

export type CoachId = (typeof coaches)[number]['id']
