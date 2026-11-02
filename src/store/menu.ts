import { create } from 'zustand'

interface MenuState {
  /** The game menu is open: bots wait behind it. */
  open: boolean
  setOpen: (open: boolean) => void
  /** The table style sheet is open: bots wait for this too. */
  styleOpen: boolean
  setStyleOpen: (styleOpen: boolean) => void
}

export const useMenu = create<MenuState>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
  styleOpen: false,
  setStyleOpen: (styleOpen) => set({ styleOpen }),
}))
