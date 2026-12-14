import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import './PhoneCamera.css'

export interface CameraFrame { x: number; y: number }

const frameWidth = 0.34
const frameHeight = 0.48
const initialFrame: CameraFrame = { x: 0.49, y: 0.51 }
const aimStep = 0.055

const directions = {
  ArrowUp: [0, -aimStep],
  ArrowDown: [0, aimStep],
  ArrowLeft: [-aimStep, 0],
  ArrowRight: [aimStep, 0],
} as const

function framePosition({ x, y }: CameraFrame) {
  return {
    backgroundPosition: `${100 * (x - frameWidth / 2) / (1 - frameWidth)}% ${100 * (y - frameHeight / 2) / (1 - frameHeight)}%`,
    backgroundSize: `${100 / frameWidth}% ${100 / frameHeight}%`,
  }
}

export function TowerPhoto({ frame }: { frame: CameraFrame }) {
  return <div className="phone-camera__image" role="img" aria-label="Снимок телевышки" style={framePosition(frame)} />
}

export function PhoneCamera({ blocked, onCapture }: { blocked: boolean; onCapture: (frame: CameraFrame) => void }) {
  const [frame, setFrame] = useState(initialFrame)
  const viewfinder = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const towerInFrame = Math.abs(frame.x - 0.7765) <= 0.085 && frame.y <= 0.30

  useEffect(() => {
    if (blocked) drag.current = null
    else viewfinder.current?.focus({ preventScroll: true })
  }, [blocked])

  function pan(dx: number, dy: number) {
    setFrame(({ x, y }) => ({
      x: Math.max(frameWidth / 2, Math.min(1 - frameWidth / 2, x + dx)),
      y: Math.max(frameHeight / 2, Math.min(1 - frameHeight / 2, y + dy)),
    }))
  }

  function aimWithKeyboard(event: KeyboardEvent) {
    const direction = directions[event.key as keyof typeof directions]
    if (blocked || !direction) return
    event.preventDefault()
    pan(direction[0], direction[1])
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    if (blocked || drag.current?.id !== event.pointerId) return
    const { width, height } = event.currentTarget.getBoundingClientRect()
    if (!width || !height) return
    pan((drag.current.x - event.clientX) * frameWidth / width,
      (drag.current.y - event.clientY) * frameHeight / height)
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  return (
    <div className="phone-camera" onKeyDown={aimWithKeyboard}>
      <div ref={viewfinder} className="phone-camera__image phone-camera__viewfinder" data-aligned={towerInFrame}
        style={framePosition(frame)} tabIndex={blocked ? -1 : 0} role="group" aria-label="Видоискатель"
        aria-describedby="phone-camera-guide"
        onPointerDown={(event) => {
          if (blocked || event.button !== 0 || !event.isPrimary) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        }}
        onPointerMove={movePointer} onLostPointerCapture={() => { drag.current = null }}>
        <span className="phone-camera__reticle" aria-hidden="true" />
      </div>
      <p id="phone-camera-guide" className="morning-phone__hint" aria-live="polite">{towerInFrame
        ? 'Нажми круглую кнопку, чтобы снять вышку.'
        : 'Перетащи изображение или нажимай стрелки, чтобы навести камеру.'}</p>
      <p className="phone-camera__status" role="status">{towerInFrame ? 'Вышка в кадре' : 'Помести вышку в рамку'}</p>
      <button type="button" className="phone-camera__shutter" aria-label="Сделать снимок"
        data-phone-target aria-describedby="phone-camera-guide"
        disabled={blocked || !towerInFrame} onClick={() => onCapture(frame)} />
    </div>
  )
}
