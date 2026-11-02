import { create } from 'zustand'
import type { SpaceId } from '@/data/spaces'

export type AnytimeSheet = 'trade' | 'stable' | 'mortgages'

interface MenuState {
  /** The game menu is open: bots wait behind it. */
  open: boolean
  setOpen: (open: boolean) => void
  /** The table style sheet is open: bots wait for this too. */
  styleOpen: boolean
  setStyleOpen: (styleOpen: boolean) => void
  /** Which of the player's own sheets is open, from the rail or the phone's bottom bar. */
  anytime: AnytimeSheet | null
  setAnytime: (anytime: AnytimeSheet | null) => void
  /** On a phone, a moment that the board's centre would show goes in a sheet under the board. */
  stage: { open: boolean; spaceId: SpaceId | null }
  setStage: (open: boolean, spaceId: SpaceId | null) => void
  /** Where that sheet is, while the phone layout is showing. */
  stageElement: HTMLElement | null
  setStageElement: (stageElement: HTMLElement | null) => void
}

export const useMenu = create<MenuState>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
  styleOpen: false,
  setStyleOpen: (styleOpen) => set({ styleOpen }),
  anytime: null,
  setAnytime: (anytime) => set({ anytime }),
  stage: { open: false, spaceId: null },
  setStage: (open, spaceId) => set({ stage: { open, spaceId } }),
  stageElement: null,
  setStageElement: (stageElement) => set({ stageElement }),
}))
