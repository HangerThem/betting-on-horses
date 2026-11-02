import type { Felt } from '@/data/skins/felt'

/** The kit's colours as they should read on this felt, for anything shown in the board's centre.
 * Sheets are built for dark felt, so light felts swap their ink, surfaces and outcome colours, and
 * the white tints used for borders and empty bars turn dark. */
export function feltInk(felt: Felt): Record<`--color-${string}`, string> {
  const base = { '--color-felt-text': felt.label }
  if (!felt.light) return { ...base, '--color-felt-deepest': '#05090b' }
  return {
    ...base,
    '--color-ink': '#20180e',
    '--color-page': '#fbf6ea',
    '--color-muted': '#3d3224',
    '--color-field': '#f3ead6',
    '--color-panel': '#f3ead6',
    '--color-felt-deepest': '#f6efdf',
    '--color-loss': '#700c0c',
    '--color-gain': '#094026',
    '--color-warning': '#5a2d00',
    '--color-doubles': '#463400',
    '--color-doubles-warn': '#5a2d00',
    '--color-white': '#20180e',
  }
}
