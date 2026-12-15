import type { GameProgress } from '../types/engine'

export const initialProgress: GameProgress = {
  mode: 'title', dialogNodeId: null, roomId: 'dinner', playerX: 50, playerY: 0, deskLampOn: true, bedsideLampOn: true, curtainsClosed: false, checkpoint: null, centerVisit: null,
}

export const initialControls = {
  loadVersion: 0,
  isPaused: false,
  facing: 'right',
  isMoving: false,
  sleepPrompt: false,
} as const
