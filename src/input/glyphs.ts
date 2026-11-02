import type { PadButton } from './pad'

export type PadFamily = 'xbox' | 'playstation' | 'switch'
export type PromptStyle = 'auto' | PadFamily

/** A best guess from the controller's name, which no spec defines. Xbox-style when unsure. */
export function familyFromId(id: string): PadFamily {
  const name = id.toLowerCase()
  if (/054c|dualsense|dualshock|playstation|wireless controller/.test(name)) return 'playstation'
  if (/057e|nintendo|switch|joy-?con|pro controller/.test(name)) return 'switch'
  return 'xbox'
}

export function resolveFamily(style: PromptStyle, id: string | null): PadFamily {
  if (style !== 'auto') return style
  return id ? familyFromId(id) : 'xbox'
}

// Named by position, so the same button shows what's printed on it.
const LABELS: Record<PadFamily, Partial<Record<PadButton, string>>> = {
  xbox: {
    a: 'A',
    b: 'B',
    x: 'X',
    y: 'Y',
    lb: 'LB',
    rb: 'RB',
    lt: 'LT',
    rt: 'RT',
    select: 'View',
    start: 'Menu',
    ls: 'LS',
    rs: 'RS',
  },
  playstation: {
    a: '✕',
    b: '○',
    x: '□',
    y: '△',
    lb: 'L1',
    rb: 'R1',
    lt: 'L2',
    rt: 'R2',
    select: 'Create',
    start: 'Options',
    ls: 'L3',
    rs: 'R3',
  },
  switch: {
    a: 'B',
    b: 'A',
    x: 'Y',
    y: 'X',
    lb: 'L',
    rb: 'R',
    lt: 'ZL',
    rt: 'ZR',
    select: '−',
    start: '+',
    ls: 'LS',
    rs: 'RS',
  },
}

export const glyphLabel = (family: PadFamily, button: PadButton): string =>
  LABELS[family][button] ?? '✚'

/** Face buttons wear a colour on an Xbox-style pad, the only one that prints them that way. */
export function glyphColor(family: PadFamily, button: PadButton): string | null {
  if (family !== 'xbox') return null
  return { a: '#3aa64f', b: '#d9413b', x: '#2f7ae0', y: '#e6b422' }[button as string] ?? null
}
