import type { Bounds, Room, RoomId } from '../types/engine'
import { apartmentDoors } from './apartment'

export const dinnerStandUpX = 60
export const dinnerTableBounds = { minX: 36, maxX: 64, minY: 5, maxY: 49 }

// Floor contact of each seat, in the perspective of the room background.
const dinnerChairFootprints = [
  { minX: 27, maxX: 39, minY: 6, maxY: 24 },
  { minX: 61, maxX: 75, minY: 5, maxY: 24 },
  { minX: 29, maxX: 41, minY: 22, maxY: 37 },
  { minX: 60, maxX: 72, minY: 22, maxY: 38 },
  { minX: 31.5, maxX: 43, minY: 35, maxY: 51 },
  { minX: 58, maxX: 68.5, minY: 35, maxY: 51 },
  { minX: 43.5, maxX: 56.5, minY: -1, maxY: 6 },
] as const

// Only present after the afternoon outfit change. The horizontal path is at 5%.
export const hallwayReturnBackpackFootprint = { minX: 51, maxX: 55, minY: 13, maxY: 17 } as const

const bounds: Bounds = { minX: 8, maxX: 92 }

export const rooms: Readonly<Record<RoomId, Room>> = {
  dinner: {
    bounds,
    maxDepth: 52,
    floorObstacles: [
      // The tabletop narrows toward the far end.
      { ...dinnerTableBounds, maxY: 28 },
      { ...dinnerTableBounds, minX: 38, maxX: 62, minY: 27 },
      // The front legs extend below the tabletop. Allow room for both shoes
      // around each leg while keeping the strip of floor in front walkable.
      { minX: 37, maxX: 44, minY: 1.5, maxY: 8 },
      { minX: 56, maxX: 63, minY: 1.5, maxY: 8 },
      ...dinnerChairFootprints,
      // Diagonal face of the samovar cabinet.
      { minX: 0, maxX: 13, minY: -1, maxY: 53 },
      { minX: 0, maxX: 16, minY: 7, maxY: 53 },
      { minX: 0, maxX: 19.5, minY: 16, maxY: 53 },
      // The bookcase widens toward the back wall. The steps leave room
      // to pass between it and the chairs instead of cutting across its doors.
      { minX: 0, maxX: 22, minY: 28, maxY: 53 },
      { minX: 0, maxX: 26, minY: 38, maxY: 53 },
      { minX: 0, maxX: 29, minY: 43, maxY: 53 },
      { minX: 86, maxX: 100, minY: 27, maxY: 53 },
    ],
    triggers: [
      { id: 'dining-curtains', type: 'curtains', x: 50, radius: 8, minDepth: dinnerTableBounds.maxY },
      { id: 'to-hallway', type: 'door', x: 90, radius: 5, targetRoomId: 'hallway', targetSpawnX: 12 },
    ],
  },
  hallway: {
    bounds,
    // The walkable floor begins below the painted thresholds at 82% of the image height.
    maxDepth: 13.5,
    triggers: [
      { id: 'to-dinner', type: 'door', x: apartmentDoors.dinner, radius: 5, targetRoomId: 'dinner', targetSpawnX: 88 },
      { id: 'evening-bathroom', type: 'bathroom', x: apartmentDoors.bathroom, radius: 5 },
      { id: 'to-bedroom', type: 'door', x: apartmentDoors.bedroom, radius: 5, targetRoomId: 'bedroom', targetSpawnX: 12 },
    ],
  },
  bedroom: {
    bounds,
    maxDepth: 46,
    floorObstacles: [
      // Left doorway recess and low bookcase.
      { minX: 0, maxX: 14, minY: 22, maxY: 47 },
      { minX: 12, maxX: 25, minY: 30, maxY: 47 },
      // Desk, desk chair, radiator, and tall bookcase.
      { minX: 23, maxX: 53, minY: 31, maxY: 47 },
      { minX: 34, maxX: 47, minY: 26, maxY: 37 },
      { minX: 51, maxX: 66, minY: 44, maxY: 47 },
      { minX: 64, maxX: 79, minY: 35, maxY: 47 },
      // The angled bed has two floor sections. The lamp rests on the nightstand.
      { minX: 66, maxX: 85, minY: 17, maxY: 44 },
      { minX: 83, maxX: 92, minY: 23, maxY: 47 },
      { minX: 89, maxX: 100, minY: 23, maxY: 47 },
    ],
    triggers: [
      { id: 'to-hallway', type: 'door', x: 10, radius: 5, targetRoomId: 'hallway', targetSpawnX: 88 },
      { id: 'desk-lamp', type: 'desk_lamp', x: 29, radius: 7 },
      { id: 'bedside-lamp', type: 'bedside_lamp', x: 92, radius: 5 },
      { id: 'bed', type: 'sleep', x: 76, radius: 5 },
    ],
  },
}

// Coordinates use the point under the hero's feet, measured from the front edge.
export const centerParkingFloor: Room = {
  bounds: { minX: 5, maxX: 95 },
  maxDepth: 22,
  floorObstacles: [{ minX: 11, maxX: 45, minY: 7, maxY: 13 }],
  triggers: [],
}

export const centerHallBenches = [
  { minX: 12, maxX: 30, minY: -1, maxY: 6 },
  { minX: 57, maxX: 75, minY: -1, maxY: 6 },
] as const

export const centerHallVisitors = [
  { x: 16, depth: 8, halfWidth: 4 },
  { x: 34, depth: 9, halfWidth: 4.2 },
  { x: 45.5, depth: 18, halfWidth: 4.7 },
  { x: 65, depth: 7, halfWidth: 4.3 },
  { x: 77.75, depth: 18, halfWidth: 4.3 },
] as const

export const centerHallFloor: Room = {
  bounds: { minX: 5, maxX: 97 },
  maxDepth: 35,
  floorObstacles: [
    // The counter and its staff area extend to the rear boundary.
    { minX: 19, maxX: 33, minY: 26, maxY: 36 },
    ...centerHallBenches,
    ...centerHallVisitors.map(({ x, depth, halfWidth }) => ({
      minX: x - halfWidth, maxX: x + halfWidth, minY: depth - 4, maxY: depth + 3,
    })),
  ],
  triggers: [],
}
