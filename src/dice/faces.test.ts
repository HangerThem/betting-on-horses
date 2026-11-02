import { Euler, Quaternion } from 'three'
import { describe, expect, it } from 'vitest'
import { FACES, upFace } from './faces'

const rotated = (x: number, y: number, z: number) =>
  new Quaternion().setFromEuler(new Euler(x, y, z))

describe('upFace', () => {
  it.each([
    [rotated(0, 0, 0), 1],
    [rotated(Math.PI, 0, 0), 6],
    [rotated(0, 0, Math.PI / 2), 2],
    [rotated(0, 0, -Math.PI / 2), 5],
    [rotated(-Math.PI / 2, 0, 0), 3],
    [rotated(Math.PI / 2, 0, 0), 4],
  ])('reads a flat die (%#) as %i', (q, value) => {
    const result = upFace(q)
    expect(result.value).toBe(value)
    expect(result.alignment).toBeCloseTo(1)
  })

  it('ignores spin around the vertical axis', () => {
    expect(upFace(rotated(0, 1.234, 0)).value).toBe(1)
  })

  it('reports low alignment for a die tilted onto an edge', () => {
    expect(upFace(rotated(Math.PI / 4, 0, 0)).alignment).toBeCloseTo(Math.SQRT1_2)
  })

  it('has opposite faces summing to 7', () => {
    for (const face of FACES) {
      const opposite = FACES.find((f) => f.normal.dot(face.normal) < -0.99)
      expect(face.value + opposite!.value).toBe(7)
    }
  })
})
