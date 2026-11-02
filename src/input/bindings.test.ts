import { describe, expect, it } from 'vitest'
import {
  commandFor,
  DEFAULT_BINDINGS,
  rebind,
  recordSetup,
  SETUP_ORDER,
  setupDone,
  startSetup,
} from './bindings'

describe('rebind', () => {
  it('swaps with whatever was on the button, so no action is left without one', () => {
    const next = rebind(DEFAULT_BINDINGS, 'stable', 'y')!
    expect(next.stable).toBe('y')
    expect(next.trade).toBe('x')
  })

  it('refuses the fixed buttons', () => {
    for (const button of ['a', 'b', 'start', 'up'] as const) {
      expect(rebind(DEFAULT_BINDINGS, 'stable', button)).toBeNull()
    }
  })

  it('moves pairs together', () => {
    const next = rebind(DEFAULT_BINDINGS, 'tabs', 'rt')!
    expect(next.tabs).toBe('triggers')
    expect(next.amounts).toBe('bumpers')
    expect(commandFor(next, 'lt')).toBe('tabPrev')
    expect(commandFor(next, 'rb')).toBe('amountUp')
  })

  it('refuses to split a pair onto a single button', () => {
    expect(rebind(DEFAULT_BINDINGS, 'amounts', 'x')).toBeNull()
    expect(rebind(DEFAULT_BINDINGS, 'stable', 'lb')).toBeNull()
  })
})

describe('commandFor', () => {
  it('follows the design by default', () => {
    expect(commandFor(DEFAULT_BINDINGS, 'x')).toBe('stable')
    expect(commandFor(DEFAULT_BINDINGS, 'y')).toBe('trade')
    expect(commandFor(DEFAULT_BINDINGS, 'select')).toBe('log')
    expect(commandFor(DEFAULT_BINDINGS, 'rb')).toBe('tabNext')
    expect(commandFor(DEFAULT_BINDINGS, 'lt')).toBe('amountDown')
    expect(commandFor(DEFAULT_BINDINGS, 'a')).toBeNull()
  })
})

describe('controller setup', () => {
  it('records each button in turn until done', () => {
    let setup = startSetup('Odd pad')
    SETUP_ORDER.forEach((_, i) => {
      expect(setupDone(setup)).toBe(false)
      setup = recordSetup(setup, 20 + i)
    })
    expect(setupDone(setup)).toBe(true)
    expect(setup.layout.a).toBe(20)
    expect(setup.layout.right).toBe(20 + SETUP_ORDER.length - 1)
  })
})
