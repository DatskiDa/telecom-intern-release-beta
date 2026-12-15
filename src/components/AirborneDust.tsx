import type { CSSProperties } from 'react'
import './AirborneDust.css'

export type DustPoint = readonly [x: number, y: number, seconds: number]

export function AirborneDust({ points, paused }: { points: readonly DustPoint[]; paused: boolean }) {
  return <span className="airborne-dust" data-paused={paused} aria-hidden="true">
    {points.map(([x, y, seconds], index) => <i key={`${x}:${y}`} style={{
      left: `${x}%`, top: `${y}%`, animationDuration: `${seconds}s`, animationDelay: `-${index * 1.7}s`,
      '--dust-drift': index % 2 ? '1.9cqw' : '-1.25cqw',
      '--dust-size': index % 4 === 0 ? 'clamp(1.5px, .24cqw, 3px)' : 'clamp(1px, .16cqw, 2px)',
      '--dust-opacity': index % 4 === 0 ? .58 : .38,
    } as CSSProperties} />)}
  </span>
}
