import type Rapier from '@dimforge/rapier3d-compat'
import { Quaternion } from 'three'
import { rng } from '@/game/rng'
import { DIE_RADIUS, DIE_SIZE } from './Die'
import { FACES, upFace } from './faces'

// A throw is simulated in full before it is shown, then played back. Its motion depends
// only on the seed (and the size of the table), so every client replays the same throw.
// The result comes from the game engine, not from the physics: each die's pips are turned
// inside its body (see faceOffset) so the face that ends up on top shows the engine's value.

// Physics steps per second, which is also the playback rate of a recording.
export const STEPS_PER_SECOND = 60
// A throw that hasn't come to rest by then is cut off where it is.
const MAX_STEPS = STEPS_PER_SECOND * 12
const GRAVITY = -30
const WALL_HEIGHT = 10
// A die counts as settled after this many consecutive near-still steps.
const STILL_STEPS = 20
// Dice resting in a pile keep jittering slightly, so this can't be much lower.
const STILL_SPEED = 0.1
// Below this, a die is resting tilted (against a wall or another die) and gets nudged.
const MIN_ALIGNMENT = 0.95
// Repeated nudges grow up to this multiple to free a die wedged between others and a wall.
const MAX_NUDGE_SCALE = 4
// Distance between dice when they are spawned.
const SPAWN_SPACING = DIE_SIZE * 1.4
// A calm, readable throw: fewer spins and a slower slide than a real die.
const THROW_SPEED = [5, 7] as const
const THROW_SPIN = 7
const LINEAR_DAMPING = 0.5
const ANGULAR_DAMPING = 0.9
// Values per recorded pose: position xyz, then rotation quaternion xyzw.
export const POSE_SIZE = 7

// Half extents of the floor the dice may use, in world units, around the origin.
export interface Bounds {
  x: number
  z: number
}

export interface ThrowOptions {
  count: number
  seed: number
  bounds: Bounds
}

export interface ThrowRecording {
  // Number of recorded steps; every die has a pose for each.
  steps: number
  // Per die, POSE_SIZE values for each step.
  poses: Float32Array[]
  // Per die, the step from which it lies still for good (it pops there).
  settledAt: number[]
  // Per die, the value on top at the end of the physics, before any face offset.
  landed: number[]
}

type Vec = { x: number; y: number; z: number }
const speed = (v: Vec) => Math.hypot(v.x, v.y, v.z)

function seededRandom(seed: number) {
  let state = seed
  const next = () => {
    const [sample, nextState] = rng(state)
    state = nextState
    return sample
  }
  return (min = 0, max = 1) => min + next() * (max - min)
}

// Uniformly random rotation (Shoemake).
function randomRotation(random: () => number) {
  const [u1, u2, u3] = [random(), random() * Math.PI * 2, random() * Math.PI * 2]
  const a = Math.sqrt(1 - u1)
  const b = Math.sqrt(u1)
  return { x: a * Math.sin(u2), y: a * Math.cos(u2), z: b * Math.sin(u3), w: b * Math.cos(u3) }
}

// Dice are spawned in rows along the throwing edge; extra rows stack upward.
function spawnPosition(index: number, count: number, side: number, bounds: Bounds) {
  const perRow = Math.max(1, Math.floor((bounds.z * 1.6) / SPAWN_SPACING))
  const row = Math.floor(index / perRow)
  const inRow = Math.min(perRow, count - row * perRow)
  const col = index % perRow
  return {
    x: side * bounds.x * 0.8,
    y: 3 + row * SPAWN_SPACING,
    z: (col - (inRow - 1) / 2) * SPAWN_SPACING,
  }
}

/** Runs a whole throw in its own physics world and records every die's pose per step. */
export function simulateThrow(
  rapier: typeof Rapier,
  { count, seed, bounds }: ThrowOptions,
): ThrowRecording {
  const random = seededRandom(seed)
  const world = new rapier.World({ x: 0, y: GRAVITY, z: 0 })
  world.timestep = 1 / STEPS_PER_SECOND

  try {
    // Invisible floor and walls, matching the board's centre.
    const table = world.createRigidBody(rapier.RigidBodyDesc.fixed())
    const wall = (hx: number, hz: number, x: number, z: number) =>
      world.createCollider(
        rapier.ColliderDesc.cuboid(hx, WALL_HEIGHT, hz)
          .setTranslation(x, WALL_HEIGHT, z)
          .setRestitution(0.35)
          .setFriction(0.8),
        table,
      )
    world.createCollider(
      rapier.ColliderDesc.cuboid(50, 0.5, 50)
        .setTranslation(0, -0.5, 0)
        .setRestitution(0.35)
        .setFriction(0.8),
      table,
    )
    wall(0.5, 50, -bounds.x - 0.5, 0)
    wall(0.5, 50, bounds.x + 0.5, 0)
    wall(50, 0.5, 0, -bounds.z - 0.5)
    wall(50, 0.5, 0, bounds.z + 0.5)

    // All dice in one throw come from the same side.
    const side = random() < 0.5 ? -1 : 1
    const half = DIE_SIZE / 2 - DIE_RADIUS
    const dice = Array.from({ length: count }, (_, index) => {
      const spawn = spawnPosition(index, count, side, bounds)
      const body = world.createRigidBody(
        rapier.RigidBodyDesc.dynamic()
          .setTranslation(spawn.x, spawn.y, spawn.z)
          .setRotation(randomRotation(random))
          .setLinvel(-side * random(...THROW_SPEED), random(-1, 1), random(-2, 2))
          .setAngvel({
            x: random(-THROW_SPIN, THROW_SPIN),
            y: random(-THROW_SPIN, THROW_SPIN),
            z: random(-THROW_SPIN, THROW_SPIN),
          })
          .setLinearDamping(LINEAR_DAMPING)
          .setAngularDamping(ANGULAR_DAMPING)
          .setCcdEnabled(true),
      )
      world.createCollider(
        rapier.ColliderDesc.roundCuboid(half, half, half, DIE_RADIUS)
          .setRestitution(0.4)
          .setFriction(0.6),
        body,
      )
      return { body, stillSteps: 0, nudges: 0, settledAt: -1 }
    })

    const poses = dice.map(() => new Float32Array(MAX_STEPS * POSE_SIZE))
    let steps = 0
    while (steps < MAX_STEPS) {
      world.step()

      for (const [i, die] of dice.entries()) {
        const b = die.body
        const position = b.translation()
        const rotation = b.rotation()
        poses[i].set(
          [position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, rotation.w],
          steps * POSE_SIZE,
        )

        if (
          Math.abs(position.x) > bounds.x + 1 ||
          Math.abs(position.z) > bounds.z + 1 ||
          position.y < -1
        ) {
          // Escaped the walls (e.g. squeezed out of a pile): drop it back in the middle.
          die.stillSteps = 0
          die.settledAt = -1
          b.setTranslation({ x: 0, y: 4, z: 0 }, true)
          b.setLinvel({ x: random(-2, 2), y: 0, z: random(-2, 2) }, true)
          continue
        }

        const still =
          b.isSleeping() || (speed(b.linvel()) < STILL_SPEED && speed(b.angvel()) < STILL_SPEED)
        die.stillSteps = still ? die.stillSteps + 1 : 0
        if (die.stillSteps < STILL_STEPS) {
          // Another die can knock this one after it came to rest.
          die.settledAt = -1
          continue
        }

        if (upFace(rotation).alignment < MIN_ALIGNMENT) {
          die.stillSteps = 0
          die.settledAt = -1
          // Push up and toward the centre, harder on each attempt.
          const scale = Math.min(++die.nudges, MAX_NUDGE_SCALE)
          b.applyImpulse(
            {
              x: -Math.sign(position.x) * random(0.5, 1.5) * scale,
              y: 3 + scale,
              z: -Math.sign(position.z) * random(0.5, 1.5) * scale,
            },
            true,
          )
          b.applyTorqueImpulse({ x: random(-0.5, 0.5), y: 0, z: random(-0.5, 0.5) }, true)
          continue
        }
        die.nudges = 0
        if (die.settledAt < 0) die.settledAt = steps
      }

      steps++
      if (dice.every((die) => die.settledAt >= 0)) break
    }

    return {
      steps,
      poses: poses.map((pose) => pose.slice(0, steps * POSE_SIZE)),
      settledAt: dice.map((die) => (die.settledAt < 0 ? steps - 1 : die.settledAt)),
      landed: dice.map((die) => upFace(die.body.rotation()).value),
    }
  } finally {
    world.free()
  }
}

const faceNormal = (value: number) => FACES.find((face) => face.value === value)!.normal

/** Rotation of a die's pips inside its body that puts `target` where `landed` ended up.
 * Always a quarter or half turn about a body axis, so the cube looks no different. */
export function faceOffset(landed: number, target: number) {
  return new Quaternion().setFromUnitVectors(faceNormal(target), faceNormal(landed))
}
