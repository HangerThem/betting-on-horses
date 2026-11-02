import { create } from 'zustand'

export type DiceStatus = 'idle' | 'rolling' | 'settled'

export interface Throw {
  // Face each die must land on, decided by the game engine before the throw.
  values: number[]
  // Seeds the throw's motion, so the same roll animates the same way on every client.
  seed: number
}

interface DiceState {
  status: DiceStatus
  // Number of dice in the current (or next) roll.
  count: number
  // What the current roll will land on. Set as the throw starts; not shown before it settles.
  target: Throw | null
  // Top face of each die. Empty until the roll settles.
  results: number[]
  // Incremented on every roll so the scene knows to throw again.
  rollId: number
  // The throw is over and the dice have moved to rest under the title, while the token moves.
  parked: boolean
  roll: (target: Throw) => void
  settle: () => void
  dismiss: () => void
  unpark: () => void
}

export const useDice = create<DiceState>()((set, get) => ({
  status: 'idle',
  count: 1,
  target: null,
  results: [],
  rollId: 0,
  parked: false,
  roll: (target) => {
    if (get().status === 'rolling' || target.values.length === 0) return
    set((s) => ({
      status: 'rolling',
      count: target.values.length,
      target,
      results: [],
      rollId: s.rollId + 1,
      parked: false,
    }))
  },
  settle: () => set((s) => ({ status: 'settled', results: s.target?.values ?? [] })),
  dismiss: () => set({ status: 'idle', parked: true }),
  unpark: () => set({ parked: false }),
}))

export const diceTotal = (results: number[]) => results.reduce((sum, value) => sum + value, 0)
