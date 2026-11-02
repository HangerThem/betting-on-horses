import { describe, expect, it } from 'vitest'
import { felts } from '@/data/skins/felt'
import { feltInk } from './feltInk'

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

// The readable text standard.
const MINIMUM = 4.5
const TOKENS = [
  'ink',
  'muted',
  'loss',
  'gain',
  'warning',
  'doubles',
  'doubles-warn',
  'felt-text',
] as const

describe.each(felts.filter((felt) => felt.light).map((felt) => [felt.id, felt] as const))(
  'text on the %s felt',
  (_, felt) => {
    const ink = feltInk(felt)
    // The felt's first two gradient stops cover the board's centre; the last sits under the tiles.
    const stops = felt.background.match(/#[0-9a-f]{6}/gi)!.slice(0, 2)
    const surfaces = [...stops, ink['--color-felt-deepest']]

    it.each(TOKENS.flatMap((token) => surfaces.map((surface) => [token, surface] as const)))(
      '%s reads on %s',
      (token, surface) => {
        expect(contrast(ink[`--color-${token}`], surface)).toBeGreaterThanOrEqual(MINIMUM)
      },
    )
  },
)
