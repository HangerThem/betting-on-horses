import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { COACH_COLOR } from '@/data/coaches'
import { FINANCE_COLOR } from '@/data/finance'
import { FORTUNE_COLOR } from '@/data/fortune'
import { playerColors } from '@/data/playerColors'
import { CORNER_COLOR } from '@/data/specialSpaces'
import { stables } from '@/data/stables'
import { UTILITY_COLOR } from '@/data/utilities'

// Colours live twice: as hex in data/ (inline styles, the 3D dice) and as Tailwind tokens in
// index.css (classes). These tests fail when one side changes without the other.
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')

function token(name: string): string | undefined {
  return css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]+);`, 'i'))?.[1].toLowerCase()
}

describe('theme tokens', () => {
  it.each(stables.map((s) => [s.id, s.color]))('stable %s matches', (id, color) => {
    expect(token(`stable-${id}`)).toBe(color.toLowerCase())
  })

  it.each(playerColors.map((c) => [c.id, c.hex]))('player colour %s matches', (id, hex) => {
    expect(token(`player-${id}`)).toBe(hex.toLowerCase())
  })

  it.each([
    ['coach', COACH_COLOR],
    ['service', UTILITY_COLOR],
    ['finance', FINANCE_COLOR],
    ['fortune', FORTUNE_COLOR],
    ['corner', CORNER_COLOR],
  ])('space type %s matches', (name, color) => {
    expect(token(`space-${name}`)).toBe(color.toLowerCase())
  })
})
