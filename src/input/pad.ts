// Reading controllers: the browser's Gamepad objects, turned into a plain snapshot per frame.
// See docs/gamepad-support.md for why this reads the way it does.

export const PAD_BUTTONS = [
  'a',
  'b',
  'x',
  'y',
  'lb',
  'rb',
  'lt',
  'rt',
  'select',
  'start',
  'ls',
  'rs',
  'up',
  'down',
  'left',
  'right',
] as const

export type PadButton = (typeof PAD_BUTTONS)[number]

/** Which raw button index each control is on. */
export type ButtonLayout = Record<PadButton, number>

/** The W3C "standard" mapping; also the best guess for a controller that doesn't report one. */
export const STANDARD_LAYOUT: ButtonLayout = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  lb: 4,
  rb: 5,
  lt: 6,
  rt: 7,
  select: 8,
  start: 9,
  ls: 10,
  rs: 11,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
}

const TRIGGER_THRESHOLD = 0.5

export type Stick = { x: number; y: number }

export type PadFrame = {
  /** The browser's slot; only meaningful while this controller stays connected. */
  index: number
  id: string
  standard: boolean
  pressed: Record<PadButton, boolean>
  left: Stick
  right: Stick
}

export function readButton(button: GamepadButton | undefined): boolean {
  if (!button) return false
  return button.pressed || button.value >= TRIGGER_THRESHOLD
}

function axis(pad: Gamepad, index: number): number {
  const value = pad.axes[index]
  return Number.isFinite(value) ? value : 0
}

export function readPad(pad: Gamepad, layout: ButtonLayout = STANDARD_LAYOUT): PadFrame {
  const pressed = {} as Record<PadButton, boolean>
  for (const name of PAD_BUTTONS) pressed[name] = readButton(pad.buttons[layout[name]])
  return {
    index: pad.index,
    id: pad.id,
    standard: pad.mapping === 'standard',
    pressed,
    left: { x: axis(pad, 0), y: axis(pad, 1) },
    right: { x: axis(pad, 2), y: axis(pad, 3) },
  }
}

export type PadSource = { getGamepads?: () => ArrayLike<Gamepad | null> }

/** Connected controllers right now, or null when the browser won't let us read them at all: no
 * API, or blocked by the `gamepad` Permissions Policy. Copes with fixed-length and compact lists. */
export function connectedPads(source: PadSource): Gamepad[] | null {
  if (typeof source.getGamepads !== 'function') return null
  try {
    return Array.from(source.getGamepads()).filter(
      (pad): pad is Gamepad => pad !== null && pad !== undefined && pad.connected,
    )
  } catch {
    return null
  }
}

/** Dual rumble, if this browser and controller can do it. Fails silently: rumble only ever
 * repeats a cue that's also on screen. */
export function rumble(pad: Gamepad, duration: number, strong: number, weak: number): boolean {
  const actuator = pad.vibrationActuator
  if (!canRumble(pad) || !actuator || document.hidden) return false
  void actuator
    .playEffect('dual-rumble', {
      duration,
      strongMagnitude: strong,
      weakMagnitude: weak,
    })
    .catch(() => undefined)
  return true
}

export function canRumble(pad: Gamepad): boolean {
  const actuator = pad.vibrationActuator as
    | (GamepadHapticActuator & { canPlayEffectType?: (type: string) => boolean })
    | null
    | undefined
  if (!actuator || typeof actuator.playEffect !== 'function') return false
  return actuator.canPlayEffectType ? actuator.canPlayEffectType('dual-rumble') : true
}
