import { coaches } from './coaches'
import { horses } from './horses'
import { specialSpaces } from './specialSpaces'
import { utilities } from './utilities'
import { veterinaries } from './veterinaries'

// Every board space, keyed by a globally unique id.
export type Space =
  | (typeof horses)[number]
  | (typeof coaches)[number]
  | (typeof utilities)[number]
  | (typeof veterinaries)[number]
  | (typeof specialSpaces)[number]

export type SpaceId =
  | (typeof horses)[number]['id']
  | (typeof coaches)[number]['id']
  | (typeof utilities)[number]['id']
  | (typeof veterinaries)[number]['id']
  | (typeof specialSpaces)[number]['id']

export type SpaceType = Space['type']

export const allSpaces: readonly Space[] = [
  ...horses,
  ...coaches,
  ...utilities,
  ...veterinaries,
  ...specialSpaces,
]

const byId = new Map<string, Space>(allSpaces.map((s) => [s.id, s]))

export function getSpace(id: SpaceId): Space {
  return byId.get(id)!
}
