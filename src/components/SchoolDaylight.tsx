import { useEffect, useState } from 'react'
import { SkipTransitionHint } from './SkipTransitionHint'

export const schoolLessonsDuration = 3600
const schoolStartMinutes = 8 * 60
const schoolEndMinutes = 14 * 60 + 30

export function SchoolDaylight({ phase, paused, background, onFinish }: {
  phase: 'morning' | 'lessons' | 'exit' | 'afternoon'
  paused: boolean
  background: string
  onFinish: () => void
}) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (phase !== 'lessons' || paused) return
    const timer = window.setInterval(() => setElapsed((time) => Math.min(time + 40, schoolLessonsDuration)), 40)
    return () => window.clearInterval(timer)
  }, [phase, paused])

  useEffect(() => {
    if (phase === 'lessons' && !paused && elapsed === schoolLessonsDuration) onFinish()
  }, [phase, paused, elapsed, onFinish])

  if (phase === 'morning') return null

  const progress = phase === 'lessons' ? elapsed / schoolLessonsDuration : 1
  const minutes = Math.floor(schoolStartMinutes + (schoolEndMinutes - schoolStartMinutes) * progress)
  const clock = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

  return <>
    <img className="dinner-scene__background school-daylight" style={{ opacity: progress }}
      src={background} alt="" draggable={false} aria-hidden="true" />
    {phase !== 'afternoon' && <div className="bedroom-dawn__clock" aria-label="Перемотка уроков">
      <time dateTime={clock}>{clock}</time>
    </div>}
    <SkipTransitionHint active={phase === 'lessons'} paused={paused} onSkip={onFinish} />
  </>
}
