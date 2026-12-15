import { rooms } from '../data/rooms'
import { findActiveTrigger } from '../engine/movementEngine'
import type { GameState } from '../types/engine'

export function canExplore(state: Pick<GameState, 'mode' | 'isPaused' | 'toast' | 'sleepPrompt' | 'centerVisit'>): boolean {
  const stage = state.centerVisit?.stage
  return !state.isPaused && state.toast === null && !state.sleepPrompt && (state.mode === 'explore'
    || (state.mode === 'chapter_end' && (stage === 'hall' || stage === 'parking') && state.centerVisit?.receptionLine === null))
}

export function selectActiveTrigger(state: GameState) {
  if (state.mode !== 'explore' || !canExplore(state)) return
  return findActiveTrigger(rooms[state.roomId], state.playerX, state.playerY)
}
