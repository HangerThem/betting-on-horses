import { describe, expect, it } from 'vitest'
import { canRumble, connectedPads, readButton, readPad } from './pad'

function fakePad(overrides: Partial<Gamepad> = {}): Gamepad {
  return {
    index: 0,
    id: 'Fake',
    connected: true,
    mapping: 'standard',
    timestamp: 0,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    vibrationActuator: null,
    ...overrides,
  } as unknown as Gamepad
}

describe('connectedPads', () => {
  it('skips the nulls in a fixed list, as in Chrome', () => {
    const pad = fakePad({ index: 2 })
    expect(connectedPads({ getGamepads: () => [null, null, pad, null] })).toEqual([pad])
  })

  it('reads a compact list, as reported for Firefox', () => {
    const pads = [fakePad({ index: 0 }), fakePad({ index: 1 })]
    expect(connectedPads({ getGamepads: () => pads })).toEqual(pads)
  })

  it('drops a pad marked as disconnected', () => {
    expect(connectedPads({ getGamepads: () => [fakePad({ connected: false })] })).toEqual([])
  })

  it('is null when the API is missing', () => {
    expect(connectedPads({})).toBeNull()
  })

  it('is null when the Permissions Policy makes it throw', () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
    expect(connectedPads({ getGamepads: blocked })).toBeNull()
  })
})

describe('readButton', () => {
  it('reads a digital trigger through pressed', () => {
    expect(readButton({ pressed: true, touched: true, value: 0 })).toBe(true)
  })

  it('reads an analog trigger through its value', () => {
    expect(readButton({ pressed: false, touched: true, value: 0.7 })).toBe(true)
    expect(readButton({ pressed: false, touched: true, value: 0.2 })).toBe(false)
  })

  it('copes with a button the controller lacks', () => {
    expect(readButton(undefined)).toBe(false)
  })
})

describe('readPad', () => {
  it('uses the standard positions', () => {
    const pad = fakePad()
    ;(pad.buttons[1] as { pressed: boolean }).pressed = true
    ;(pad.buttons[12] as { pressed: boolean }).pressed = true
    const { pressed } = readPad(pad)
    expect(pressed.b).toBe(true)
    expect(pressed.up).toBe(true)
    expect(pressed.a).toBe(false)
  })

  it('reads a controller with no standard mapping and few buttons or axes', () => {
    const frame = readPad(
      fakePad({ mapping: '', buttons: [{ pressed: true, touched: true, value: 1 }], axes: [0.5] }),
    )
    expect(frame.standard).toBe(false)
    expect(frame.pressed.a).toBe(true)
    expect(frame.pressed.start).toBe(false)
    expect(frame.left).toEqual({ x: 0.5, y: 0 })
    expect(frame.right).toEqual({ x: 0, y: 0 })
  })
})

describe('canRumble', () => {
  it('is false without an actuator', () => {
    expect(canRumble(fakePad())).toBe(false)
  })

  it('respects what the actuator says it can play', () => {
    const actuator = { playEffect: async () => 'complete', canPlayEffectType: () => false }
    expect(canRumble(fakePad({ vibrationActuator: actuator as never }))).toBe(false)
  })

  it('trusts playEffect when there is no way to ask, as on older versions', () => {
    const actuator = { playEffect: async () => 'complete' }
    expect(canRumble(fakePad({ vibrationActuator: actuator as never }))).toBe(true)
  })
})
