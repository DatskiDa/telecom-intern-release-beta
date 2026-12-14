import { useEffect } from 'react'

export function useSkipTransition(active: boolean, paused: boolean, onSkip: () => void) {
  useEffect(() => {
    if (!active || paused) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.code !== 'Space' && event.code !== 'Enter') || event.repeat || event.defaultPrevented) return
      event.preventDefault()
      onSkip()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [active, paused, onSkip])
}
