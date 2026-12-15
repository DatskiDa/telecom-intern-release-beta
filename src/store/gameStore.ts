import { antennaPreview } from '../data/antennaPreview'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { persist } from 'zustand/middleware'
import type { StateStorage } from 'zustand/middleware'
import { defaultAudioSettings } from '../engine/audioManager'
import type { GameState } from '../types/engine'
import { initialControls, initialProgress } from './initialState'
import { gamePersistence } from './persistence'
import { audioActions } from './slices/audio'
import { explorationActions } from './slices/exploration'
import { interfaceActions } from './slices/interface'
import { sessionActions } from './slices/session'
import { storyActions } from './slices/story'

export { saveKey } from './persistence'
export { canExplore, selectActiveTrigger } from './selectors'

export function createGameStore(getStorage: () => StateStorage = () => {
  const storage = window.localStorage
  if (!storage) throw new Error('localStorage is unavailable')
  return storage
}) {
  return createStore<GameState>()(persist((...args) => ({
    ...initialProgress,
    ...initialControls,
    ...sessionActions(...args),
    ...storyActions(...args),
    ...explorationActions(...args),
    ...interfaceActions(...args),
    ...audioActions(...args),
    audioSettings: defaultAudioSettings,
    saveSlots: {},
    activeSaveSlot: null,
    toast: null,
  }), gamePersistence(getStorage)))
}

// The isolated Monday never hydrates or writes the player's slots.
export const gameStore = createGameStore(antennaPreview
  ? () => ({ getItem: () => null, setItem: () => {}, removeItem: () => {} })
  : undefined)

export function useGameStore<T>(selector: (state: GameState) => T): T {
  return useStore(gameStore, selector)
}
