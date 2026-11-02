import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { PlayerId } from '@/game/gameState'
import {
  DEFAULT_BINDINGS,
  rebind,
  recordSetup,
  setupDone,
  startSetup,
  type BindableAction,
  type Bindings,
  type SetupProgress,
} from '@/input/bindings'
import type { PromptStyle } from '@/input/glyphs'
import type { ButtonLayout, PadButton } from '@/input/pad'
import {
  defaultMode,
  nextOpenSeat,
  releasePad,
  type ControllerMode,
  type Seats,
} from '@/input/seats'
import type { SpaceId } from '@/data/spaces'

export type Sensitivity = 'low' | 'medium' | 'high'

export const DEAD_ZONE: Record<Sensitivity, number> = { low: 0.7, medium: 0.5, high: 0.3 }

export type ConnectedPad = { index: number; id: string; standard: boolean; canRumble: boolean }

export type Notice = { key: number; kind: 'disconnected'; playerId: PlayerId }

const DEFAULT_SETTINGS = {
  /** Null until someone chooses: it then follows how many controllers are connected. */
  mode: null as ControllerMode | null,
  prompts: 'auto' as PromptStyle,
  rumble: true,
  swapConfirm: false,
  holdToConfirm: true,
  sensitivity: 'medium' as Sensitivity,
  bindings: DEFAULT_BINDINGS,
}

interface ControllersState {
  // Saved on this device.
  mode: ControllerMode | null
  prompts: PromptStyle
  rumble: boolean
  swapConfirm: boolean
  holdToConfirm: boolean
  sensitivity: Sensitivity
  bindings: Bindings
  /** Button setups for controllers with no standard mapping, by the name they report. */
  layouts: Record<string, ButtonLayout>
  seats: Seats

  // This page only.
  /** False when the browser won't let us read controllers at all: all their UI stays hidden. */
  available: boolean
  pads: ConnectedPad[]
  /** A controller was the last thing used: its prompts show and its focus ring is on. */
  active: boolean
  lastPadId: string | null
  lastPadIndex: number | null
  /** What's held on the last used controller, to light up the diagram. */
  held: PadButton[]
  lobbySeats: PlayerId[]
  capturing: BindableAction | null
  setup: SetupProgress | null
  menuOpen: boolean
  settingsOpen: boolean
  logOpen: boolean
  styleOpen: boolean
  inspect: SpaceId | null
  inspectCard: boolean
  notice: Notice | null

  set: (patch: Partial<ControllersState>) => void
  resetSettings: () => void
  capture: (button: PadButton) => void
  beginSetup: (id: string) => void
  recordSetupButton: (rawIndex: number) => void
  join: (pad: number) => void
  leave: (pad: number) => void
  claim: (playerId: PlayerId, pad: number) => void
  padGone: (pad: number) => void
  setLobbySeats: (ids: PlayerId[]) => void
}

export const useControllers = create<ControllersState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_SETTINGS,
      layouts: {},
      seats: {},
      available: true,
      pads: [],
      active: false,
      lastPadId: null,
      lastPadIndex: null,
      held: [],
      lobbySeats: [],
      capturing: null,
      setup: null,
      menuOpen: false,
      settingsOpen: false,
      logOpen: false,
      styleOpen: false,
      inspect: null,
      inspectCard: false,
      notice: null,

      set: (patch) => set(patch),
      resetSettings: () => set({ ...DEFAULT_SETTINGS, mode: get().mode, capturing: null }),
      capture: (button) => {
        const { capturing, bindings } = get()
        if (!capturing) return
        const next = rebind(bindings, capturing, button)
        if (next) set({ bindings: next, capturing: null })
      },
      beginSetup: (id) => set({ setup: startSetup(id) }),
      recordSetupButton: (rawIndex) => {
        const { setup, layouts } = get()
        if (!setup) return
        const next = recordSetup(setup, rawIndex)
        if (setupDone(next)) set({ setup: null, layouts: { ...layouts, [next.id]: next.layout } })
        else set({ setup: next })
      },
      join: (pad) => {
        const { seats, lobbySeats } = get()
        const seat = nextOpenSeat(pad, seats, lobbySeats)
        if (seat) set({ seats: { ...seats, [seat]: pad } })
      },
      leave: (pad) => {
        const { seats } = get()
        set({
          seats: Object.fromEntries(Object.entries(seats).filter(([, holder]) => holder !== pad)),
        })
      },
      claim: (playerId, pad) => set({ seats: { ...get().seats, [playerId]: pad } }),
      padGone: (pad) => {
        const { seats, notice, lobbySeats } = get()
        const playerId = Object.keys(seats).find((id) => seats[id] === pad)
        const pads = get().pads.filter((other) => other.index !== pad)
        if (!playerId) return set({ pads })
        // In the lobby there's nothing to hold on to; in a game the seat waits for it.
        if (lobbySeats.length > 0) return get().leave(pad)
        set({
          pads,
          seats: releasePad(seats, pad),
          notice: { key: (notice?.key ?? 0) + 1, kind: 'disconnected', playerId },
        })
      },
      setLobbySeats: (ids) => {
        const { seats, lobbySeats } = get()
        if (ids.join() === lobbySeats.join()) return
        // Only those seated now carry over; a seat waiting from an earlier game has no one coming.
        set({
          lobbySeats: ids,
          seats: Object.fromEntries(
            Object.entries(seats).filter(([id, holder]) => ids.includes(id) && holder !== null),
          ),
        })
      },
    }),
    {
      name: 'controllers',
      partialize: (s) => ({
        mode: s.mode,
        prompts: s.prompts,
        rumble: s.rumble,
        swapConfirm: s.swapConfirm,
        holdToConfirm: s.holdToConfirm,
        sensitivity: s.sensitivity,
        bindings: s.bindings,
        layouts: s.layouts,
        // Slots don't survive a reload: each seat will ask for its controller again.
        seats: Object.fromEntries(Object.keys(s.seats).map((id) => [id, null])) as Seats,
      }),
    },
  ),
)

export const effectiveMode = (s: Pick<ControllersState, 'mode' | 'pads'>): ControllerMode =>
  s.mode ?? defaultMode(s.pads.length)
