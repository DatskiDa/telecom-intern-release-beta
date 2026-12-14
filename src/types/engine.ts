import type { SundayStep } from '../data/sundayEvening'
import type { AmbientScene, MusicMood, SfxName } from '../engine/soundSynth'
export type GameMode = 'title' | 'vn_dialog' | 'explore' | 'fade_out' | 'chapter_end'
export type CharacterId = 'hero' | 'mom' | 'dad' | 'grandma' | 'grandpa' | 'aunt' | 'cousin' | 'narrator'
export type Facing = 'left' | 'right' | 'up' | 'down'
export type BackpackPlacement = 'worn' | 'ground'

export interface HeroWalkAnimation {
  readonly frames: readonly [string, string, string, string]
  readonly frameDurationMs: number
  readonly reducedMotionFrame: 0 | 1 | 2 | 3
}

export type RoomId = 'dinner' | 'hallway' | 'bedroom'

export interface Character {
  readonly name: string
}

export interface DialogChoice {
  readonly id: string
  readonly text: string
  readonly nextId: string
}

interface DialogLine {
  readonly speaker: CharacterId
  readonly text: string
  readonly isThought?: true
}

export type DialogNode = DialogLine & (
  | { readonly nextId: string; readonly choices?: never; readonly onCompleteMode?: never }
  | { readonly nextId?: never; readonly choices: readonly [DialogChoice, ...DialogChoice[]]; readonly onCompleteMode?: never }
  | { readonly nextId?: never; readonly choices?: never; readonly onCompleteMode: 'explore' | 'chapter_end' }
)

export type DialogGraph = Readonly<Partial<Record<string, DialogNode>>>

export type DialogStep =
  | { readonly kind: 'blocked' }
  | { readonly kind: 'advance'; readonly nodeId: string }
  | { readonly kind: 'complete'; readonly mode: 'explore' | 'chapter_end' }

export interface Bounds {
  readonly minX: number
  readonly maxX: number
}

interface TriggerPosition {
  readonly id: string
  readonly x: number
  readonly radius: number
  readonly minDepth?: number
}

export interface RoomExit {
  readonly targetRoomId: RoomId
  readonly targetSpawnX: number
}

export type Trigger = TriggerPosition & (
  | ({ readonly type: 'door' } & RoomExit)
  | { readonly type: 'toast'; readonly text: string }
  | { readonly type: 'desk_lamp' | 'bedside_lamp' | 'bathroom' }
  | { readonly type: 'curtains' }
  | { readonly type: 'sleep' }
)

export interface Room {
  readonly bounds: Bounds
  readonly triggers: readonly Trigger[]
  readonly maxDepth?: number
  readonly floorObstacles?: readonly (Bounds & { readonly minY: number; readonly maxY: number })[]
}

interface PlayerLocation {
  readonly roomId: RoomId
  readonly playerX: number
  readonly playerY: number
}

export type MeetingStep = 'title' | 'auditorium' | 'form' | 'sundayTitle' | SundayStep | number

export type MeetingQuestionId = 'work' | 'interest' | 'pace'
export type MeetingAnswers = Partial<Record<MeetingQuestionId, 0 | 1>>

export interface CenterVisit {
  readonly farewellBeat?: number
  readonly farewellSeen?: true
  readonly incident?: 'A' | 'B' | undefined
  readonly developerWorkCase?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | undefined
  readonly workDay?: 1 | 2 | 3
  readonly meetingAnswers?: MeetingAnswers
  readonly meetingStep?: MeetingStep
  readonly stage: 'weekend' | 'drive' | 'parking' | 'hall' | 'meeting'
  readonly knowsOffice: boolean
  readonly receptionLine: 0 | 1 | 'repeat' | null
}

export type GameProgress = PlayerLocation & { readonly deskLampOn: boolean; readonly bedsideLampOn: boolean; readonly curtainsClosed: boolean; readonly checkpoint: 'prologue_01_done' | 'returned_home' | null; readonly centerVisit?: CenterVisit | null } & (
  | { readonly mode: 'title' | 'explore' | 'fade_out' | 'chapter_end'; readonly dialogNodeId: null }
  | { readonly mode: 'vn_dialog'; readonly dialogNodeId: string }
)

export type SaveSlotId = 'slot_1' | 'slot_2' | 'slot_3'

export interface SaveSlot {
  readonly savedAt: number
  readonly progress: GameProgress
}

export type SaveSlots = Readonly<Partial<Record<SaveSlotId, SaveSlot>>>

export interface AudioSettings {
  readonly muted: boolean
  readonly musicVolume: number
  readonly sfxVolume: number
  readonly currentTrackIndex: number
}

export interface GameEvents {
  DIALOG_REVEAL_STARTED: undefined
  DIALOG_REVEAL_STOPPED: undefined
  OFFICE_HANDLE_TRIED: undefined
  SFX_PLAY: { readonly name: SfxName }
  AMBIENT_CHANGED: { readonly scene: AmbientScene }
  MUSIC_MOOD_CHANGED: { readonly mood: MusicMood }
  ROOM_CHANGED: {
    readonly previousRoomId: RoomId
    readonly roomId: RoomId
    readonly playerX: number
  }
}

export interface GameActions {
  toggleMute(): void
  setMusicVolume(value: number): void
  setSfxVolume(value: number): void
  nextMusicTrack(): void
  togglePause(): void
  interactWithCurrentTrigger(): void
  setMovementDirection(direction: Facing | null): void
  startGame(): void
  startNewGame(): void
  returnToTitle(): void
  saveGameSlot(id: SaveSlotId): void
  loadGameSlot(id: SaveSlotId): void
  deleteGameSlot(id: SaveSlotId): void
  resetGame(): void
  stepDialog(choiceId?: string): void
  movePlayer(deltaX: number, deltaY?: number): void
  interact(): void
  dismissToast(): void
  closeSleepPrompt(): void
  confirmSleep(): void
  finishFade(): void
  reachHomeCheckpoint(): void
  chooseMeetingAnswer(question: MeetingQuestionId, answer: 0 | 1): void
  submitMeetingForm(): void
  finishFiberCase(visit: CenterVisit): void
  finishOverloadCase(visit: CenterVisit): void
  finishCallsCase(visit: CenterVisit): void
  finishWorkMorning(): void
  advanceMeeting(expected: MeetingStep, visit?: CenterVisit): void
  advanceEnding(visit: CenterVisit): void
  startCenterVisit(stage?: CenterVisit['stage']): void
  advanceCenterTransition(): void
  interactAtCenter(): void
  advanceReceptionDialogue(): void
}

export type GameState = GameProgress & GameActions & {
  readonly loadVersion: number
  readonly saveSlots: SaveSlots
  readonly activeSaveSlot: SaveSlotId | null
  readonly audioSettings: AudioSettings
  readonly sleepPrompt: boolean
  readonly toast: string | null
  readonly isPaused: boolean
  readonly facing: Facing
  readonly isMoving: boolean
}

export type CallsRoute = 'А' | 'Б' | 'В' | 'Г' | 'Д' | 'Е'
export type CallsCommand = 'ПРОВЕРИТЬ' | 'НАГРУЗКА' | 'ПРЕДЕЛ' | 'ДОБАВИТЬ' | 'УБРАТЬ'

export interface CallsLineState {
  added: number
  checked: boolean
  loadKnown: boolean
  limitKnown: boolean
  journal: { request: string; response: string; error: boolean }[]
}

export type CallsState = Record<CallsRoute, CallsLineState>

export type FiberPoint = { x: number; y: number }
export type FiberCommand = 'ПОДКЛЮЧИТЬСЯ' | 'АРХИВНЫЙ ЗАМЕР' | 'ДИАГНОСТИКА'
export type FiberState = {
  connected: boolean
  archive: boolean
  diagnosis: boolean
  journal: { command: FiberCommand; response: string }[]
  points: FiberPoint[]
  marker: FiberPoint | null
  attempts: number
  result: 'miss' | 'exhausted' | 'success' | null
}

export type OverloadReserve = 'a' | 'b' | 'c'
export type OverloadChannel = 'main' | OverloadReserve
export type OverloadLoads = Readonly<Record<OverloadChannel, number>>
export type OverloadPhase = 'office-reveal' | 'office' | 'mentor-fade' | 'solo' | 'monitor-fade' | 'watch' | 'alarm' | 'call-fade' | 'call-solo' | 'arrival-fade' | 'briefing' | 'settling' | 'manage' | 'success' | 'review' | 'watch-again' | 'debrief' | 'exit'
