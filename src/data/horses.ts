import type { Text } from '@/i18n/text'
import type { StableId } from './stables'

export interface Horse {
  id: string
  type: 'horse'
  // Proper names; a plain string is shown as-is in every language.
  name: Text
  stableId: StableId
  buyPrice: number
  horseRentPrice: number
  racePreparationPrice: number
  // Profit with 1–4 race preparations, then with the seasonal race: index raceLevel - 1.
  raceProfits: readonly [number, number, number, number, number]
}

// Pricing rule, verified against every stable: horses with identical rent/preparation/profit
// stats always share the same buyPrice, and a 3-horse stable's premium (higher-rent) horse is
// priced exactly 400 above its stablemates. fantome and japan broke this rule — see below.
export const horses = [
  {
    id: 'fantome',
    type: 'horse',
    name: 'Fantôme',
    stableId: 'orange',
    buyPrice: 1200, // was 4000 — identical stats to gavora must share its price
    horseRentPrice: 40,
    racePreparationPrice: 1000,
    raceProfits: [200, 600, 1800, 3200, 5000],
  },
  {
    id: 'gavora',
    type: 'horse',
    name: 'Gavora',
    stableId: 'orange',
    buyPrice: 1200,
    horseRentPrice: 40,
    racePreparationPrice: 1000,
    raceProfits: [200, 600, 1800, 3200, 5000],
  },
  {
    id: 'lady-anne',
    type: 'horse',
    name: 'Lady Anne',
    stableId: 'brown',
    buyPrice: 2000,
    horseRentPrice: 120,
    racePreparationPrice: 1000,
    raceProfits: [600, 1800, 5400, 8000, 11000],
  },
  {
    id: 'pasek',
    type: 'horse',
    name: 'Pasek',
    stableId: 'brown',
    buyPrice: 2000,
    horseRentPrice: 120,
    racePreparationPrice: 1000,
    raceProfits: [600, 1800, 5400, 8000, 11000],
  },
  {
    id: 'koran',
    type: 'horse',
    name: 'Koran',
    stableId: 'brown',
    buyPrice: 2400,
    horseRentPrice: 160,
    racePreparationPrice: 1000,
    raceProfits: [800, 2000, 6000, 9000, 12000],
  },
  {
    id: 'neklan',
    type: 'horse',
    name: 'Neklan',
    stableId: 'light-blue',
    buyPrice: 2800,
    horseRentPrice: 200,
    racePreparationPrice: 2000,
    raceProfits: [1000, 3000, 9000, 12500, 15000],
  },
  {
    id: 'portlanc',
    type: 'horse',
    name: 'Portlanc',
    stableId: 'light-blue',
    buyPrice: 2800,
    horseRentPrice: 200,
    racePreparationPrice: 2000,
    raceProfits: [1000, 3000, 9000, 12500, 15000],
  },
  {
    id: 'japan',
    type: 'horse',
    name: 'Japan',
    stableId: 'light-blue',
    buyPrice: 3200, // was 2800 — the +400 premium every other 3-horse stable applies
    horseRentPrice: 240,
    racePreparationPrice: 2000,
    raceProfits: [1200, 3600, 10000, 14000, 18000],
  },
  {
    id: 'kostrava',
    type: 'horse',
    name: 'Kostrava',
    stableId: 'green',
    buyPrice: 3600,
    horseRentPrice: 280,
    racePreparationPrice: 2000,
    raceProfits: [1400, 4000, 11000, 15000, 19000],
  },
  {
    id: 'lukava',
    type: 'horse',
    name: 'Lukava',
    stableId: 'green',
    buyPrice: 3600,
    horseRentPrice: 280,
    racePreparationPrice: 2000,
    raceProfits: [1400, 4000, 11000, 15000, 19000],
  },
  {
    id: 'melak',
    type: 'horse',
    name: 'Melák',
    stableId: 'green',
    buyPrice: 4000,
    horseRentPrice: 320,
    racePreparationPrice: 2000,
    raceProfits: [1600, 4400, 12000, 16000, 20000],
  },
  {
    id: 'grifel',
    type: 'horse',
    name: 'Grifel',
    stableId: 'magenta',
    buyPrice: 4400,
    horseRentPrice: 360,
    racePreparationPrice: 3000,
    raceProfits: [1800, 5000, 14000, 17000, 21000],
  },
  {
    id: 'mohyla',
    type: 'horse',
    name: 'Mohyla',
    stableId: 'magenta',
    buyPrice: 4400,
    horseRentPrice: 360,
    racePreparationPrice: 3000,
    raceProfits: [1800, 5000, 14000, 17000, 21000],
  },
  {
    id: 'metal',
    type: 'horse',
    name: 'Metál',
    stableId: 'magenta',
    buyPrice: 4800,
    horseRentPrice: 400,
    racePreparationPrice: 3000,
    raceProfits: [2000, 6000, 15000, 18000, 22000],
  },
  {
    id: 'tara',
    type: 'horse',
    name: 'Tara',
    stableId: 'yellow',
    buyPrice: 5200,
    horseRentPrice: 440,
    racePreparationPrice: 3000,
    raceProfits: [2200, 6600, 16000, 19500, 23000],
  },
  {
    id: 'furioso',
    type: 'horse',
    name: 'Furioso',
    stableId: 'yellow',
    buyPrice: 5200,
    horseRentPrice: 440,
    racePreparationPrice: 3000,
    raceProfits: [2200, 6600, 16000, 19500, 23000],
  },
  {
    id: 'genius',
    type: 'horse',
    name: 'Genius',
    stableId: 'yellow',
    buyPrice: 5600,
    horseRentPrice: 480,
    racePreparationPrice: 3000,
    raceProfits: [2400, 7200, 17000, 20500, 24000],
  },
  {
    id: 'shagga',
    type: 'horse',
    name: 'Shagga',
    stableId: 'dark-green',
    buyPrice: 6000,
    horseRentPrice: 500,
    racePreparationPrice: 4000,
    raceProfits: [2600, 7800, 18000, 22000, 25500],
  },
  {
    id: 'dahoman',
    type: 'horse',
    name: 'Dahoman',
    stableId: 'dark-green',
    buyPrice: 6000,
    horseRentPrice: 500,
    racePreparationPrice: 4000,
    raceProfits: [2600, 7800, 18000, 22000, 25500],
  },
  {
    id: 'gira',
    type: 'horse',
    name: 'Gira',
    stableId: 'dark-green',
    buyPrice: 6400,
    horseRentPrice: 560,
    racePreparationPrice: 4000,
    raceProfits: [3000, 9000, 20000, 24000, 28000],
  },
  {
    id: 'narcius',
    type: 'horse',
    name: 'Narcius',
    stableId: 'dark-blue',
    buyPrice: 7000,
    horseRentPrice: 700,
    racePreparationPrice: 4000,
    raceProfits: [3500, 10000, 22000, 26000, 30000],
  },
  {
    id: 'napoli',
    type: 'horse',
    name: 'Napoli',
    stableId: 'dark-blue',
    buyPrice: 8000,
    horseRentPrice: 1000,
    racePreparationPrice: 4000,
    raceProfits: [4000, 12000, 28000, 34000, 40000],
  },
] as const satisfies readonly Horse[]

export const horseMap = new Map(horses.map((horse) => [horse.id, horse])) as ReadonlyMap<
  HorseId,
  Horse
>

export type HorseId = (typeof horses)[number]['id']
