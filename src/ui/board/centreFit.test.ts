import { describe, expect, it } from 'vitest'
import { centreFit } from './centreFit'

const area = { width: 600, height: 600 }
const finance = { left: 30, top: 30, right: 170, bottom: 200 }
const fortune = { left: 430, top: 400, right: 570, bottom: 570 }

describe('centreFit', () => {
  it('leaves text that fits at full size, centred between the decks', () => {
    expect(centreFit(area, { width: 300, height: 100 }, [finance, fortune], [])).toEqual({
      scale: 1,
      x: 0,
      y: 0,
    })
  })

  it('shrinks text taller than the band, keeping it between the decks', () => {
    const { scale, y } = centreFit(area, { width: 300, height: 360 }, [finance, fortune], [])
    expect(scale).toBeCloseTo(0.5)
    expect(y).toBe(0)
  })

  it('moves text to the middle of a band that is off-centre', () => {
    const lower = { ...finance, bottom: 260 }
    expect(centreFit(area, { width: 300, height: 100 }, [lower, fortune], []).y).toBe(30)
  })

  it('slides text away from a note in the band, on either side', () => {
    const content = { width: 400, height: 100 }
    const left = { left: 0, top: 280, right: 140, bottom: 330 }
    const right = { left: 460, top: 280, right: 600, bottom: 330 }
    expect(centreFit(area, content, [finance, fortune], [left])).toEqual({ scale: 1, x: 76, y: 0 })
    expect(centreFit(area, content, [finance, fortune], [right])).toEqual({
      scale: 1,
      x: -76,
      y: 0,
    })
  })

  it('shrinks text that still does not fit beside a note', () => {
    const note = { left: 0, top: 280, right: 300, bottom: 330 }
    expect(centreFit(area, { width: 400, height: 100 }, [], [note]).scale).toBeCloseTo(0.67)
  })

  it('ignores a note outside the band', () => {
    const note = { left: 0, top: 40, right: 200, bottom: 90 }
    expect(centreFit(area, { width: 400, height: 100 }, [finance, fortune], [note]).scale).toBe(1)
  })

  it('fits the area when there are no decks', () => {
    expect(centreFit(area, { width: 1160, height: 100 }, [], []).scale).toBe(0.5)
  })
})
