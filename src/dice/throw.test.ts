import * as RAPIER from '@dimforge/rapier3d-compat'
import { Quaternion } from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import { upFace } from './faces'
import { faceOffset, POSE_SIZE, simulateThrow } from './throw'

const bounds = { x: 4, z: 3 }

beforeAll(async () => {
  await RAPIER.init()
})

function finalRotation(pose: Float32Array) {
  const at = pose.length - POSE_SIZE
  return new Quaternion(pose[at + 3], pose[at + 4], pose[at + 5], pose[at + 6])
}

describe('simulateThrow', () => {
  it('replays the same throw for the same seed', () => {
    const a = simulateThrow(RAPIER, { count: 2, seed: 1234, bounds })
    const b = simulateThrow(RAPIER, { count: 2, seed: 1234, bounds })
    expect(a).toEqual(b)
  })

  it('throws differently for another seed', () => {
    const a = simulateThrow(RAPIER, { count: 2, seed: 1, bounds })
    const b = simulateThrow(RAPIER, { count: 2, seed: 2, bounds })
    expect(a.poses).not.toEqual(b.poses)
  })

  it('brings every die to rest flat, with the landed face on top', () => {
    for (const seed of [1, 7, 42, 99, 2024]) {
      const recording = simulateThrow(RAPIER, { count: 2, seed, bounds })
      expect(recording.settledAt.every((step) => step < recording.steps)).toBe(true)
      recording.poses.forEach((pose, i) => {
        const top = upFace(finalRotation(pose))
        expect(top.alignment).toBeGreaterThan(0.95)
        expect(top.value).toBe(recording.landed[i])
      })
    }
  })
})

describe('faceOffset', () => {
  it('shows the target value on top whatever face the physics landed on', () => {
    const recording = simulateThrow(RAPIER, { count: 1, seed: 5, bounds })
    const body = finalRotation(recording.poses[0])
    for (let target = 1; target <= 6; target++) {
      const shown = body.clone().multiply(faceOffset(recording.landed[0], target))
      expect(upFace(shown).value).toBe(target)
    }
  })
})
