import { useEffect, useState } from 'react'
import { morningRoutes } from '../data/morningRoute'
import type { MorningRouteId } from '../data/morningRoute'
import { rooms } from '../data/rooms'
import { movePlayerInRoom } from '../engine/movementEngine'
import type { Facing, Room } from '../types/engine'

const leftKeys = ['KeyA', 'ArrowLeft']
const rightKeys = ['KeyD', 'ArrowRight']
const upKeys = ['KeyW', 'ArrowUp']
const downKeys = ['KeyS', 'ArrowDown']

function getWalkConfig(routeId: MorningRouteId): { room?: Room; startY: number; minY: number; maxY: number } {
  if (routeId === 'bedroomWalk') return { room: rooms.bedroom, startY: 13.5, minY: 0, maxY: rooms.bedroom.maxDepth ?? 46 }
  if (
    routeId === 'hallwayToBathroom' || routeId === 'hallway' || routeId === 'hallwayWork' || routeId === 'hallwayExit'
    || routeId === 'hallwayHome' || routeId === 'hallwayToDad'
  ) {
    return { room: rooms.hallway, startY: 1.5, minY: 0, maxY: rooms.hallway.maxDepth ?? 21.5 }
  }
  if (routeId === 'officeLobby' || routeId === 'approach' || routeId === 'streetHome' || routeId === 'streetReturn') {
    return { startY: 0, minY: 0, maxY: 0 }
  }
  return { startY: 0, minY: -2, maxY: 4 }
}

export function useMorningWalk(routeId: MorningRouteId | null, blocked: boolean, automatic = false) {
  const [walk, setWalk] = useState<{ routeId: MorningRouteId; x: number; y: number }>()
  const [direction, setDirection] = useState<Facing | null>(null)
  const route = routeId && morningRoutes[routeId]
  const config = routeId ? getWalkConfig(routeId) : undefined
  const x = route ? (walk?.routeId === routeId ? walk.x : route.start) : undefined
  const y = route && config ? (walk?.routeId === routeId ? walk.y : config.startY) : 0
  const verticalRoute = Boolean(route && 'axis' in route)
  const arrived = Boolean(route && x !== undefined && Math.abs(x - route.end) <= (verticalRoute ? .01 : 5))

  useEffect(() => {
    if (!routeId || !route || !config || blocked) return
    const activeRouteId = routeId
    const activeRoute = route
    const activeConfig = config
    const pressed = new Set<string>()
    let frame = 0
    let previousTime: number | undefined

    function tick(time: number) {
      const elapsed = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, .05)
      previousTime = time
      const horizontal = Number(rightKeys.some((key) => pressed.has(key))) - Number(leftKeys.some((key) => pressed.has(key)))
      const vertical = Number(upKeys.some((key) => pressed.has(key))) - Number(downKeys.some((key) => pressed.has(key)))
      const walkX = automatic ? Math.sign(activeRoute.end - activeRoute.start)
        : verticalRoute ? vertical : horizontal
      const walkY = verticalRoute ? 0 : vertical
      const depthDirection = activeConfig.minY !== activeConfig.maxY ? walkY : 0
      setDirection(verticalRoute ? (walkX > 0 ? 'up' : walkX < 0 ? 'down' : null)
        : walkX > 0 ? 'right' : walkX < 0 ? 'left' : depthDirection > 0 ? 'up' : depthDirection < 0 ? 'down' : null)
      if ((walkX || walkY) && elapsed > 0) {
        const speed = activeRoute.speed * elapsed / (walkX && walkY ? Math.SQRT2 : 1)
        const deltaX = walkX * speed
        const deltaY = walkY * speed * 0.75
        setWalk((current) => {
          const previousX = current?.routeId === activeRouteId ? current.x : activeRoute.start
          const previousY = current?.routeId === activeRouteId ? current.y : activeConfig.startY
          if (activeConfig.room) {
            const boundedRoom: Room = {
              ...activeConfig.room,
              bounds: {
                minX: Math.max(activeConfig.room.bounds.minX, activeRoute.minX),
                maxX: Math.min(activeConfig.room.bounds.maxX, activeRoute.maxX),
              },
            }
            const next = movePlayerInRoom(boundedRoom, previousX, previousY, deltaX, deltaY)
            return next.playerX === previousX && next.playerY === previousY
              ? current
              : { routeId: activeRouteId, x: next.playerX, y: next.playerY }
          }
          const nextX = Math.max(activeRoute.minX, Math.min(activeRoute.maxX, previousX + deltaX))
          const nextY = Math.max(activeConfig.minY, Math.min(activeConfig.maxY, previousY + deltaY))
          return nextX === previousX && nextY === previousY
            ? current
            : { routeId: activeRouteId, x: nextX, y: nextY }
        })
      }
      frame = window.requestAnimationFrame(tick)
    }

    function keyDown(event: KeyboardEvent) {
      if (automatic || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return
      if (!leftKeys.includes(event.code) && !rightKeys.includes(event.code) && !upKeys.includes(event.code) && !downKeys.includes(event.code)) return
      event.preventDefault()
      if (!event.repeat) pressed.add(event.code)
    }

    function keyUp(event: KeyboardEvent) { pressed.delete(event.code) }
    function clear() { pressed.clear(); setDirection(null) }

    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', clear)
    if (!automatic) document.documentElement.dataset.mobileWalk = 'true'
    frame = window.requestAnimationFrame(tick)
    return () => {
      delete document.documentElement.dataset.mobileWalk
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', clear)
      window.cancelAnimationFrame(frame)
      setDirection(null)
    }
  }, [automatic, blocked, route, routeId, verticalRoute])

  useEffect(() => {
    if (arrived && !blocked && !automatic) {
      document.documentElement.dataset.mobileAction = 'true'
      return () => { delete document.documentElement.dataset.mobileAction }
    }
    return undefined
  }, [arrived, blocked, automatic])

  return {
    x,
    y,
    usesRoomDepth: Boolean(config?.room),
    goal: route ? route.goal : undefined,
    shortcut: route && x !== undefined
      ? (verticalRoute ? (route.end > x ? 'W / ↑' : 'S / ↓') : (route.end > x ? 'D / →' : 'A / ←'))
      : undefined,
    arrived,
    direction: blocked
      || (direction === 'left' && route && x === route.minX)
      || (direction === 'right' && route && x === route.maxX)
      || (direction === 'up' && (verticalRoute ? x === route?.maxX : y === config?.maxY))
      || (direction === 'down' && (verticalRoute ? x === route?.minX : y === config?.minY))
      ? null
      : direction,
  }
}
