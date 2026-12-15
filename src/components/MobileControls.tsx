import { useCallback, useEffect, useRef, useState } from 'react'
import { canExplore, selectActiveTrigger, useGameStore } from '../store/gameStore'
import './MobileControls.css'

type ControlKey = 'KeyA' | 'KeyD' | 'KeyW' | 'KeyS' | 'KeyE' | 'Escape'

function dispatchKey(type: 'keydown' | 'keyup', code: ControlKey) {
  window.dispatchEvent(new KeyboardEvent(type, { code, key: code === 'Escape' ? code : code.slice(3).toLowerCase(), bubbles: true, cancelable: true }))
}

export function MobileControls() {
  const mode = useGameStore((state) => state.mode)
  const isPaused = useGameStore((state) => state.isPaused)
  const sleepPrompt = useGameStore((state) => state.sleepPrompt)
  const exploring = useGameStore((state) => canExplore(state))
  const activeTrigger = useGameStore(selectActiveTrigger)
  const activeKeysRef = useRef<Set<ControlKey>>(new Set())
  const [mobileWalk, setMobileWalk] = useState(false)
  const [mobileAction, setMobileAction] = useState(false)
  const [eveningBathroom, setEveningBathroom] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const canFullscreen = typeof document !== 'undefined' && Boolean(document.fullscreenEnabled)

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const toggleFullscreen = useCallback(() => {
    if (!canFullscreen) return
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
    } else {
      void document.documentElement.requestFullscreen().catch(() => {})
    }
  }, [canFullscreen])

  useEffect(() => {
    const sync = () => {
      setMobileWalk(document.documentElement.dataset.mobileWalk === 'true')
      setMobileAction(document.documentElement.dataset.mobileAction === 'true')
      setEveningBathroom(document.documentElement.dataset.eveningBathroom === 'true')
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-mobile-walk', 'data-mobile-action', 'data-evening-bathroom'],
    })
    return () => observer.disconnect()
  }, [])

  const releaseAll = useCallback(() => {
    for (const code of activeKeysRef.current) {
      dispatchKey('keyup', code)
    }
    activeKeysRef.current.clear()
  }, [])

  const blocked = isPaused || sleepPrompt || mode === 'fade_out' || mode === 'title'
  const worldExploration = exploring && !eveningBathroom
  const showDpad = !blocked && (worldExploration || mobileWalk)
  const showAction = !blocked && ((worldExploration && Boolean(activeTrigger)) || mobileAction)

  useEffect(() => {
    if (!showDpad) releaseAll()
  }, [showDpad, releaseAll])

  useEffect(() => {
    const orientation = window.matchMedia?.('(orientation: portrait)')
    window.addEventListener('blur', releaseAll)
    document.addEventListener('visibilitychange', releaseAll)
    orientation?.addEventListener('change', releaseAll)
    return () => {
      window.removeEventListener('blur', releaseAll)
      document.removeEventListener('visibilitychange', releaseAll)
      orientation?.removeEventListener('change', releaseAll)
      releaseAll()
    }
  }, [releaseAll])

  const pressHold = (code: ControlKey) => (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    if (!activeKeysRef.current.has(code)) {
      activeKeysRef.current.add(code)
      dispatchKey('keydown', code)
    }
  }

  const releaseHold = (code: ControlKey) => (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    if (activeKeysRef.current.has(code)) {
      activeKeysRef.current.delete(code)
      dispatchKey('keyup', code)
    }
  }

  const tapKey = (code: ControlKey) => (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    dispatchKey('keydown', code)
    window.setTimeout(() => dispatchKey('keyup', code), 40)
  }

  return (
    <div className="mobile-controls" aria-label="Сенсорное управление">
      <div className="mobile-controls__rotate-lock" role="alert">
        <div className="mobile-controls__rotate-card">
          <div className="mobile-controls__rotate-icon" aria-hidden="true">📱↻</div>
          <p className="mobile-controls__rotate-title">Поверни телефон горизонтально</p>
          <p className="mobile-controls__rotate-sub">Игра рассчитана на горизонтальный экран</p>
        </div>
      </div>

      <div className="mobile-controls__top-bar">
        {canFullscreen && (
          <button
            type="button"
            className="mobile-controls__top-btn"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
            title={isFullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
          >
            {isFullscreen ? (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" />
              </svg>
            )}
          </button>
        )}
        {mode !== 'title' && !isPaused && (
          <button
            type="button"
            className="mobile-controls__top-btn"
            data-mobile-pause
            onClick={() => dispatchKey('keydown', 'Escape')}
            aria-label="Пауза"
          >
            II
          </button>
        )}
      </div>

      {showDpad && (
        <div className="mobile-controls__dpad" role="group" aria-label="Движение">
          <button
            type="button"
            data-no-click-sfx=""
            className="mobile-controls__btn mobile-controls__btn--up"
            onPointerDown={pressHold('KeyW')}
            onPointerUp={releaseHold('KeyW')}
            onPointerCancel={releaseHold('KeyW')}
            onLostPointerCapture={releaseHold('KeyW')}
            aria-label="Вверх"
          >
            ▲
          </button>
          <button
            type="button"
            data-no-click-sfx=""
            className="mobile-controls__btn mobile-controls__btn--left"
            onPointerDown={pressHold('KeyA')}
            onPointerUp={releaseHold('KeyA')}
            onPointerCancel={releaseHold('KeyA')}
            onLostPointerCapture={releaseHold('KeyA')}
            aria-label="Влево"
          >
            ◀
          </button>
          <button
            type="button"
            data-no-click-sfx=""
            className="mobile-controls__btn mobile-controls__btn--right"
            onPointerDown={pressHold('KeyD')}
            onPointerUp={releaseHold('KeyD')}
            onPointerCancel={releaseHold('KeyD')}
            onLostPointerCapture={releaseHold('KeyD')}
            aria-label="Вправо"
          >
            ▶
          </button>
          <button
            type="button"
            data-no-click-sfx=""
            className="mobile-controls__btn mobile-controls__btn--down"
            onPointerDown={pressHold('KeyS')}
            onPointerUp={releaseHold('KeyS')}
            onPointerCancel={releaseHold('KeyS')}
            onLostPointerCapture={releaseHold('KeyS')}
            aria-label="Вниз"
          >
            ▼
          </button>
        </div>
      )}

      {showAction && (
        <button
          type="button"
          className="mobile-controls__action"
          onPointerDown={tapKey('KeyE')}
          aria-label="Взаимодействие (E)"
        >
          E
        </button>
      )}
    </div>
  )
}
