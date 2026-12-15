import { useState, useSyncExternalStore } from 'react'

export async function enterFullscreen(): Promise<boolean> {
  if (document.fullscreenElement) return true
  if (!document.documentElement.requestFullscreen) return false
  try {
    await document.documentElement.requestFullscreen()
    return true
  } catch {
    return false
  }
}

function subscribe(listener: () => void) {
  document.addEventListener('fullscreenchange', listener)
  return () => document.removeEventListener('fullscreenchange', listener)
}

function isFullscreen() {
  return Boolean(document.fullscreenElement)
}

export function FullscreenButton() {
  const fullscreen = useSyncExternalStore(subscribe, isFullscreen, () => false)
  const [unavailable, setUnavailable] = useState(false)

  async function toggle() {
    setUnavailable(false)
    if (fullscreen) {
      try {
        await document.exitFullscreen()
      } catch {
        setUnavailable(true)
      }
    } else {
      setUnavailable(!await enterFullscreen())
    }
  }

  return (
    <>
      <button type="button" onClick={() => void toggle()}>
        {fullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
      </button>
      {unavailable && <p role="status">Браузер не разрешил сменить режим экрана.</p>}
    </>
  )
}
