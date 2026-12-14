import { isCompletedVisit } from './internshipEnding'
import type { GameProgress, SaveSlot, SaveSlotId, SaveSlots } from '../types/engine'

export const saveSlotIds: readonly SaveSlotId[] = ['slot_1', 'slot_2', 'slot_3']

export function snapshotProgress({
  mode, dialogNodeId, roomId, playerX, playerY, deskLampOn, bedsideLampOn, curtainsClosed, checkpoint, centerVisit,
}: GameProgress): GameProgress {
  const snapshot = { roomId, playerX, playerY, deskLampOn, bedsideLampOn, curtainsClosed, checkpoint, centerVisit: centerVisit && isCompletedVisit(centerVisit)
    ? { ...centerVisit, meetingStep: 'workCompleted' as const } : centerVisit ?? null }
  if (mode === 'vn_dialog') return { ...snapshot, mode, dialogNodeId }
  return { ...snapshot, mode, dialogNodeId: null }
}

export function restoreSaveSlots(
  value: unknown,
  restoreProgress: (progress: unknown) => GameProgress | undefined,
): SaveSlots {
  if (typeof value !== 'object' || value === null) return {}
  const entries = value as Partial<Record<SaveSlotId, Partial<SaveSlot>>>
  const slots: Partial<Record<SaveSlotId, SaveSlot>> = {}
  for (const id of saveSlotIds) {
    const entry = entries[id]
    const savedAt = entry?.savedAt
    if (typeof savedAt !== 'number' || !Number.isFinite(new Date(savedAt).getTime())) continue
    const progress = restoreProgress(entry?.progress)
    if (progress && progress.mode !== 'title') slots[id] = { savedAt, progress }
  }
  return slots
}

export function latestSaveSlotId(slots: SaveSlots): SaveSlotId | undefined {
  let latest: SaveSlotId | undefined
  let latestTime = -Infinity
  for (const id of saveSlotIds) {
    const slot = slots[id]
    if (slot && slot.savedAt > latestTime) {
      latest = id
      latestTime = slot.savedAt
    }
  }
  return latest
}
