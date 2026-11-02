import type { Text } from '@/i18n/text'

export interface Felt {
  id: string
  name: Text
  note: Text
  // Board centre background, any CSS background value.
  background: string
  // Gradient for the "Dostihy a sázky" title in the centre.
  title: string
  // Deck labels and the round label.
  label: string
  // The two decorative rings around the centre.
  ring: string
  ringInner: string
  // Light felts need dark text and give tiles an inset border.
  light: boolean
}

export const felts = [
  {
    id: 'green',
    name: { en: 'Racecourse green', cs: 'Dostihová zelená' },
    note: { en: 'Default. Deep felt, light text.', cs: 'Výchozí. Tmavé sukno, světlý text.' },
    background:
      'radial-gradient(ellipse 120% 100% at 50% 0%, #0f5e45 0%, #06281d 70%, #031510 100%)',
    title: 'linear-gradient(135deg, #ecfdf5, rgba(167,243,208,0.6))',
    label: '#a7d8c4',
    ring: 'rgba(236,253,245,0.10)',
    ringInner: 'rgba(236,253,245,0.08)',
    light: false,
  },
  {
    id: 'midnight',
    name: { en: 'Midnight', cs: 'Půlnoc' },
    note: { en: 'Navy for evening play.', cs: 'Námořnická modrá na večerní hraní.' },
    background:
      'radial-gradient(ellipse 120% 100% at 50% 0%, #1d3b63 0%, #0b1a2f 70%, #050b16 100%)',
    title: 'linear-gradient(135deg, #eff6ff, rgba(191,219,254,0.6))',
    label: '#a9c4e8',
    ring: 'rgba(239,246,255,0.10)',
    ringInner: 'rgba(239,246,255,0.08)',
    light: false,
  },
  {
    id: 'burgundy',
    name: { en: 'Jockey club', cs: 'Jockey klub' },
    note: { en: 'Wine-red, card-room feel.', cs: 'Vínově červená jako v herně.' },
    background:
      'radial-gradient(ellipse 120% 100% at 50% 0%, #6e1f2c 0%, #3b0e17 70%, #1d060b 100%)',
    title: 'linear-gradient(135deg, #fff1f2, rgba(254,205,211,0.6))',
    label: '#f0b5bd',
    ring: 'rgba(255,241,242,0.10)',
    ringInner: 'rgba(255,241,242,0.08)',
    light: false,
  },
  {
    id: 'turf',
    name: { en: 'Mown turf', cs: 'Posekaný trávník' },
    note: { en: 'Stripes and white rails.', cs: 'Pruhy a bílé ohrady.' },
    background:
      'radial-gradient(ellipse 90% 80% at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.38) 100%), repeating-linear-gradient(90deg, #2e7d3f 0 66px, #286f37 66px 132px)',
    title: 'linear-gradient(135deg, #ffffff, rgba(240,253,244,0.8))',
    label: '#e7f8ec',
    ring: 'rgba(255,255,255,0.55)',
    ringInner: 'rgba(255,255,255,0.35)',
    light: false,
  },
  {
    id: 'sand',
    name: { en: 'Dirt track', cs: 'Písková dráha' },
    note: { en: 'Warm and light, dark text.', cs: 'Teplá a světlá, tmavý text.' },
    background:
      'radial-gradient(ellipse 120% 100% at 50% 0%, #e6c99a 0%, #c9a26c 70%, #a47c47 100%)',
    title: 'linear-gradient(135deg, #3b2a14, rgba(59,42,20,0.75))',
    label: '#3f2d15',
    ring: 'rgba(59,42,20,0.28)',
    ringInner: 'rgba(59,42,20,0.2)',
    light: true,
  },
  {
    id: 'paper',
    name: { en: 'Printed board', cs: 'Tištěný plán' },
    note: { en: 'Cream, like a printed board.', cs: 'Krémová jako tištěný herní plán.' },
    background:
      'radial-gradient(ellipse 120% 100% at 50% 0%, #f7f0e1 0%, #ebe0c8 75%, #dccfb2 100%)',
    title: 'linear-gradient(135deg, #2b2116, rgba(43,33,22,0.75))',
    label: '#4d3f2b',
    ring: 'rgba(43,33,22,0.2)',
    ringInner: 'rgba(43,33,22,0.14)',
    light: true,
  },
] as const satisfies readonly Felt[]

export const feltMap = new Map(felts.map((felt) => [felt.id, felt])) as ReadonlyMap<
  FeltSkinId,
  Felt
>

export type FeltSkinId = (typeof felts)[number]['id']

export const defaultFeltSkinId: FeltSkinId = 'green'
