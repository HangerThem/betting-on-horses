import { describe, expect, it } from 'vitest'
import { familyFromId, glyphLabel, resolveFamily } from './glyphs'

describe('familyFromId', () => {
  it('recognises the names browsers actually report', () => {
    expect(familyFromId('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)')).toBe(
      'playstation',
    )
    expect(familyFromId('DUALSHOCK4 Wireless Controller Extended Gamepad')).toBe('playstation')
    expect(familyFromId('Xbox 360 Controller (XInput STANDARD GAMEPAD)')).toBe('xbox')
    expect(familyFromId('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)')).toBe(
      'switch',
    )
  })

  it('falls back when the name says nothing, as Firefox can', () => {
    expect(familyFromId('810-3-USB Gamepad')).toBe('xbox')
  })
})

describe('resolveFamily', () => {
  it('lets the setting win over the name', () => {
    expect(resolveFamily('switch', 'Xbox 360 Controller')).toBe('switch')
    expect(resolveFamily('auto', 'Xbox 360 Controller')).toBe('xbox')
    expect(resolveFamily('auto', null)).toBe('xbox')
  })
})

describe('glyphLabel', () => {
  it('shows what is printed at each position', () => {
    expect(glyphLabel('xbox', 'a')).toBe('A')
    expect(glyphLabel('switch', 'a')).toBe('B')
    expect(glyphLabel('playstation', 'y')).toBe('△')
  })
})
