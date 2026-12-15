import { usesFirstBranchChronology } from '../data/callsCase'
import { farewellBeats, isEndingStep } from '../data/internshipEnding'
import { isCompletedVisit } from '../engine/internshipEnding'
import { initialProgress } from './initialState'
import { isSundayStep } from '../data/sundayEvening'
import { meetingQuestions } from '../data/meetingForm'
import type { MeetingAnswers } from '../types/engine'
import { restoreMeetingStep } from '../data/meeting'
import { centerFloor, centerSpawn } from '../engine/centerVisit'
import { createJSONStorage } from 'zustand/middleware'
import type { PersistOptions, PersistStorage, StateStorage } from 'zustand/middleware'
import { prologueGraph } from '../data/prologueGraph'
import { rooms } from '../data/rooms'
import { clampVolume, defaultAudioSettings } from '../engine/audioManager'
import { getDialogNode } from '../engine/dialogEngine'
import { clampPlayerX, clampPlayerY, movePlayerInRoom } from '../engine/movementEngine'
import { restoreSaveSlots, saveSlotIds, snapshotProgress } from '../engine/saveSystem'
import type { AudioSettings, CenterVisit, GameProgress, GameState, SaveSlotId, SaveSlots } from '../types/engine'

type SavedAudioSettings = Omit<AudioSettings, 'currentTrackIndex'>
type SavedProgress = GameProgress & {
  readonly audioSettings: SavedAudioSettings
  readonly saveSlots: SaveSlots
  readonly activeSaveSlot: SaveSlotId | null
}

const transientStorage: PersistStorage<SavedProgress> = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
}

export const saveKey = 'telecom-intern-progress'

function restoreCenterVisit(value: unknown): CenterVisit | null {
  if (typeof value !== 'object' || value === null) return null
  const { stage, knowsOffice, receptionLine, meetingStep, meetingAnswers, workDay, developerWorkCase, incident, farewellSeen, farewellBeat } = value as Partial<CenterVisit>
  if (stage !== 'weekend' && stage !== 'drive' && stage !== 'parking' && stage !== 'hall' && stage !== 'meeting') return null
  const known = knowsOffice === true || stage === 'meeting'
  const line = stage === 'hall' ? (known && receptionLine === 'repeat' ? 'repeat'
    : !known && (receptionLine === 0 || receptionLine === 1) ? receptionLine : null) : null
  if (stage !== 'meeting') return { stage, knowsOffice: known, receptionLine: line }
  const answers: MeetingAnswers = {}
  for (const { id } of meetingQuestions) {
    const answer = meetingAnswers?.[id]
    if (answer === 0 || answer === 1) answers[id] = answer
  }
  let step = restoreMeetingStep(meetingStep)
  if (workDay === 3 && (step === 'workEnding'
    || ((step === 'workWalkToDad' || step === 'workGoHome' || step === 'workHomeFade') && farewellSeen !== true))) step = 'workFarewell'
  if (workDay !== 3 && (isEndingStep(step) || step === 'workEnding')) step = 'workGoHome'
  if (step === 'workFinalFade') step = 'workCompleted'
  const submitted = step === 'sundayTitle' || isSundayStep(step)
  const visit: CenterVisit = {
    stage, knowsOffice: known, receptionLine: line, meetingAnswers: answers,
    ...(farewellSeen === true ? { farewellSeen: true as const } : {}),
    ...(step === 'workFarewell' && typeof farewellBeat === 'number' && Number.isInteger(farewellBeat)
      && farewellBeat >= 0 && farewellBeat < farewellBeats.length ? { farewellBeat } : {}),
    incident: developerWorkCase === 6 || developerWorkCase === 8 ? (incident === 'B' ? 'B' : 'A') : undefined,
    developerWorkCase: developerWorkCase === 2 || developerWorkCase === 4 || developerWorkCase === 5 || developerWorkCase === 6 || developerWorkCase === 7 || developerWorkCase === 8 || developerWorkCase === 10 ? developerWorkCase : undefined,
    workDay: workDay === 2 || workDay === 3 ? workDay : 1,
    meetingStep: submitted && !meetingQuestions.every(({ id }) => answers[id] !== undefined) ? 'form' : step,
  }
  if (!usesFirstBranchChronology(visit)) return visit
  const day = visit.workDay ?? 1
  const legacyAfterTask = step === 'workWalkToDad' || step === 'workGoHome' || step === 'workHomeFade'
  if (legacyAfterTask && day === 1) return { ...visit, workDay: 2, meetingStep: 'tuesdayTitle' }
  if (legacyAfterTask && day === 2) return { ...visit, meetingStep: 'tuesdayAnswer' }
  const legacyOfficeRecount = step === 'mondayOfficeSkip' || step === 'mondayOfficeEvening'
    || step === 'mondayDadQuestion' || step === 'mondayDadAnswer' || step === 'mondayMemoryFade'
  if (day === 1 && legacyOfficeRecount) return { ...visit, meetingStep: 'mondayLobby' }
  const legacyRepeat = step === 'workNight' || step === 'workMorningTitle'
    || step === 'mondayWake' || step === 'mondayUp' || step === 'mondayReady'
    || step === 'mondayOfficeArrival' || step === 'mondayOfficeEntering' || legacyOfficeRecount
  if (day !== 1 && legacyRepeat) return { ...visit, meetingStep: day === 2 ? 'tuesdayTitle' : 'wednesdayTitle' }
  return visit
}

function restoreProgress(value: unknown): GameProgress | undefined {
  if (typeof value !== 'object' || value === null) return
  const { mode, dialogNodeId, roomId, playerX, playerY, deskLampOn, bedsideLampOn, curtainsClosed, checkpoint: savedCheckpoint } = value as Partial<GameProgress>
  const savedMode = (value as { mode?: unknown }).mode
  if (roomId !== 'dinner' && roomId !== 'hallway' && roomId !== 'bedroom') return
  if (typeof playerX !== 'number' || !Number.isFinite(playerX)) return

  const centerVisit = mode === 'chapter_end' ? restoreCenterVisit((value as Partial<GameProgress>).centerVisit) : null
  const centerRoom = centerFloor(centerVisit?.stage)
  const room = centerRoom ?? rooms[roomId]
  const depth = centerVisit?.stage === 'parking' ? centerSpawn.parking.playerY
    : typeof playerY === 'number' && Number.isFinite(playerY) ? playerY : 0
  const position = mode === 'explore' || centerRoom ? movePlayerInRoom(room, playerX, depth)
    : { playerX: clampPlayerX(playerX, room.bounds), playerY: clampPlayerY(depth, room.maxDepth) }
  const location = { roomId, ...position, centerVisit, deskLampOn: deskLampOn !== false, bedsideLampOn: bedsideLampOn !== false, curtainsClosed: curtainsClosed === true, checkpoint: mode === 'chapter_end' ? (savedCheckpoint === 'returned_home' ? savedCheckpoint : 'prologue_01_done' as const) : null }
  if (savedMode === 'vn_thought' && (dialogNodeId === 'bedtime-thought' || dialogNodeId === 'bedtime-thought-2' || dialogNodeId === 'bedtime-thought-3')) {
    return { ...location, mode: 'chapter_end', dialogNodeId: null, checkpoint: 'prologue_01_done' }
  }
  if (mode === 'vn_dialog') {
    if (typeof dialogNodeId !== 'string') return
    const node = getDialogNode(prologueGraph, dialogNodeId)
    if (!node || node.isThought) return
    return { ...location, mode, dialogNodeId }
  }

  if ((mode === 'title' || mode === 'explore' || mode === 'fade_out' || mode === 'chapter_end') && dialogNodeId === null) {
    return { ...location, mode, dialogNodeId }
  }
}

function restoreAudioSettings(value: unknown): AudioSettings {
  if (typeof value !== 'object' || value === null) return defaultAudioSettings
  const audio = (value as Partial<SavedProgress>).audioSettings
  return {
    ...defaultAudioSettings,
    muted: audio?.muted === true,
    musicVolume: clampVolume(audio?.musicVolume, defaultAudioSettings.musicVolume),
    sfxVolume: clampVolume(audio?.sfxVolume, defaultAudioSettings.sfxVolume),
  }
}

export function gamePersistence(getStorage: () => StateStorage): PersistOptions<GameState, SavedProgress> {
  return {
    name: saveKey,
    storage: createJSONStorage<SavedProgress>(getStorage) ?? transientStorage,
    partialize: (state) => {
      const { muted, musicVolume, sfxVolume } = state.audioSettings
      return {
        ...snapshotProgress(state),
        audioSettings: { muted, musicVolume, sfxVolume },
        saveSlots: state.saveSlots,
        activeSaveSlot: state.activeSaveSlot,
      }
    },
    merge: (saved, current) => {
      const value = typeof saved === 'object' && saved !== null ? saved as Partial<SavedProgress> : undefined
      const restored = restoreProgress(saved)
      const progress = isCompletedVisit(restored?.centerVisit) ? initialProgress : restored
      const saveSlots = restoreSaveSlots(value?.saveSlots, restoreProgress)
      const activeSaveSlot = value?.activeSaveSlot
      return {
        ...current,
        ...progress,
        audioSettings: restoreAudioSettings(saved),
        saveSlots,
        activeSaveSlot: progress && progress.mode !== 'title' && activeSaveSlot
          && saveSlotIds.includes(activeSaveSlot) && saveSlots[activeSaveSlot] ? activeSaveSlot : null,
      }
    },
  }
}
