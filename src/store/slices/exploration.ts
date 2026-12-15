import { centerFloor } from '../../engine/centerVisit'
import { rooms } from '../../data/rooms'
import { eventBus } from '../../engine/eventBus'
import { movePlayerInRoom } from '../../engine/movementEngine'
import { canExplore, selectActiveTrigger } from '../selectors'
import type { GameSlice } from '../gameSlice'

export const explorationActions: GameSlice<'movePlayer' | 'setMovementDirection' | 'interact' | 'interactWithCurrentTrigger' | 'dismissToast'> = (set, get) => ({
  movePlayer(deltaX, deltaY = 0) {
    const state = get()
    if (!canExplore(state) || !Number.isFinite(deltaX) || !Number.isFinite(deltaY)) return
    const stage = state.mode === 'chapter_end' ? state.centerVisit?.stage : undefined
    const { playerX, playerY } = movePlayerInRoom(
      centerFloor(stage) ?? rooms[state.roomId], state.playerX, state.playerY, deltaX, deltaY,
    )
    if (playerX !== state.playerX || playerY !== state.playerY) {
      set({ playerX, playerY })
    }
  },

  setMovementDirection(direction) {
    const state = get()
    if (direction === null || !canExplore(state)) {
      if (state.isMoving) set({ isMoving: false })
      return
    }
    if (!state.isMoving || state.facing !== direction) set({ facing: direction, isMoving: true })
  },

  interact() {
    get().interactWithCurrentTrigger()
  },

  interactWithCurrentTrigger() {
    const state = get()
    if (state.mode === 'chapter_end' && state.centerVisit) return state.interactAtCenter()
    const trigger = selectActiveTrigger(state)
    if (!trigger) return

    switch (trigger.type) {
      case 'door':
        set({ roomId: trigger.targetRoomId, playerX: trigger.targetSpawnX, playerY: 0, toast: null })
        eventBus.emit('ROOM_CHANGED', {
          previousRoomId: state.roomId,
          roomId: trigger.targetRoomId,
          playerX: trigger.targetSpawnX,
        })
        break
      case 'toast':
        set({ toast: trigger.text, isMoving: false })
        break
      case 'sleep':
        if (state.deskLampOn || state.bedsideLampOn) {
          const light = state.deskLampOn && state.bedsideLampOn ? 'обе лампы' : state.deskLampOn ? 'настольную лампу' : 'прикроватную лампу'
          set({ toast: `Перед сном нужно выключить ${light}.`, isMoving: false })
        } else {
          set({ sleepPrompt: true, isMoving: false })
        }
        break
      case 'curtains':
        set({ curtainsClosed: !state.curtainsClosed })
        eventBus.emit('SFX_PLAY', { name: 'curtain' })
        break
      case 'bedside_lamp':
        set({ bedsideLampOn: !state.bedsideLampOn })
        eventBus.emit('SFX_PLAY', { name: 'switch' })
        break
      case 'desk_lamp':
        set({ deskLampOn: !state.deskLampOn })
        eventBus.emit('SFX_PLAY', { name: 'switch' })
        break
      case 'bathroom':
        eventBus.emit('SFX_PLAY', { name: 'door' })
        window.dispatchEvent(new CustomEvent('evening-bathroom-enter'))
        break
    }
  },

  dismissToast() {
    if (get().toast !== null) set({ toast: null })
  },
})
