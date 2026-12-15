import { fiberAttempts, fiberDiagnosis, fiberDock, fiberHints, fiberReplies, fiberRoute, fiberTolerance } from '../data/fiberCase'
import type { FiberCommand, FiberPoint, FiberState } from '../types/engine'

export function newFiberState(): FiberState {
  return {
    connected: false, archive: false, diagnosis: false, journal: [],
    points: [], marker: null, attempts: fiberAttempts, result: null,
  }
}

export function fiberDistance(a: FiberPoint, b: FiberPoint) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function measureFiber(points: FiberPoint[]) {
  return points.length < 2 ? null : points.slice(1).reduce((sum, point, index) => sum + fiberDistance(points[index]!, point), 0)
}

export function pointAlongFiber(path: FiberPoint[], distance: number) {
  let remaining = Math.max(0, distance)
  for (let index = 1; index < path.length; index++) {
    const from = path[index - 1]!
    const to = path[index]!
    const length = fiberDistance(from, to)
    if (length && remaining <= length) {
      const ratio = remaining / length
      return { x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio }
    }
    remaining -= length
  }
  return path.at(-1)!
}

export function pathAlongFiber(path: FiberPoint[], distance: number): FiberPoint[] {
  if (!path.length) return []
  const clamped = Math.max(0, distance)
  const result: FiberPoint[] = [path[0]!]
  let remaining = clamped
  for (let index = 1; index < path.length; index++) {
    const from = path[index - 1]!
    const to = path[index]!
    const length = fiberDistance(from, to)
    if (length && remaining <= length) {
      const ratio = remaining / length
      result.push({ x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio })
      return result
    }
    result.push(to)
    remaining -= length
  }
  return result
}

export function projectOntoFiber(path: FiberPoint[], target: FiberPoint): { distance: number; point: FiberPoint } {
  let bestDistSq = Infinity
  let bestAlong = 0
  let bestPoint = path[0]!
  let traversed = 0

  for (let index = 1; index < path.length; index++) {
    const a = path[index - 1]!
    const b = path[index]!
    const dx = b.x - a.x
    const dy = b.y - a.y
    const lenSq = dx * dx + dy * dy
    const len = Math.sqrt(lenSq)
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((target.x - a.x) * dx + (target.y - a.y) * dy) / lenSq)) : 0
    const px = a.x + dx * t
    const py = a.y + dy * t
    const distSq = (target.x - px) ** 2 + (target.y - py) ** 2
    if (distSq < bestDistSq) {
      bestDistSq = distSq
      bestAlong = traversed + len * t
      bestPoint = { x: px, y: py }
    }
    traversed += len
  }

  return { distance: Math.round(bestAlong / 50) * 50, point: bestPoint }
}

export function fiberMissHint(marker: FiberPoint | null): string | null {
  if (!marker) return null
  const { distance } = projectOntoFiber(fiberRoute, marker)
  const km = (distance / 1000).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
  if (distance < fiberDiagnosis) return `Бригада проверила отметку ${km} км — обрыв дальше по линии.`
  if (distance > fiberDiagnosis) return `Бригада проверила отметку ${km} км — обрыв ближе к точке отсчёта.`
  return null
}

const damage = pointAlongFiber(fiberRoute, fiberDiagnosis)

export function fiberHint(state: FiberState) {
  return fiberHints[!state.connected ? 0 : !state.archive ? 1 : !state.diagnosis ? 2 : 3]
}

export function runFiberCommand(state: FiberState, command: FiberCommand): FiberState {
  const connecting = command === 'ПОДКЛЮЧИТЬСЯ'
  const archive = command === 'АРХИВНЫЙ ЗАМЕР'
  const response = connecting ? fiberReplies.connected
    : !state.connected ? fiberReplies.offline : archive ? fiberReplies.archive : fiberReplies.diagnosis
  return {
    ...state,
    connected: connecting || state.connected,
    archive: state.archive || (state.connected && archive),
    diagnosis: state.diagnosis || (state.connected && !connecting && !archive),
    journal: [...state.journal, { command, response }],
  }
}

export function placeFiberMarker(point: FiberPoint, release = point) {
  return fiberDistance(release, fiberDock) <= fiberDock.radius ? null : point
}

export function canDispatchFiber(state: FiberState) {
  return state.archive && state.diagnosis && state.marker !== null && state.attempts > 0 && state.result === null
}

export function dispatchFiber(state: FiberState): FiberState {
  if (!canDispatchFiber(state) || !state.marker) return state
  const attempts = state.attempts - 1
  const result = fiberDistance(state.marker, damage) <= fiberTolerance ? 'success' : attempts ? 'miss' : 'exhausted'
  return { ...state, attempts, result }
}

export function retryFiber(state: FiberState): FiberState {
  if (state.result !== 'exhausted') return state
  return { ...state, points: [], marker: null, attempts: fiberAttempts, result: null }
}
