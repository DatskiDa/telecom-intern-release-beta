import { audioManager, clampVolume } from '../../engine/audioManager'
import type { GameSlice } from '../gameSlice'

export const audioActions: GameSlice<'toggleMute' | 'setMusicVolume' | 'setSfxVolume' | 'nextMusicTrack'> = (set, get) => ({
  toggleMute() {
    set((state) => ({ audioSettings: { ...state.audioSettings, muted: !state.audioSettings.muted } }))
  },

  setMusicVolume(value) {
    const current = get().audioSettings
    const musicVolume = clampVolume(value, current.musicVolume)
    if (musicVolume !== current.musicVolume) set({ audioSettings: { ...current, musicVolume } })
  },

  setSfxVolume(value) {
    const current = get().audioSettings
    const sfxVolume = clampVolume(value, current.sfxVolume)
    if (sfxVolume !== current.sfxVolume) set({ audioSettings: { ...current, sfxVolume } })
  },

  nextMusicTrack() {
    void audioManager.nextTrack()
  },
})
