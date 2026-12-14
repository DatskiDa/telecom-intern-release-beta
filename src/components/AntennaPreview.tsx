import type { Fasteners } from '../engine/antennaTask'
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { dragPanel, type Orientation } from '../engine/antenna'
import { paintDistrict } from './AntennaDistrict'
import { AntennaFrame, AntennaHints, AntennaPanel } from './AntennaPanel'

export default function AntennaPreview() {
  const [pose, setPose] = useState({ yaw: 0, tilt: 0 })
  return <AntennaView pose={pose} onDrag={(dx, dy) => setPose(previous => dragPanel(previous, dx, dy))} />
}

export function AntennaView({ pose, bolts = { yaw: 0, tilt: 0 }, onDrag, disabled = false, hints = true }: {
  pose: Orientation
  bolts?: Fasteners
  onDrag: (dx: number, dy: number) => void
  disabled?: boolean
  hints?: boolean
}) {
  const drag = useRef<{ id: number, x: number, y: number } | null>(null)

  const district = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    paintDistrict(district.current!.getContext('2d')!)
  }, [])

  useLayoutEffect(() => {
    if (disabled) drag.current = null
  }, [disabled])

  function start(event: PointerEvent<SVGGElement>) {
    if (disabled || drag.current || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function move(event: PointerEvent<SVGGElement>) {
    const last = drag.current
    if (disabled || event.pointerId !== last?.id) return
    const scale = event.currentTarget.getScreenCTM()!.a
    const dx = (event.clientX - last.x) / scale
    const dy = (event.clientY - last.y) / scale
    last.x = event.clientX
    last.y = event.clientY
    onDrag(dx, dy)
  }

  function stop(event: PointerEvent<SVGGElement>) {
    if (event.pointerId === drag.current?.id) drag.current = null
  }

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#142438', touchAction: 'none', userSelect: 'none' }}>
      <canvas ref={district} width="480" height="270" style={pixelLayer} />
      <svg viewBox="0 0 1600 900"
        aria-label="Настройка антенны" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <AntennaFrame />
        <g style={{ cursor: 'grab' }} onPointerDown={start} onPointerMove={move}
          onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}>
          <AntennaPanel {...pose} bolts={bolts} />
        </g>
        {hints && <AntennaHints {...pose} />}
      </svg>
    </div>
  )
}

const pixelLayer = {
  position: 'absolute', inset: 0, margin: 'auto', width: 'var(--ant-art-width, min(100vw, 177.777778vh))',
  height: 'var(--ant-art-height, min(100vh, 56.25vw))', imageRendering: 'pixelated',
} as const
