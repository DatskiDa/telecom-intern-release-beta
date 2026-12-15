import { usesFirstBranchChronology } from '../data/callsCase'
import { endingTiming } from '../data/internshipEnding'
import type { CenterVisit } from '../types/engine'

export function afterWorkTask(visit: CenterVisit): CenterVisit {
  if (usesFirstBranchChronology(visit)) {
    if (visit.workDay === undefined || visit.workDay === 1) return { ...visit, workDay: 2, meetingStep: 'tuesdayTitle' }
    if (visit.workDay === 2) return { ...visit, meetingStep: 'tuesdayAnswer' }
  }
  return {
    ...visit, developerWorkCase: undefined,
    meetingStep: visit.workDay === 3 ? 'workFarewell' : 'workWalkToDad',
  }
}

export function isCompletedVisit(visit: CenterVisit | null | undefined) {
  return visit?.stage === 'meeting' && visit.workDay === 3
    && (visit.meetingStep === 'workCompleted' || visit.meetingStep === 'workFinalFade')
}

export function segmentProgress(elapsed: number, start: number, end: number) {
  return Math.max(0, Math.min(1, (elapsed - start) / (end - start)))
}

export function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3
}

export function easeInOutCubic(t: number) {
  return t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2
}

export function finalAnimationFrame(elapsed: number) {
  const { signal, waves, district, glow, road, finalLine } = endingTiming
  const sparkIn = easeOutCubic(segmentProgress(elapsed, 0, signal))
  const sparkFade = easeInOutCubic(segmentProgress(elapsed, waves - 300, district - 1400))
  const rings = segmentProgress(elapsed, signal * .6, waves + 300)
  const map = easeOutCubic(segmentProgress(elapsed, signal * 1.9, waves + 1100))
  const network = easeOutCubic(segmentProgress(elapsed, waves - 400, district - 200))
  const flash = Math.sin(Math.PI * segmentProgress(elapsed, district - 300, glow + 400))
  const morph = easeInOutCubic(segmentProgress(elapsed, glow - 700, road - 300))
  const horizon = easeInOutCubic(segmentProgress(elapsed, glow - 500, road - 100))
  const phrase = easeOutCubic(segmentProgress(elapsed, road - 800, finalLine))
  return {
    point: sparkIn * (1 - sparkFade),
    rings,
    map,
    network,
    flash,
    morph,
    horizon,
    phrase,
  }
}
