import { Quaternion, Vector3 } from 'three'

export interface DieFace {
  value: number
  normal: Vector3
  // In-plane axes used to lay out the pips.
  u: Vector3
  v: Vector3
}

const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const Z = new Vector3(0, 0, 1)

// Opposite faces sum to 7, like a standard die.
export const FACES: DieFace[] = [
  { value: 1, normal: Y.clone(), u: X, v: Z },
  { value: 6, normal: Y.clone().negate(), u: X, v: Z },
  { value: 2, normal: X.clone(), u: Z, v: Y },
  { value: 5, normal: X.clone().negate(), u: Z, v: Y },
  { value: 3, normal: Z.clone(), u: X, v: Y },
  { value: 4, normal: Z.clone().negate(), u: X, v: Y },
]

// Pip positions on a face in a [-1, 1] grid.
export const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [-1, 1],
    [0, 0],
    [1, -1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ],
}

export interface Rotation {
  x: number
  y: number
  z: number
  w: number
}

// Returns the face pointing up for a die with the given rotation. `alignment` is the cosine
// between that face's normal and world up: 1 means flat, lower means tilted (e.g. leaning
// against a wall).
export function upFace(rotation: Rotation): { value: number; alignment: number } {
  const q = new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w)
  const n = new Vector3()
  let value = FACES[0].value
  let alignment = -Infinity
  for (const face of FACES) {
    const up = n.copy(face.normal).applyQuaternion(q).y
    if (up > alignment) {
      alignment = up
      value = face.value
    }
  }
  return { value, alignment }
}
