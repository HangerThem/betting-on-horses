import { useFrame, useThree } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Color, type Group, MathUtils, type Mesh, Quaternion, Vector3 } from 'three'
import { defaultDiceSkinId, diceMap } from '@/data/skins/dice'
import { activePlayerId } from '@/game/gameState'
import { useDice } from '@/store/dice'
import { useGame } from '@/store/game'
import { useSkin } from '@/store/skin'
import { DICE_PARK_MS } from '@/ui/motion'
import { playerColor } from '@/ui/playerColors'
import { Die, DIE_SIZE } from './Die'
import {
  faceOffset,
  POSE_SIZE,
  simulateThrow,
  STEPS_PER_SECOND,
  type ThrowRecording,
} from './throw'

// How many dice fit across the board's centre; sets the camera zoom, so dice scale with
// the board instead of having a fixed pixel size.
const DICE_ACROSS = 9
// Gap kept between the dice and the edge of the board's centre, in die sizes. Leaves room
// for the outline and the shadow, so nothing touches the tiles.
const AREA_MARGIN = 0.35
// Size of the little pop a die gives once it has settled.
const SETTLE_POP = 0.12
// How high a die lifts on its way to its slot, and how fast it goes.
const PARK_LIFT = 1.2
const PARK_RATE = 1000 / DICE_PARK_MS
// Crisp cartoon shadow, offset toward the bottom of the screen (+z) as if lit from above.
const SHADOW_OFFSET = 0.16
const SHADOW_OPACITY = 0.3
// Height above the floor at which the shadow has faded out completely.
const SHADOW_FADE_HEIGHT = 4
// Used for the "Your colours" skin when nobody is rolling (shouldn't happen in a game).
const FALLBACK_SEAT_COLOR = '#f7f3ea'

const AXES = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]
const diePosition = new Vector3()
const dieRotation = new Quaternion()
const dieScale = new Vector3()
const axis = new Vector3()
const fromRotation = new Quaternion()
const toRotation = new Quaternion()
const wholeRotation = new Quaternion()
const UP = new Vector3(0, 1, 0)

// Angle of the die's footprint on the floor: one of its axes that lies closest to flat.
// A square shadow looks the same every 90 degrees, so switching axes never shows.
function footprintAngle(rotation: Quaternion) {
  let best = 0
  let flattest = Infinity
  for (const [i, a] of AXES.entries()) {
    const y = Math.abs(axis.copy(a).applyQuaternion(rotation).y)
    if (y < flattest) {
      flattest = y
      best = i
    }
  }
  axis.copy(AXES[best]).applyQuaternion(rotation)
  return Math.atan2(-axis.z, axis.x)
}

// Colour of whoever is rolling, for the "Your colours" dice skin.
function useRollerColor() {
  return useGame((s) => {
    const id = s.state && activePlayerId(s.state.phase)
    return s.state && id ? playerColor(s.state, id) : null
  })
}

interface Thrown {
  rollId: number
  recording: ThrowRecording
  // Per die, the turn of its pips that makes it land on the engine's value.
  offsets: Quaternion[]
}

// Seconds into the playback of a roll's recording.
interface Playhead {
  rollId: number
  time: number
}

// Plays back throws simulated in advance (see ./throw), so the dice always land on the
// values the game engine drew, and the same seed always shows the same throw.
export function DiceScene() {
  const rollId = useDice((s) => s.rollId)
  const target = useDice((s) => s.target)
  const { rapier } = useRapier()

  // The canvas covers exactly the board's centre (see DiceOverlay).
  const camera = useThree((s) => s.camera)
  const cameraRef = useRef(camera)
  const size = useThree((s) => s.size)
  const zoom = size.width / DICE_ACROSS
  useLayoutEffect(() => {
    cameraRef.current = camera
    cameraRef.current.zoom = zoom
    cameraRef.current.updateProjectionMatrix()
  }, [camera, zoom])
  const bounds = useMemo(
    () => ({
      x: Math.max(DIE_SIZE, size.width / zoom / 2 - AREA_MARGIN),
      z: Math.max(DIE_SIZE, size.height / zoom / 2 - AREA_MARGIN),
    }),
    [size.width, size.height, zoom],
  )

  const skinId = useSkin((s) => s.dice)
  const skin = diceMap.get(skinId) ?? diceMap.get(defaultDiceSkinId)!
  // The turn can pass to the next player while the dice are still on screen, so the
  // roller's colour is taken once per roll.
  const rollerColor = useRollerColor()
  const [rolled, setRolled] = useState({ rollId, color: rollerColor })
  if (rolled.rollId !== rollId) setRolled({ rollId, color: rollerColor })
  const color = skin.color === 'seat' ? (rolled.color ?? FALLBACK_SEAT_COLOR) : skin.color
  const outlineColor =
    skin.color === 'seat'
      ? rolled.color
        ? new Color(rolled.color).lerp(new Color('#000000'), 0.5).getStyle()
        : '#2b2b2b'
      : skin.outlineColor

  // Simulated once per roll, for the size the board has at the time of the throw.
  const [thrown, setThrown] = useState<Thrown | null>(null)
  if (target && thrown?.rollId !== rollId) {
    const recording = simulateThrow(rapier, {
      count: target.values.length,
      seed: target.seed,
      bounds,
    })
    setThrown({
      rollId,
      recording,
      offsets: recording.landed.map((landed, i) => faceOffset(landed, target.values[i])),
    })
  }

  // Runs before the dice's own frame callbacks (lower priority first), so they all read
  // this frame's time.
  const playhead = useRef<Playhead>({ rollId: 0, time: 0 })
  useFrame((_, delta) => {
    if (!thrown) return
    const p = playhead.current
    if (p.rollId !== thrown.rollId) {
      p.rollId = thrown.rollId
      p.time = 0
    } else {
      p.time += delta
    }
    const { status, settle } = useDice.getState()
    if (status === 'rolling' && p.time * STEPS_PER_SECOND >= thrown.recording.steps) settle()
  }, -1)

  if (!thrown) return null

  return (
    <>
      {thrown.recording.poses.map((pose, index) => (
        <ThrownDie
          // A die is its place in the throw; there's nothing else to key it by.
          // oxlint-disable-next-line react/no-array-index-key
          key={index}
          index={index}
          rollId={thrown.rollId}
          pose={pose}
          settledAt={thrown.recording.settledAt[index]}
          offset={thrown.offsets[index]}
          playhead={playhead}
          color={color}
          pipColor={skin.pipColor}
          outlineColor={outlineColor}
          texture={skin.texture}
        />
      ))}
    </>
  )
}

interface ThrownDieProps {
  index: number
  rollId: number
  // Recorded body pose per physics step (see ThrowRecording).
  pose: Float32Array
  settledAt: number
  offset: Quaternion
  playhead: RefObject<Playhead>
  color: string
  pipColor: string
  texture?: string
  outlineColor?: string
}

function ThrownDie({
  index,
  rollId,
  pose,
  settledAt,
  offset,
  playhead,
  color,
  pipColor,
  outlineColor,
  texture,
}: ThrownDieProps) {
  const body = useRef<Group>(null)
  const visual = useRef<Group>(null)
  // Animation time of the settle pop: 0 starts it, 1 or more means idle.
  const pop = useRef(1)
  const poppedRollId = useRef(0)
  const shadow = useRef<Mesh>(null)
  const gl = useThree((state) => state.gl)
  const zoom = useThree((state) => state.camera.zoom)
  const park = useRef(0)
  const parkFor = useRef(0)
  const spot = useRef(new Vector3())
  const slotScale = useRef(1)
  const upright = useRef(new Quaternion())
  const uprightFor = useRef(0)

  useFrame((_, delta) => {
    const b = body.current
    const v = visual.current
    if (!b || !v) return

    // Between two recorded steps, so playback stays smooth above 60 fps.
    const steps = pose.length / POSE_SIZE
    const at = Math.min(playhead.current.time * STEPS_PER_SECOND, steps - 1)
    const from = Math.floor(at) * POSE_SIZE
    const to = Math.min(Math.floor(at) + 1, steps - 1) * POSE_SIZE
    const t = at - Math.floor(at)
    b.position.set(
      MathUtils.lerp(pose[from], pose[to], t),
      MathUtils.lerp(pose[from + 1], pose[to + 1], t),
      MathUtils.lerp(pose[from + 2], pose[to + 2], t),
    )
    b.quaternion.slerpQuaternions(
      fromRotation.fromArray(pose, from + 3),
      toRotation.fromArray(pose, to + 3),
      t,
    )

    if (poppedRollId.current !== rollId && at >= settledAt) {
      poppedRollId.current = rollId
      pop.current = 0
    }
    pop.current = Math.min(1, pop.current + delta * 4)
    const s = 1 + Math.sin(pop.current * Math.PI) * SETTLE_POP

    // The throw is over: glide to this die's slot in the board's centre and straighten up. It
    // waits for the slot to exist, and stays put while fading out afterwards.
    if (parkFor.current !== rollId) {
      parkFor.current = rollId
      park.current = 0
    }
    const slotEl = document.querySelectorAll('[data-die-slot]')[index]
    if (slotEl && useDice.getState().parked) {
      park.current = Math.min(1, park.current + delta * PARK_RATE)
    }
    let parkedScale = 1
    if (park.current > 0) {
      const e = MathUtils.smootherstep(park.current, 0, 1)
      const box = gl.domElement.getBoundingClientRect()
      const slot = slotEl?.getBoundingClientRect()
      if (slot) {
        spot.current.set(
          (slot.left + slot.width / 2 - box.left - box.width / 2) / zoom,
          b.position.y,
          (slot.top + slot.height / 2 - box.top - box.height / 2) / zoom,
        )
        slotScale.current = slot.width / zoom
      }
      if (uprightFor.current !== rollId) {
        uprightFor.current = rollId
        wholeRotation.copy(b.quaternion).multiply(offset)
        const tilt = MathUtils.degToRad(index === 0 ? -5 : 7)
        upright.current
          .setFromAxisAngle(UP, tilt - footprintAngle(wholeRotation))
          .multiply(b.quaternion)
      }
      b.position.lerp(spot.current, e)
      b.position.y += Math.sin(e * Math.PI) * PARK_LIFT
      b.quaternion.slerp(upright.current, e)
      parkedScale = MathUtils.lerp(1, slotScale.current, e)
    }
    v.scale.setScalar(MathUtils.lerp(v.scale.x, s * parkedScale, 0.5))
  })

  // The shadow follows the die but is offset in world space (+z is screen-down). It is
  // placed right before it is drawn, from the die's final transform for this frame:
  // placing it in useFrame could read it before the die's own frame callback.
  useEffect(() => {
    const sh = shadow.current
    const v = visual.current
    if (!sh || !v) return
    const material = sh.material as { opacity: number }

    sh.onBeforeRender = () => {
      v.matrixWorld.decompose(diePosition, dieRotation, dieScale)
      const height = Math.max(0, diePosition.y - DIE_SIZE / 2)
      sh.position.set(diePosition.x, 0.01, diePosition.z + SHADOW_OFFSET + height * 0.15)
      sh.rotation.set(-Math.PI / 2, 0, footprintAngle(dieRotation))
      sh.scale.copy(dieScale)
      sh.updateMatrixWorld()
      // Parked below the floor before the first throw: no shadow.
      material.opacity =
        diePosition.y < 0 ? 0 : SHADOW_OPACITY * Math.max(0, 1 - height / SHADOW_FADE_HEIGHT)
    }
  }, [])

  return (
    <>
      {/* frustumCulled off: it is only placed while drawing (see above). */}
      <mesh ref={shadow} frustumCulled={false}>
        <planeGeometry args={[DIE_SIZE * 0.95, DIE_SIZE * 0.95]} />
        <meshBasicMaterial color="#000000" transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={body} position={[0, -20, 0]}>
        <group ref={visual} quaternion={offset}>
          <Die color={color} pipColor={pipColor} texture={texture} outlineColor={outlineColor} />
        </group>
      </group>
    </>
  )
}
