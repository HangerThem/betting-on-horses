import { defaultDiceSkinId, type DiceSkinId } from '@/data/skins/dice'
import { defaultFeltSkinId, type FeltSkinId } from '@/data/skins/felt'
import { defaultTileSkinId, type TileSkinId } from '@/data/skins/tile'
import { defaultTokenSkinId, type TokenSkinId } from '@/data/skins/token'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SkinState {
  felt: FeltSkinId
  setFelt: (felt: FeltSkinId) => void
  dice: DiceSkinId
  setDice: (dice: DiceSkinId) => void
  tile: TileSkinId
  setTile: (tile: TileSkinId) => void
  token: TokenSkinId
  setToken: (token: TokenSkinId) => void
  /** Back to the default look. */
  reset: () => void
}

export const useSkin = create<SkinState>()(
  persist(
    (set) => ({
      felt: defaultFeltSkinId,
      setFelt: (felt) => set({ felt }),
      dice: defaultDiceSkinId,
      setDice: (dice) => set({ dice }),
      tile: defaultTileSkinId,
      setTile: (tile) => set({ tile }),
      token: defaultTokenSkinId,
      setToken: (token) => set({ token }),
      reset: () =>
        set({
          felt: defaultFeltSkinId,
          dice: defaultDiceSkinId,
          tile: defaultTileSkinId,
          token: defaultTokenSkinId,
        }),
    }),
    { name: 'skin' },
  ),
)
