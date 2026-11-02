import { describe, expect, it } from 'vitest'
import { centreFit } from './centreFit'

const area = { width: 600, height: 600 }
const finance = { left: 30, top: 30, right: 170, bottom: 200 }
const fortune = { left: 430, top: 400, right: 570, bottom: 570 }

describe('centreFit', () => {
  it('leaves text that fits at full size, centred between the decks', () => {
    expect(centreFit(area, { width: 300, height: 100 }, [finance, fortune])).toEqual({
      scale: 1,
      y: 0,
    })
  })

  it('shrinks text taller than the band, keeping it between the decks', () => {
    const { scale, y } = centreFit(area, { width: 300, height: 360 }, [finance, fortune])
    expect(scale).toBeCloseTo(0.5)
    expect(y).toBe(0)
  })

  it('moves text to the middle of a band that is off-centre', () => {
    const lower = { ...finance, bottom: 260 }
    expect(centreFit(area, { width: 300, height: 100 }, [lower, fortune]).y).toBe(30)
  })

  it('fits the area when there are no decks', () => {
    expect(centreFit(area, { width: 1160, height: 100 }, []).scale).toBe(0.5)
  })
})
