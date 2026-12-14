import { useEffect } from 'react'
import { canExplore, gameStore } from '../store/gameStore'
import type { Facing } from '../types/engine'

export const PLAYER_SPEED_PER_SEC = 28

const leftKeys = ['KeyA', 'ArrowLeft']
const rightKeys = ['KeyD', 'ArrowRight']
const upKeys = ['KeyW', 'ArrowUp']
const downKeys = ['KeyS', 'ArrowDown']
const movementKeys = [...leftKeys, ...rightKeys, ...upKeys, ...downKeys]
const PLAYER_DEPTH_SPEED_PER_SEC = 32

export function useGameControls(): void {
  useEffect(() => {
    const pressed = new Set<string>()
    let previousTime: number | undefined
    let frameId: number

    function direction(): Extract<Facing, 'left' | 'right'> | null {
      const left = leftKeys.some((code) => pressed.has(code))
      const right = rightKeys.some((code) => pressed.has(code))
      if (left === right) return null
      return left ? 'left' : 'right'
    }

    function depthDirection() {
      return Number(upKeys.some((code) => pressed.has(code))) - Number(downKeys.some((code) => pressed.has(code)))
    }

    function clearMovement() {
      pressed.clear()
      gameStore.getState().setMovementDirection(null)
    }

    function keyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return

      const state = gameStore.getState()
      if (state.mode === 'title') return
      const { code, repeat } = event
      if (state.mode === 'fade_out') return
      if (state.sleepPrompt || state.toast !== null) {
        if (code === 'Escape' && !repeat) {
          event.preventDefault()
          if (state.sleepPrompt) state.closeSleepPrompt()
          else state.dismissToast()
        }
        return
      }
      if (code === 'Escape') {
        event.preventDefault()
        if (!repeat) state.togglePause()
        return
      }
      if (state.isPaused) return
      if (document.documentElement.dataset.eveningBathroom === 'true') return

      if (movementKeys.includes(code)) {
        if (canExplore(state)) {
          event.preventDefault()
          if (!repeat) pressed.add(code)
        }
        return
      }

      if (code === 'KeyE' && !repeat && canExplore(state)) {
        state.interactWithCurrentTrigger()
      }
    }

    function keyUp(event: KeyboardEvent) {
      pressed.delete(event.code)
      if (!direction() && !depthDirection()) gameStore.getState().setMovementDirection(null)
    }

    function frame(time: number) {
      const deltaTime = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, 0.05)
      previousTime = time

      const state = gameStore.getState()
      const facing = canExplore(state) ? direction() : null
      const depth = canExplore(state) ? depthDirection() : 0
      state.setMovementDirection(depth > 0 ? 'up' : depth < 0 ? 'down' : facing)
      if ((facing || depth) && deltaTime > 0) {
        const horizontal = facing === 'left' ? -1 : Number(facing === 'right')
        const step = deltaTime / (horizontal && depth ? Math.SQRT2 : 1)
        state.movePlayer(horizontal * PLAYER_SPEED_PER_SEC * step, depth * PLAYER_DEPTH_SPEED_PER_SEC * step)
      }

      frameId = window.requestAnimationFrame(frame)
    }

    const unsubscribe = gameStore.subscribe((state, previous) => {
      if (canExplore(previous) && !canExplore(state)) clearMovement()
    })
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', clearMovement)
    frameId = window.requestAnimationFrame(frame)

    return () => {
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', clearMovement)
      unsubscribe()
      clearMovement()
    }
  }, [])
}
