import { farewellBeats, isEndingStep } from '../../data/internshipEnding'
import { afterWorkTask } from '../../engine/internshipEnding'
import { saveSlotIds, snapshotProgress } from '../../engine/saveSystem'
import { firstBranchNextStep, isSundayStep, sundaySteps } from '../../data/sundayEvening'
import { currentWorkCase, usesFirstBranchChronology } from '../../data/callsCase'
import { meetingQuestions } from '../../data/meetingForm'
import { meetingLines } from '../../data/meeting'
import { centerInteraction, centerSpawn } from '../../engine/centerVisit'
import { eventBus } from '../../engine/eventBus'
import { prologueGraph } from '../../data/prologueGraph'
import { morningRoutes } from '../../data/morningRoute'
import { dinnerStandUpX } from '../../data/rooms'
import { resolveDialogStep } from '../../engine/dialogEngine'
import type { GameSlice } from '../gameSlice'

export const storyActions: GameSlice<'stepDialog' | 'closeSleepPrompt' | 'confirmSleep' | 'finishFade' | 'reachHomeCheckpoint' | 'startCenterVisit' | 'advanceCenterTransition' | 'interactAtCenter' | 'advanceReceptionDialogue' | 'advanceMeeting' | 'chooseMeetingAnswer' | 'submitMeetingForm' | 'finishWorkMorning' | 'finishCallsCase' | 'finishFiberCase' | 'finishOverloadCase' | 'advanceEnding'> = (set, get) => ({
  stepDialog(choiceId) {
    const state = get()
    if (state.isPaused) return
    if (state.mode !== 'vn_dialog') return
    const step = resolveDialogStep(prologueGraph, state.dialogNodeId, choiceId)
    if (step.kind === 'advance') {
      set({ dialogNodeId: step.nodeId })
    } else if (step.kind === 'complete') {
      const stoodUp = state.dialogNodeId === 'dinner-23' && step.mode === 'explore'
      set({ ...(stoodUp ? { playerX: dinnerStandUpX, playerY: 0 } : {}), mode: step.mode, dialogNodeId: null, checkpoint: step.mode === 'chapter_end' ? 'prologue_01_done' : null })
    }
  },

  closeSleepPrompt() {
    if (get().sleepPrompt) set({ sleepPrompt: false })
  },

  confirmSleep() {
    const state = get()
    if (state.mode !== 'explore' || !state.sleepPrompt || state.deskLampOn || state.bedsideLampOn) return
    set({ mode: 'fade_out', dialogNodeId: null, sleepPrompt: false })
  },

  finishFade() {
    const state = get()
    if (state.mode !== 'fade_out') return
    set({
      mode: 'chapter_end', dialogNodeId: null, checkpoint: 'prologue_01_done',
    })
  },

  reachHomeCheckpoint() {
    const state = get()
    if (state.mode !== 'chapter_end' || state.isPaused || state.centerVisit || state.checkpoint === 'returned_home') return
    set({ checkpoint: 'returned_home', roomId: 'hallway', playerX: morningRoutes.hallwayHome.start, playerY: 0 })
  },

  startCenterVisit(stage = 'weekend') {
    const state = get()
    if (state.mode !== 'chapter_end' || state.centerVisit || state.isPaused) return
    const position = stage === 'hall' ? centerSpawn.hall : centerSpawn.parking
    set({ ...position, centerVisit: { stage, knowsOffice: stage === 'meeting', receptionLine: null }, isMoving: false, facing: 'right' })
  },

  advanceCenterTransition() {
    const { centerVisit, isPaused, mode } = get()
    if (!centerVisit || isPaused || mode !== 'chapter_end') return
    if (centerVisit.stage === 'weekend') set({ centerVisit: { ...centerVisit, stage: 'drive' } })
    if (centerVisit.stage === 'drive') set({ ...centerSpawn.parking, centerVisit: { ...centerVisit, stage: 'parking' } })
  },

  interactAtCenter() {
    const { centerVisit, playerX, playerY, isPaused, mode, toast } = get()
    if (!centerVisit || isPaused || toast || mode !== 'chapter_end') return
    const target = centerInteraction(centerVisit, playerX, playerY)
    if (!target) return
    if (target.kind === 'entrance') {
      set({ ...centerSpawn.hall, centerVisit: { ...centerVisit, stage: 'hall' }, isMoving: false, facing: 'right' })
    } else if (target.kind === 'reception') {
      set({ centerVisit: { ...centerVisit, receptionLine: centerVisit.knowsOffice ? 'repeat' : 0 }, isMoving: false })
    } else if (target.open) {
      set({ centerVisit: { ...centerVisit, stage: 'meeting' }, isMoving: false })
    } else {
      set({ toast: 'Закрыто', isMoving: false })
      eventBus.emit('OFFICE_HANDLE_TRIED', undefined)
    }
  },

  advanceMeeting(expected, visit) {
    const { centerVisit, isPaused, mode } = get()
    if (mode !== 'chapter_end' || isPaused || centerVisit?.stage !== 'meeting') return
    const step = centerVisit.meetingStep ?? 'title'
    if ((visit && visit !== centerVisit) || isEndingStep(step) || step !== expected || step === 'form' || step === 'mondayUp' || step === 'workEnding') return
    const caseNumber = currentWorkCase(centerVisit)
    if (step === 'workTask') {
      if (caseNumber !== 2 && caseNumber !== 5 && caseNumber !== 7) set({ centerVisit: afterWorkTask(centerVisit) })
      return
    }
    const workDay = centerVisit.workDay ?? 1
    if (step === 'workHomeFade') {
      if (workDay === 3) set({ centerVisit: { ...centerVisit, meetingStep: 'workFinalAnimation' } })
      else set({ centerVisit: { ...centerVisit, workDay: workDay === 1 ? 2 : 3, meetingStep: 'workNight' } })
      return
    }
    if (isSundayStep(step) && usesFirstBranchChronology(centerVisit)) {
      // These cases already stage their own meeting or briefing at the start.
      const hasOwnOfficeIntro = caseNumber === 1 || caseNumber === 10
      const next = step === 'mondayOfficeEntering' && workDay !== 1 ? undefined
        : step === 'mondayOfficeEntering' && hasOwnOfficeIntro ? 'workTask'
        : firstBranchNextStep[step]
      if (next !== undefined) {
        set({ centerVisit: { ...centerVisit, meetingStep: next, ...(next === 'wednesdayTitle' ? { workDay: 3 } : {}) } })
        return
      }
    }
    const meetingStep = step === 'workMorningTitle' ? 'mondayWake'
      : step === 'sundayTitle' ? sundaySteps[0]
      : isSundayStep(step) ? sundaySteps[sundaySteps.indexOf(step) + 1]
      : step === 'title' ? 'auditorium' : step === 'auditorium' ? 0
      : step + 1 < meetingLines.length ? step + 1 : 'form'
    if (meetingStep !== undefined) set({ centerVisit: { ...centerVisit, meetingStep } })
  },

  advanceEnding(visit) {
    const state = get()
    if (state.mode !== 'chapter_end' || state.isPaused || state.centerVisit !== visit
      || visit.stage !== 'meeting' || visit.workDay !== 3) return

    switch (visit.meetingStep) {
      case 'workFarewell': {
        const beat = (visit.farewellBeat ?? 0) + 1
        set({ centerVisit: beat < farewellBeats.length
          ? { ...visit, farewellBeat: beat }
          : { ...visit, meetingStep: 'workExitOffice' } })
        break
      }
      case 'workExitOffice':
        set({ centerVisit: { ...visit, meetingStep: 'workWalkToDad', farewellSeen: true } })
        break
      case 'workFinalAnimation':
        set({ centerVisit: { ...visit, meetingStep: 'workFinalLine' } })
        break
      case 'workFinalLine': {
        const centerVisit = { ...visit, meetingStep: 'workFinalFade' as const }
        const id = state.activeSaveSlot ?? saveSlotIds.find((slot) => !state.saveSlots[slot])
        const saveSlots = id
          ? { ...state.saveSlots, [id]: { savedAt: Date.now(), progress: snapshotProgress({ ...state, centerVisit }) } }
          : state.saveSlots
        set({ centerVisit, saveSlots, activeSaveSlot: id ?? null })
        break
      }
      case 'workFinalFade':
        state.returnToTitle()
        break
    }
  },

  finishCallsCase(visit) {
    const { centerVisit, isPaused, mode } = get()
    if (mode !== 'chapter_end' || isPaused || centerVisit !== visit || visit.stage !== 'meeting'
      || visit.meetingStep !== 'workTask' || currentWorkCase(visit) !== 2) return
    set({ centerVisit: afterWorkTask(visit) })
  },

  finishFiberCase(visit) {
    const { centerVisit, isPaused, mode } = get()
    if (mode !== 'chapter_end' || isPaused || centerVisit !== visit || visit.stage !== 'meeting'
      || visit.meetingStep !== 'workTask' || currentWorkCase(visit) !== 5) return
    set({ centerVisit: afterWorkTask(visit) })
  },

  finishOverloadCase(visit) {
    const { centerVisit, isPaused, mode } = get()
    if (mode !== 'chapter_end' || isPaused || centerVisit !== visit || visit.stage !== 'meeting'
      || visit.meetingStep !== 'workTask' || currentWorkCase(visit) !== 7) return
    set({ centerVisit: afterWorkTask(visit) })
  },

  finishWorkMorning() {
    const { centerVisit, isPaused, mode } = get()
    if (mode !== 'chapter_end' || isPaused || centerVisit?.meetingStep !== 'mondayUp') return
    set({ centerVisit: { ...centerVisit, meetingStep: 'mondayReady' } })
  },

  chooseMeetingAnswer(question, answer) {
    const { centerVisit, isPaused, mode } = get()
    if (mode !== 'chapter_end' || isPaused || centerVisit?.stage !== 'meeting' || centerVisit.meetingStep !== 'form') return
    set({ centerVisit: { ...centerVisit, meetingAnswers: { ...centerVisit.meetingAnswers, [question]: answer } } })
  },

  submitMeetingForm() {
    const { centerVisit, isPaused, mode } = get()
    if (mode !== 'chapter_end' || isPaused || centerVisit?.stage !== 'meeting' || centerVisit.meetingStep !== 'form') return
    if (!meetingQuestions.every(({ id }) => centerVisit.meetingAnswers?.[id] !== undefined)) return
    set({ centerVisit: { ...centerVisit, meetingStep: 'sundayTitle' } })
  },

  advanceReceptionDialogue() {
    const { centerVisit, isPaused, mode } = get()
    if (mode !== 'chapter_end' || isPaused || centerVisit?.stage !== 'hall' || centerVisit.receptionLine === null) return
    if (centerVisit.receptionLine === 0) set({ centerVisit: { ...centerVisit, receptionLine: 1 } })
    else set({ centerVisit: { ...centerVisit, knowsOffice: true, receptionLine: null } })
  },
})
