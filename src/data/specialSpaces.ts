import type { Text } from '@/i18n/text'

// Corners and the veterinary spaces.
export const CORNER_COLOR = '#f5d76e'

// Board spaces that aren't properties. Finance and fortune appear several times, so each
// occurrence has its own id; they share one card deck per type.
export interface SpecialSpace {
  id: string
  type: 'start' | 'finance' | 'fortune' | 'disqualification' | 'free-parking' | 'doping'
  name: Text
}

export interface StartSpace extends SpecialSpace {
  type: 'start'
  // Collected when passing or landing on Start.
  money: number
}

export const specialSpaces = [
  // Display-only copy of the Start bonus, kept in sync with config.passStartBonus in
  // game/engine.ts (the value actually credited). Was 4000 before balance tuning; see
  // ORIGINAL_RULES_CONFIG in game/engine.ts and src/scripts/tune.ts.
  { id: 'start', type: 'start', name: 'Start', money: 600 },
  { id: 'finance-1', type: 'finance', name: { en: 'Finance', cs: 'Finance' } },
  { id: 'finance-2', type: 'finance', name: { en: 'Finance', cs: 'Finance' } },
  { id: 'finance-3', type: 'finance', name: { en: 'Finance', cs: 'Finance' } },
  { id: 'fortune-1', type: 'fortune', name: { en: 'Fortune', cs: 'Náhoda' } },
  { id: 'fortune-2', type: 'fortune', name: { en: 'Fortune', cs: 'Náhoda' } },
  { id: 'fortune-3', type: 'fortune', name: { en: 'Fortune', cs: 'Náhoda' } },
  {
    id: 'disqualification',
    type: 'disqualification',
    name: { en: 'Disqualification', cs: 'Distanc' },
  },
  { id: 'free-parking', type: 'free-parking', name: { en: 'Free parking', cs: 'Parkoviště' } },
  { id: 'doping', type: 'doping', name: { en: 'Doping', cs: 'Podezření z dopingu' } },
] as const satisfies readonly (SpecialSpace | StartSpace)[]

export type SpecialSpaceId = (typeof specialSpaces)[number]['id']
