import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { AirborneDust } from './AirborneDust'
import { SkipTransitionHint } from './SkipTransitionHint'
import { bedroomCeilingLamp } from '../data/roomLighting'
import './BedroomDawn.css'

const dust = [
  [43, 29, 11], [49, 34, 9], [56, 35, 14], [45, 38, 12], [53, 40, 8],
  [40, 43, 13], [58, 46, 16], [45, 48, 10], [49, 51, 12], [55, 53, 15],
  [39, 54, 10], [43, 58, 14], [57, 59, 11], [51, 62, 15], [43, 66, 16],
] as const

const ceilingLampClip = `polygon(${bedroomCeilingLamp.map(([x, y]) => `${x}% ${y}%`).join(', ')})`

export const bedroomDawnDuration = 4800
const eveningMinutes = 22 * 60 + 30
const morningMinutes = 24 * 60 + 7 * 60 + 35

export function BedroomDawn({ running, paused, onFinish }: {
  running: boolean
  paused: boolean
  onFinish: () => void
}) {
  const [elapsed, setElapsed] = useState(0)
  const elapsedRef = useRef(0)

  useEffect(() => {
    if (!running || paused) return
    let previous: number | undefined
    let frame: number
    function tick(now: number) {
      if (previous !== undefined) elapsedRef.current += Math.min(50, now - previous)
      previous = now
      setElapsed(elapsedRef.current)
      if (elapsedRef.current >= bedroomDawnDuration) onFinish()
      else frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [running, paused, onFinish])

  const progress = running ? Math.min(1, elapsed / bedroomDawnDuration) : 1
  const dawn = Math.pow(progress, 2.6)
  const minutes = Math.floor(eveningMinutes + (morningMinutes - eveningMinutes) * progress) % (24 * 60)
  const clock = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

  return <>
    <div className="bedroom-dawn__window" style={{ opacity: dawn }} aria-hidden="true"><span className="bedroom-dawn__lower-pane" /><span className="bedroom-dawn__lamp-gap" /></div>
    <div className="bedroom-dawn__fixture-correction" aria-hidden="true" />
    <div className="bedroom-dawn__sunlight" style={{ '--dawn-light': Math.max(0, (dawn - .08) / .92) } as CSSProperties} aria-hidden="true">
      <span className="bedroom-dawn__daylight" />
      <span className="bedroom-dawn__shadows" />
      <span className="bedroom-dawn__dust-field">
        <AirborneDust points={dust} paused={paused} />
      </span>
    </div>
    <div className="bedroom-dawn__ceiling-lamp" style={{ clipPath: ceilingLampClip, '--lamp-dawn': dawn } as CSSProperties} aria-hidden="true" />
    {running && <div className="bedroom-dawn__darkness" style={{ opacity: .76 * (1 - dawn) }} aria-hidden="true" />}
    {running && <div className="bedroom-dawn__clock" aria-hidden="true">
      <time dateTime={clock}>{clock}</time>
      <span>{minutes >= eveningMinutes ? 'Вечер' : minutes < 6 * 60 ? 'Ночь' : 'Утро'}</span>
    </div>}
    <SkipTransitionHint active={running} paused={paused} onSkip={onFinish} />
  </>
}
