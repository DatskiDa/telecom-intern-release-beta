import { isCompletedVisit } from '../../engine/internshipEnding'
import { dinnerStartId } from '../../data/prologueGraph'
import { saveSlotIds, snapshotProgress } from '../../engine/saveSystem'
import { initialControls, initialProgress } from '../initialState'
import type { GameSlice } from '../gameSlice'

export const sessionActions: GameSlice<'startGame' | 'startNewGame' | 'resetGame' | 'returnToTitle' | 'saveGameSlot' | 'loadGameSlot' | 'deleteGameSlot'> = (set, get) => ({
  startGame() {
    if (get().mode === 'title') get().startNewGame()
  },

  startNewGame() {
    set({
      ...initialProgress, ...initialControls,
      mode: 'vn_dialog', dialogNodeId: dinnerStartId, toast: null, activeSaveSlot: null,
    })
  },

  resetGame() {
    set({ ...initialProgress, ...initialControls, toast: null, activeSaveSlot: null })
  },

  returnToTitle() {
    const state = get()
    if (state.mode === 'title') return
    const id = isCompletedVisit(state.centerVisit) ? undefined
      : state.activeSaveSlot ?? saveSlotIds.find((slot) => !state.saveSlots[slot])
    const saveSlots = id
      ? { ...state.saveSlots, [id]: { savedAt: Date.now(), progress: snapshotProgress(state) } }
      : state.saveSlots
    set({
      ...initialControls, mode: 'title', dialogNodeId: null, centerVisit: null, toast: null, activeSaveSlot: null, saveSlots,
    })
  },

  saveGameSlot(id) {
    const state = get()
    if (state.mode === 'title' || !saveSlotIds.includes(id)) return
    const slot = { savedAt: Date.now(), progress: snapshotProgress(state) }
    set({ saveSlots: { ...state.saveSlots, [id]: slot }, activeSaveSlot: id })
  },

  loadGameSlot(id) {
    if (!saveSlotIds.includes(id)) return
    const slot = get().saveSlots[id]
    if (!slot) return
    if (isCompletedVisit(slot.progress.centerVisit)) {
      set({ ...initialProgress, ...initialControls, loadVersion: get().loadVersion + 1, toast: null, activeSaveSlot: null })
      return
    }
    set({ ...slot.progress, ...initialControls, loadVersion: get().loadVersion + 1, centerVisit: slot.progress.centerVisit ? { ...slot.progress.centerVisit } : null, toast: null, activeSaveSlot: id })
  },

  deleteGameSlot(id) {
    if (!saveSlotIds.includes(id)) return
    const state = get()
    if (!state.saveSlots[id]) return
    const nextSlots = { ...state.saveSlots }
    delete nextSlots[id]
    set({
      saveSlots: nextSlots,
      activeSaveSlot: state.activeSaveSlot === id ? null : state.activeSaveSlot,
    })
  },
})
