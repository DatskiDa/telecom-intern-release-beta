import { useSkipTransition } from '../hooks/useSkipTransition'
import './SkipTransitionHint.css'

export function DeveloperCaseSkip({ onSkip }: { onSkip: () => void }) {
  return <button type="button" className="skip-transition-hint developer-case-skip" onClick={onSkip}>
    Пропустить кейс
  </button>
}

export function SkipTransitionHint({ active, paused, onSkip, label = 'Пропустить' }: {
  active: boolean
  paused: boolean
  onSkip: () => void
  label?: string
}) {
  useSkipTransition(active, paused, onSkip)
  if (!active) return null
  return (
    <button
      type="button"
      className="skip-transition-hint"
      disabled={paused}
      aria-keyshortcuts="Space Enter"
      onClick={onSkip}
    >
      {label} <kbd>Space</kbd>
    </button>
  )
}
