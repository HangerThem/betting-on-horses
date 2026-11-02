import { COACH_COLOR } from '@/data/coaches'
import { FINANCE_COLOR } from '@/data/finance'
import { FORTUNE_COLOR } from '@/data/fortune'
import type { Space, SpaceType } from '@/data/spaces'
import { CORNER_COLOR } from '@/data/specialSpaces'
import { stableMap } from '@/data/stables'
import { UTILITY_COLOR } from '@/data/utilities'

const COLOR_MAP: Record<Exclude<SpaceType, 'horse'>, string> = {
  fortune: FORTUNE_COLOR,
  finance: FINANCE_COLOR,
  utility: UTILITY_COLOR,
  coach: COACH_COLOR,
  veterinary: CORNER_COLOR,
  'free-parking': CORNER_COLOR,
  doping: CORNER_COLOR,
  disqualification: CORNER_COLOR,
  start: CORNER_COLOR,
}

/** The colour a space is keyed to: its stable for horses, otherwise its space type. */
export function spaceColor(space: Space): string {
  return space.type === 'horse' ? stableMap.get(space.stableId)!.color : COLOR_MAP[space.type]
}
