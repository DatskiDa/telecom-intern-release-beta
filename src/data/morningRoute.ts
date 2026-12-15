import { apartmentDoors } from './apartment'

const bathroomDoorX = 14
const sinkX = 48
const coatHookX = 53

// Start and destination are separate from the walkable strip.
export const morningRoutes = {
  // Vertical routes use progress along the painted stairs or crossing.
  stairUpper: { minX: 0, maxX: 100, start: 100, end: 0, speed: 44, goal: 'По лестнице вниз', axis: 'vertical' },
  stairLower: { minX: 0, maxX: 100, start: 50, end: 0, speed: 44, goal: 'По лестнице вниз', axis: 'vertical' },
  returnStairLower: { minX: 0, maxX: 100, start: 0, end: 100, speed: 44, goal: 'По лестнице вверх', axis: 'vertical' },
  returnStairUpper: { minX: 0, maxX: 100, start: 50, end: 100, speed: 44, goal: 'По лестнице вверх', axis: 'vertical' },
  cross: { minX: 0, maxX: 100, start: 0, end: 100, speed: 58, goal: 'Перейди дорогу', axis: 'vertical' },
  returnCross: { minX: 0, maxX: 100, start: 100, end: 0, speed: 58, goal: 'Перейди дорогу', axis: 'vertical' },
  walkToSchool: { minX: 8, maxX: 92, start: 44, end: 92, speed: 20, goal: 'К школе' },
  officeToDad: { minX: 8, maxX: 92, start: 77.3, end: 39, speed: 29, goal: 'К папе у машины' },
  officeLobby: { minX: 54, maxX: 84, start: 82.5, end: 57, speed: 26, goal: 'К Андрею' },
  officeEntrance: { minX: 8, maxX: 92, start: 26, end: 77.3, speed: 29, goal: 'К входу в офис' },
  bedroomWalk: { minX: 8, maxX: 92, start: 67, end: 10, speed: 29, goal: 'К двери спальни' },
  hallwayToBathroom: { minX: 8, maxX: 92, start: apartmentDoors.bedroom, end: apartmentDoors.bathroom, speed: 29, goal: 'К двери ванной' },
  bathroom: { minX: 8, maxX: 92, start: bathroomDoorX, end: sinkX, speed: 28, goal: 'К раковине' },
  bathroomExit: { minX: 8, maxX: 92, start: sinkX, end: bathroomDoorX, speed: 28, goal: 'К двери в коридор' },
  hallway: { minX: 8, maxX: 92, start: apartmentDoors.bathroom, end: coatHookX, speed: 29, goal: 'К вешалке' },
  hallwayWork: { minX: 8, maxX: 92, start: apartmentDoors.bedroom, end: coatHookX, speed: 29, goal: 'К вешалке' },
  hallwayExit: { minX: 8, maxX: 92, start: coatHookX, end: apartmentDoors.entrance, speed: 29, goal: 'К двери в подъезд' },
  stairwell: { minX: 8, maxX: 92, start: 20, end: 84, speed: 33, goal: 'К выходу из подъезда' },
  courtyard: { minX: 8, maxX: 92, start: 17, end: 83, speed: 35, goal: 'Через двор' },
  approach: { minX: 8, maxX: 92, start: 13, end: 44, speed: 18, goal: 'К светофору' },
  school: { minX: 8, maxX: 92, start: 20, end: 74, speed: 23, goal: 'К входу в школу' },
  streetReturn: { minX: 8, maxX: 92, start: 92, end: 44, speed: 18, goal: 'К светофору' },
  streetHome: { minX: 8, maxX: 92, start: 44, end: 13, speed: 18, goal: 'Ко двору' },
  courtyardHome: { minX: 8, maxX: 92, start: 83, end: 17, speed: 35, goal: 'К подъезду' },
  stairwellHome: { minX: 8, maxX: 92, start: 84, end: 20, speed: 33, goal: 'К лестнице' },
  hallwayHome: { minX: 8, maxX: 92, start: apartmentDoors.entrance, end: coatHookX, speed: 29, goal: 'К вешалке' },
  hallwayToDad: { minX: 8, maxX: 92, start: coatHookX, end: apartmentDoors.bedroom - 5, speed: 29, goal: 'К папе у комнаты' },
  schoolReturn: { minX: 8, maxX: 92, start: 74, end: 8, speed: 23, goal: 'В сторону дома' },
} as const

export type MorningRouteId = keyof typeof morningRoutes

export const stairFoot = 11
export const stairTurn = 50
const stairTop = { progress: 100, x: 39, bottom: 80, scale: .35 } as const

const stairPath = [
  { progress: 0, x: 20, bottom: 10, scale: 1 },
  { progress: stairFoot, x: 15.8, bottom: 18, scale: .95 },
  { progress: 23, x: 17, bottom: 27, scale: .9 },
  { progress: stairTurn, x: 19, bottom: 51, scale: .8 },
  { progress: 75, x: 29.5, bottom: 65, scale: .62 },
  stairTop,
] as const

export function stairPosition(progress: number) {
  const index = stairPath.findIndex((point) => progress <= point.progress)
  const high = stairPath[index] ?? stairTop
  const low = stairPath[index - 1] ?? high
  const fraction = high.progress === low.progress ? 0
    : (progress - low.progress) / (high.progress - low.progress)
  return {
    x: low.x + (high.x - low.x) * fraction,
    bottom: low.bottom + (high.bottom - low.bottom) * fraction,
    scale: low.scale + (high.scale - low.scale) * fraction,
  }
}
export const outfitChangeTiming = { cover: 475, reveal: 475 } as const

export const toothbrushingDuration = 3600
