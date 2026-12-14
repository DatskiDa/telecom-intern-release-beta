import type { GameEvents } from '../types/engine'

class GameEvent<K extends keyof GameEvents> extends Event {
  constructor(type: K, readonly detail: GameEvents[K]) {
    super(type)
  }
}

const target = new EventTarget()

export const eventBus = {
  on<K extends keyof GameEvents>(type: K, listener: (detail: GameEvents[K]) => void): () => void {
    const handleEvent: EventListener = (event) => listener((event as GameEvent<K>).detail)
    target.addEventListener(type, handleEvent)
    return () => target.removeEventListener(type, handleEvent)
  },

  emit<K extends keyof GameEvents>(type: K, detail: GameEvents[K]): void {
    target.dispatchEvent(new GameEvent(type, detail))
  },
}
