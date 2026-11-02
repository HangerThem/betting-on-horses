import { describe, expect, it } from 'vitest'
import { emptyMemory, ignoreUntilReleased, stepPad, stickDirection, type PadEvent } from './events'
import { PAD_BUTTONS, type PadButton, type PadFrame } from './pad'

function frame(down: PadButton[] = [], left = { x: 0, y: 0 }): PadFrame {
  const pressed = Object.fromEntries(
    PAD_BUTTONS.map((name) => [name, down.includes(name)]),
  ) as PadFrame['pressed']
  return { index: 0, id: 'test', standard: true, pressed, left, right: { x: 0, y: 0 } }
}

/** Run frames at the given times and collect the events. */
function run(frames: [number, PadFrame][]): PadEvent[] {
  let memory = emptyMemory()
  const all: PadEvent[] = []
  for (const [now, f] of frames) {
    const step = stepPad(memory, f, now)
    memory = step.memory
    all.push(...step.events)
  }
  return all
}

describe('stepPad', () => {
  it('fires once on the press and once on the release', () => {
    expect(
      run([
        [0, frame()],
        [16, frame(['a'])],
        [32, frame(['a'])],
        [48, frame()],
      ]),
    ).toEqual([
      { type: 'press', button: 'a' },
      { type: 'release', button: 'a' },
    ])
  })

  it('counts a button already down on the first frame, which is how a pad gets exposed', () => {
    expect(run([[0, frame(['a'])]])).toEqual([{ type: 'press', button: 'a' }])
  })

  it('never repeats a confirm', () => {
    const frames: [number, PadFrame][] = [0, 1000, 2000, 3000].map((t) => [t, frame(['a'])])
    expect(run(frames)).toHaveLength(1)
  })

  it('repeats a direction after the delay, by elapsed time rather than frame count', () => {
    const events = run([
      [0, frame(['down'])],
      [349, frame(['down'])],
      [351, frame(['down'])],
      [400, frame(['down'])],
      [472, frame(['down'])],
    ])
    expect(events.map((e) => e.type)).toEqual(['press', 'repeat', 'repeat'])
  })

  it('speeds up when held for a long time', () => {
    const fast = run([
      [0, frame(['rt'])],
      [1600, frame(['rt'])],
      [1640, frame(['rt'])],
      [1680, frame(['rt'])],
    ])
    expect(fast.map((e) => e.type)).toEqual(['press', 'repeat', 'repeat', 'repeat'])
  })

  it('treats the stick as the D-pad', () => {
    expect(run([[0, frame([], { x: 0.9, y: 0.1 })]])).toEqual([{ type: 'press', button: 'right' }])
  })

  it('ignores stick drift inside the dead zone', () => {
    expect(run([[0, frame([], { x: 0.3, y: -0.2 })]])).toEqual([])
  })

  it('holds a direction once only, with the D-pad and stick together', () => {
    expect(
      run([
        [0, frame(['up'], { x: 0, y: -1 })],
        [16, frame([], { x: 0, y: -1 })],
      ]),
    ).toEqual([{ type: 'press', button: 'up' }])
  })

  it('points the right stick round the board without moving focus', () => {
    let memory = emptyMemory()
    const f = { ...frame(), right: { x: 0, y: -1 } }
    const step = stepPad(memory, f, 0)
    memory = step.memory
    expect(step.events).toEqual([{ type: 'press', button: 'inspectUp' }])
  })

  it('ignores a button still held after clearing, until it has been let go', () => {
    const memory = ignoreUntilReleased(frame(['a']))
    const held = stepPad(memory, frame(['a']), 0)
    expect(held.events).toEqual([])
    const released = stepPad(held.memory, frame(), 16)
    expect(released.events).toEqual([])
    expect(stepPad(released.memory, frame(['a']), 32).events).toEqual([
      { type: 'press', button: 'a' },
    ])
  })
})

describe('stickDirection', () => {
  it('stays in a direction slightly below the threshold that started it', () => {
    expect(stickDirection({ x: 0.45, y: 0 }, null, 0.5)).toBeNull()
    expect(stickDirection({ x: 0.45, y: 0 }, 'right', 0.5)).toBe('right')
  })

  it('picks the stronger axis', () => {
    expect(stickDirection({ x: 0.6, y: -0.9 }, null, 0.5)).toBe('up')
  })
})
