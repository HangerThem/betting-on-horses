import { describe, expect, it } from 'vitest'
import type { PadEvent } from './events'
import { createPadLoop, type PadInfo } from './loop'

function pad(index: number, id = 'Fake', down: number[] = []): Gamepad {
  return {
    index,
    id,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({
      pressed: down.includes(i),
      touched: false,
      value: down.includes(i) ? 1 : 0,
    })),
  } as unknown as Gamepad
}

function setup(initial: (Gamepad | null)[]) {
  let pads = initial
  const log: string[] = []
  const loop = createPadLoop({
    source: { getGamepads: () => pads },
    onEvent: (info: PadInfo, e: PadEvent) => log.push(`${info.index}:${e.type}:${e.button}`),
    onConnect: (info) => log.push(`connect:${info.index}`),
    onDisconnect: (info) => log.push(`disconnect:${info.index}`),
  })
  return { loop, log, set: (next: (Gamepad | null)[]) => (pads = next) }
}

describe('createPadLoop', () => {
  it('finds a pad by its own index in a list with empty slots', () => {
    const { loop, log } = setup([null, pad(1, 'Fake', [0]), null, null])
    loop.tick(0)
    expect(log).toEqual(['connect:1', '1:press:a'])
  })

  it('notices a pad going away', () => {
    const { loop, log, set } = setup([pad(0)])
    loop.tick(0)
    set([null])
    loop.tick(16)
    expect(log).toEqual(['connect:0', 'disconnect:0'])
  })

  it('treats another controller in the same slot as a new one', () => {
    const { loop, log, set } = setup([pad(0, 'One')])
    loop.tick(0)
    set([pad(0, 'Two')])
    loop.tick(16)
    expect(log).toEqual(['connect:0', 'disconnect:0', 'connect:0'])
  })

  it('reads a fresh object every frame, so a browser handing out snapshots works', () => {
    const { loop, log, set } = setup([pad(0)])
    loop.tick(0)
    set([pad(0, 'Fake', [1])])
    loop.tick(16)
    expect(log).toContain('0:press:b')
  })

  it('takes no more than 4 controllers', () => {
    const { loop, log } = setup([0, 1, 2, 3, 4].map((i) => pad(i)))
    loop.tick(0)
    expect(log.filter((line) => line.startsWith('connect'))).toHaveLength(4)
  })

  it('does not fire a button still held on coming back to the tab', () => {
    const { loop, log, set } = setup([pad(0, 'Fake', [0])])
    loop.tick(0)
    log.length = 0
    loop.clearHeld()
    loop.tick(16)
    expect(log).toEqual([])
    set([pad(0)])
    loop.tick(32)
    set([pad(0, 'Fake', [0])])
    loop.tick(48)
    expect(log).toEqual(['0:press:a'])
  })

  it('reports when the browser blocks the API', () => {
    const loop = createPadLoop({
      source: {
        getGamepads: () => {
          throw new DOMException('blocked', 'SecurityError')
        },
      },
      onEvent: () => undefined,
    })
    expect(loop.tick(0)).toBe(false)
  })
})
