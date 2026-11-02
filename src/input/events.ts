import { PAD_BUTTONS, type PadButton, type PadFrame, type Stick } from './pad'

// Turns a controller's frames into press, repeat and release events. Pure: time comes in, so it
// runs the same however often frames arrive, and Bluetooth jitter doesn't change repeat speed.

/** The right stick, pointing round the board's tiles. */
export type InspectDirection = 'inspectUp' | 'inspectDown' | 'inspectLeft' | 'inspectRight'
export type PadInput = PadButton | InspectDirection

const PAD_INPUTS: readonly PadInput[] = [
  ...PAD_BUTTONS,
  'inspectUp',
  'inspectDown',
  'inspectLeft',
  'inspectRight',
]

const INSPECT_FOR: Partial<Record<PadButton, InspectDirection>> = {
  up: 'inspectUp',
  down: 'inspectDown',
  left: 'inspectLeft',
  right: 'inspectRight',
}

export type PadEvent = { type: 'press' | 'repeat' | 'release'; button: PadInput }

export type EventConfig = {
  /** How far the stick has to move to count as a direction, from 0 to 1. */
  deadZone: number
  /** Before a held button starts repeating, in ms. */
  repeatDelay: number
  /** Between repeats at first, in ms. */
  repeatInterval: number
  /** Between repeats once it's been held for `fastAfter` ms. */
  fastInterval: number
  fastAfter: number
}

export const DEFAULT_EVENT_CONFIG: EventConfig = {
  deadZone: 0.5,
  repeatDelay: 350,
  repeatInterval: 120,
  fastInterval: 40,
  fastAfter: 1500,
}

/** Directions and amount triggers repeat while held; everything else fires once. */
const REPEATS: ReadonlySet<PadInput> = new Set([
  'up',
  'down',
  'left',
  'right',
  'lt',
  'rt',
  'inspectUp',
  'inspectDown',
  'inspectLeft',
  'inspectRight',
])

type Held = { since: number; nextRepeat: number }

export type PadMemory = {
  held: Partial<Record<PadInput, Held>>
  /** Down when input was last cleared: these count only after being released. */
  ignored: Partial<Record<PadInput, true>>
  /** Which way the left stick is pointing, kept so it doesn't flicker around the dead zone. */
  stick: PadButton | null
  rightStick: PadButton | null
}

export const emptyMemory = (): PadMemory => ({
  held: {},
  ignored: {},
  stick: null,
  rightStick: null,
})

/** Forget what's held, and wait for anything still down to be let go. For coming back to the tab:
 * a button still held mustn't fire as if it had just been pressed. */
export function ignoreUntilReleased(frame: PadFrame | undefined): PadMemory {
  const ignored: PadMemory['ignored'] = {}
  if (frame) for (const name of PAD_BUTTONS) if (frame.pressed[name]) ignored[name] = true
  return { held: {}, ignored, stick: null, rightStick: null }
}

/** The direction a stick points in, or null inside the dead zone. Leaving a direction takes a
 * little less than entering one, and it takes a clear lead on the other axis to change. */
export function stickDirection(
  stick: Stick,
  current: PadButton | null,
  deadZone: number,
): PadButton | null {
  const ax = Math.abs(stick.x)
  const ay = Math.abs(stick.y)
  const threshold = current ? deadZone * 0.8 : deadZone
  if (Math.max(ax, ay) < threshold) return null
  if (ax > ay) return stick.x < 0 ? 'left' : 'right'
  return stick.y < 0 ? 'up' : 'down'
}

export function stepPad(
  memory: PadMemory,
  frame: PadFrame,
  now: number,
  config: EventConfig = DEFAULT_EVENT_CONFIG,
): { memory: PadMemory; events: PadEvent[] } {
  const events: PadEvent[] = []
  const stick = stickDirection(frame.left, memory.stick, config.deadZone)
  const rightStick = stickDirection(frame.right, memory.rightStick, config.deadZone)
  const inspecting = rightStick && INSPECT_FOR[rightStick]
  const held: PadMemory['held'] = {}
  const ignored: PadMemory['ignored'] = {}

  for (const name of PAD_INPUTS) {
    const down =
      name === inspecting ||
      (name in frame.pressed && frame.pressed[name as PadButton]) ||
      stick === name
    const before = memory.held[name]

    if (memory.ignored[name]) {
      if (down) ignored[name] = true
      continue
    }
    if (!down) {
      if (before) events.push({ type: 'release', button: name })
      continue
    }
    if (!before) {
      events.push({ type: 'press', button: name })
      held[name] = { since: now, nextRepeat: now + config.repeatDelay }
      continue
    }
    if (REPEATS.has(name) && now >= before.nextRepeat) {
      events.push({ type: 'repeat', button: name })
      const interval =
        now - before.since >= config.fastAfter ? config.fastInterval : config.repeatInterval
      held[name] = { since: before.since, nextRepeat: now + interval }
    } else {
      held[name] = before
    }
  }

  return { memory: { held, ignored, stick, rightStick }, events }
}
