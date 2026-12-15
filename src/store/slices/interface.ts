import type { GameSlice } from '../gameSlice'

export const interfaceActions: GameSlice<'togglePause'> = (set) => ({
  togglePause() {
    set((state) => ({ isPaused: !state.isPaused, isMoving: false }))
  },

})
