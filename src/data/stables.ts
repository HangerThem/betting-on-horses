import type { Text } from '@/i18n/text'

export interface Stable {
  id: string
  name: Text
  color: string
}

export const stables = [
  { id: 'orange', name: { en: 'Orange', cs: 'Oranžová' }, color: '#f2b27a' },
  { id: 'brown', name: { en: 'Brown', cs: 'Hnědá' }, color: '#c39a7d' },
  { id: 'light-blue', name: { en: 'Light Blue', cs: 'Světle modrá' }, color: '#aecbf7' },
  { id: 'green', name: { en: 'Green', cs: 'Zelená' }, color: '#94d8b0' },
  { id: 'magenta', name: { en: 'Magenta', cs: 'Purpurová' }, color: '#e0a6e0' },
  { id: 'yellow', name: { en: 'Yellow', cs: 'Žlutá' }, color: '#f1d98f' },
  { id: 'dark-green', name: { en: 'Dark Green', cs: 'Tmavě zelená' }, color: '#5f9d78' },
  { id: 'dark-blue', name: { en: 'Dark Blue', cs: 'Tmavě modrá' }, color: '#8186c9' },
] as const satisfies readonly Stable[]

export const stableMap = new Map(stables.map((stable) => [stable.id, stable])) as ReadonlyMap<
  StableId,
  Stable
>

export type StableId = (typeof stables)[number]['id']
