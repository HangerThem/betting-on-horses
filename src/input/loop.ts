import {
  DEFAULT_EVENT_CONFIG,
  emptyMemory,
  ignoreUntilReleased,
  stepPad,
  type EventConfig,
  type PadEvent,
  type PadMemory,
} from './events'
import { connectedPads, readPad, type ButtonLayout, type PadFrame, type PadSource } from './pad'

/** Every browser's limit, as Chrome and Edge stop at 4. */
export const MAX_PADS = 4

export type PadInfo = { index: number; id: string; standard: boolean }

export type PadLoopOptions = {
  source: PadSource
  config?: () => EventConfig
  layoutFor?: (id: string) => ButtonLayout | undefined
  onEvent: (pad: PadInfo, event: PadEvent) => void
  onConnect?: (pad: PadInfo) => void
  onDisconnect?: (pad: PadInfo) => void
  /** Every connected pad, every frame, for whatever needs the raw buttons. */
  onFrame?: (pads: readonly Gamepad[]) => void
}

/** One poll of the browser per `tick`. Never keeps a Gamepad between frames. */
export function createPadLoop(options: PadLoopOptions) {
  const known = new Map<number, { info: PadInfo; memory: PadMemory; frame: PadFrame }>()

  return {
    /** False when the browser won't let us read controllers at all. */
    tick(now: number): boolean {
      const pads = connectedPads(options.source)
      if (!pads) return false
      const live = pads.slice(0, MAX_PADS)
      options.onFrame?.(live)

      for (const [index, entry] of known) {
        // A slot gets reused, so a different id in it is a different controller.
        const still = live.find((pad) => pad.index === index)
        if (!still || still.id !== entry.info.id) {
          known.delete(index)
          options.onDisconnect?.(entry.info)
        }
      }

      for (const pad of live) {
        const frame = readPad(pad, options.layoutFor?.(pad.id))
        let entry = known.get(pad.index)
        if (!entry) {
          const info = { index: pad.index, id: pad.id, standard: frame.standard }
          entry = { info, memory: emptyMemory(), frame }
          known.set(pad.index, entry)
          options.onConnect?.(info)
        }
        const step = stepPad(entry.memory, frame, now, options.config?.() ?? DEFAULT_EVENT_CONFIG)
        entry.memory = step.memory
        entry.frame = frame
        for (const event of step.events) options.onEvent(entry.info, event)
      }
      return true
    },
    /** After the tab was hidden: whatever is still held doesn't count until it's let go. */
    clearHeld() {
      for (const entry of known.values()) entry.memory = ignoreUntilReleased(entry.frame)
    },
  }
}
