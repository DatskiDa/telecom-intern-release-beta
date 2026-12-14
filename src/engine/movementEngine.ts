import type { Bounds, Room, Trigger } from '../types/engine'

export function clampPlayerX(playerX: number, bounds: Bounds): number {
  return Math.min(bounds.maxX, Math.max(bounds.minX, playerX))
}

export function movePlayerX(playerX: number, deltaX: number, bounds: Bounds): number {
  return clampPlayerX(Number.isFinite(deltaX) ? playerX + deltaX : playerX, bounds)
}

// Depth is measured in percentage points above the front edge of the walkable floor.
export function clampPlayerY(playerY: number, maxDepth = 12): number {
  return Math.min(maxDepth, Math.max(0, playerY))
}

function stopAtObstacle(start: number, target: number, min: number, max: number): number {
  if (start <= min && target > min) return min
  if (start >= max && target < max) return max
  return target
}

type FloorObstacles = NonNullable<Room['floorObstacles']>

function blocksFloor(obstacles: FloorObstacles, x: number, y: number): boolean {
  return obstacles.some((obstacle) => x > obstacle.minX && x < obstacle.maxX && y > obstacle.minY && y < obstacle.maxY)
}

function nearestFreePosition(room: Room, obstacles: FloorObstacles, x: number, y: number) {
  const horizontal = [x, ...obstacles.flatMap(({ minX, maxX }) => [maxX, minX])]
  const vertical = [y, 0, ...obstacles.flatMap(({ minY, maxY }) => [minY, maxY])]
  let distance = Infinity
  let position = { x, y }
  for (const edgeX of horizontal) {
    for (const edgeY of vertical) {
      const px = clampPlayerX(edgeX, room.bounds)
      const py = clampPlayerY(edgeY, room.maxDepth)
      const distanceSquared = (x - px) ** 2 + (y - py) ** 2
      if (distanceSquared < distance && !blocksFloor(obstacles, px, py)) {
        position = { x: px, y: py }
        distance = distanceSquared
      }
    }
  }
  return position
}

export function movePlayerInRoom(room: Room, x: number, y: number, dx = 0, dy = 0) {
  x = clampPlayerX(x, room.bounds)
  y = clampPlayerY(y, room.maxDepth)
  const obstacles = room.floorObstacles ?? []
  if (blocksFloor(obstacles, x, y)) {
    ({ x, y } = nearestFreePosition(room, obstacles, x, y))
  }
  let playerX = movePlayerX(x, dx, room.bounds)
  for (const obstacle of obstacles) {
    if (y > obstacle.minY && y < obstacle.maxY) playerX = stopAtObstacle(x, playerX, obstacle.minX, obstacle.maxX)
  }
  let playerY = clampPlayerY(y + dy, room.maxDepth)
  for (const obstacle of obstacles) {
    if (playerX > obstacle.minX && playerX < obstacle.maxX) playerY = stopAtObstacle(y, playerY, obstacle.minY, obstacle.maxY)
  }
  return { playerX, playerY }
}

export function findActiveTrigger(room: Room, playerX: number, playerY = 0): Trigger | undefined {
  let nearest: Trigger | undefined
  let nearestDistance = Infinity

  for (const trigger of room.triggers) {
    if (trigger.minDepth !== undefined && playerY < trigger.minDepth) continue
    const distance = Math.abs(playerX - trigger.x)
    if (distance <= trigger.radius && distance < nearestDistance) {
      nearest = trigger
      nearestDistance = distance
    }
  }

  return nearest
}
