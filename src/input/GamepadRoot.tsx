import { useEffect } from 'react'
import { DEAD_ZONE, useControllers } from '@/store/controllers'
import { DEFAULT_EVENT_CONFIG, type EventConfig } from './events'
import { handlePadEvent, tickHold } from './dispatch'
import { keepFocus } from './focus'
import { createPadLoop } from './loop'
import { canRumble, connectedPads } from './pad'

/** Runs the controllers for the whole app. Renders nothing; a page with no controllers pays for
 * one list lookup per frame, and an unavailable API stops it for good. */
export function GamepadRoot() {
  useEffect(() => {
    const store = useControllers.getState
    const rawDown = new Map<number, Set<number>>()

    const setupStep = (pads: readonly Gamepad[]) => {
      const { setup, recordSetupButton } = store()
      for (const pad of pads) {
        const was = rawDown.get(pad.index) ?? new Set<number>()
        const now = new Set<number>()
        pad.buttons.forEach((button, i) => {
          if (button.pressed) now.add(i)
        })
        rawDown.set(pad.index, now)
        if (!setup || pad.id !== setup.id) continue
        for (const i of now) {
          if (!was.has(i)) {
            recordSetupButton(i)
            return
          }
        }
      }
    }

    const syncPads = (pads: readonly Gamepad[]) => {
      const current = store().pads
      const same =
        current.length === pads.length &&
        pads.every((pad, i) => current[i]?.index === pad.index && current[i]?.id === pad.id)
      if (same) return
      store().set({
        pads: pads.map((pad) => ({
          index: pad.index,
          id: pad.id,
          standard: pad.mapping === 'standard',
          canRumble: canRumble(pad),
        })),
      })
    }

    const config = (): EventConfig => ({
      ...DEFAULT_EVENT_CONFIG,
      deadZone: DEAD_ZONE[store().sensitivity],
    })

    const loop = createPadLoop({
      source: navigator,
      config,
      layoutFor: (id) => store().layouts[id],
      onFrame: (pads) => {
        setupStep(pads)
        syncPads(pads)
      },
      onEvent: (pad, event) => handlePadEvent(pad, event, performance.now()),
      onDisconnect: (pad) => store().padGone(pad.index),
    })

    if (connectedPads(navigator) === null) {
      store().set({ available: false })
      return
    }

    let frame = 0
    const tick = (now: number) => {
      if (document.hidden) {
        frame = 0
        return
      }
      if (!loop.tick(now)) {
        store().set({ available: false, active: false })
        return
      }
      tickHold(now)
      if (store().active) keepFocus()
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    const onVisibility = () => {
      if (document.hidden) return
      loop.clearHeld()
      if (frame === 0) frame = requestAnimationFrame(tick)
    }
    // Using the mouse or keyboard hands the prompts and focus ring back.
    const toOtherInput = () => {
      if (!store().active) return
      delete document.documentElement.dataset.input
      store().set({ active: false, inspect: null, inspectCard: false })
    }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pointerdown', toOtherInput)
    window.addEventListener('keydown', onKeyDown)
    function onKeyDown(e: KeyboardEvent) {
      // The dispatcher's own Escape comes through here, and isn't someone at a keyboard.
      if (e.isTrusted) toOtherInput()
    }
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointerdown', toOtherInput)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return null
}
