import type { Orientation } from './antenna'

export type Axis = keyof Orientation
export type Fasteners = Record<Axis, number>
export const fullTurn = 360
export const released = fullTurn * 3

export function turnBolt(bolts: Fasteners, axis: Axis, degrees: number): Fasteners {
  if (bolts[axis === 'yaw' ? 'tilt' : 'yaw'] > 0) return bolts
  const next = bolts[axis] + degrees
  const value = next < 1e-6 ? 0 : next > released - 1e-6 ? released : next
  return { ...bolts, [axis]: value }
}

export function turnDelta(previous: number, current: number) {
  const d = previous - current
  return Math.atan2(Math.sin(d), Math.cos(d)) * 180 / Math.PI
}

export function adjustPanel(pose: Orientation, bolts: Fasteners, dx: number, dy: number): Orientation {
  if (bolts.yaw === released) return { ...pose, yaw: Math.max(-35, Math.min(35, pose.yaw - dx * 35 / 1600)) }
  if (bolts.tilt === released) return { ...pose, tilt: Math.max(-12, Math.min(12, pose.tilt - dy * 12 / 900)) }
  return pose
}

export const mondaySteps = [
  'mondayWake', 'mondayUp', 'mondayReady', 'mondayOfficeArrival', 'mondayOfficeEntering',
  'mondayLobby', 'mondayGreeting', 'before', 'task', 'descentFade', 'after', 'tuesdayTitle',
  'tuesdayWalkToDad', 'done',
] as const
export type MondayStep = typeof mondaySteps[number]

export function advanceMonday(current: MondayStep, expected: MondayStep, paused: boolean): MondayStep {
  if (paused || current !== expected) return current
  return mondaySteps[mondaySteps.indexOf(current) + 1] ?? current
}
