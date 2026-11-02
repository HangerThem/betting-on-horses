import { create } from 'zustand'

interface MenuState {
  /** The game menu is open: bots wait behind it. */
  open: boolean
  setOpen: (open: boolean) => void
}

export const useMenu = create<MenuState>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
