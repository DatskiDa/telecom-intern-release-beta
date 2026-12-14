import { useId, useLayoutEffect, useRef, type PointerEvent } from 'react'
import { fullTurn, turnDelta } from '../engine/antennaTask'

type Grip = {
  id: number
  time: number
  x: number
  y: number
  moved: boolean
  tip: boolean
  angle: number | null
}

// Twelve internal points, cut through the handle with the even-odd fill rule.
const socket = Array.from({ length: 24 }, (_, i) => {
  const angle = i * Math.PI / 12
  const radius = i % 2 ? 19 : 23
  return `${i ? 'L' : 'M'}${282 + radius * Math.cos(angle)} ${radius * Math.sin(angle)}`
}).join('') + 'Z'

export function Spanner() {
  const metal = useId()
  const outline = 'M-48 -26Q-30 -65 10 -48L46 -22Q54 -18 66 -18H226Q243 -18 261 -31A37 37 0 1 1 261 31Q243 18 226 18H66Q54 18 46 22L10 48Q-30 65 -48 26H15L30 0L15 -26Z'
  return <g strokeLinejoin="round" stroke="#1b2b47" strokeWidth="4">
    <defs>
      <linearGradient id={metal} x2="0" y2="1">
        <stop stopColor="#7387a0" /><stop offset=".18" stopColor="#e9f2f8" />
        <stop offset=".36" stopColor="#fffdf3" /><stop offset=".55" stopColor="#becddd" />
        <stop offset=".85" stopColor="#8295ad" /><stop offset="1" stopColor="#485d7a" />
      </linearGradient>
    </defs>
    <path d={outline + socket} fillRule="evenodd" fill={`url(#${metal})`} />
    <path d="M-39 -30Q-24 -48 8 -38L45 -18M57 -13H225Q243 -13 262 -25" fill="none" stroke="#fff" strokeWidth="3" />
    <rect x="41" y="-7" width="184" height="14" rx="7" fill="#8498b1" stroke="#516781" strokeWidth="2" />
    <path d="M48 5H218" stroke="#e8eff6" strokeWidth="2" />
    <circle cx="282" r="28" fill="none" stroke="#f8fbff" strokeWidth="2" />
  </g>
}

export function AntennaWrench({ amount, paused, onTurn, onRemove }: {
  amount: number
  paused: boolean
  onTurn: (degrees: number) => void
  onRemove: () => void
}) {
  const grip = useRef<Grip | null>(null)
  useLayoutEffect(() => { if (paused) grip.current = null }, [paused])

  function point(e: PointerEvent<SVGGElement>) {
    const svg = e.currentTarget.ownerSVGElement!
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse())
    const x = p.x - 800
    const y = p.y - 450
    return Math.hypot(x, y) < 60 ? null : Math.atan2(y, x)
  }
  function start(e: PointerEvent<SVGGElement>) {
    if (paused || grip.current || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    grip.current = { id: e.pointerId, time: e.timeStamp, x: e.clientX, y: e.clientY, moved: false,
      tip: (e.target as Element).hasAttribute('data-tip'), angle: point(e) }
  }
  function move(e: PointerEvent<SVGGElement>) {
    const g = grip.current
    if (!g || g.id !== e.pointerId || paused) return
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) g.moved = true
    if (g.tip && !g.moved) return
    const next = point(e)
    if (next !== null && g.angle !== null) onTurn(turnDelta(g.angle, next))
    g.angle = next
  }
  function stop(e: PointerEvent<SVGGElement>) {
    const g = grip.current
    if (!g || g.id !== e.pointerId) return
    grip.current = null
    if (!paused && e.type === 'pointerup' && g.tip && !g.moved && e.timeStamp - g.time <= 250
      && Math.hypot(e.clientX - g.x, e.clientY - g.y) <= 8) onRemove()
  }

  return <svg className="ant-wrench" viewBox="0 50 1600 800" aria-label="Рожковый ключ">
    <g transform="translate(800 450)">
      <g transform="translate(-111 -119)">
        <rect x="-12" y="-10" width="246" height="38" rx="12" fill="#14223e" />
        {[0,1,2].map(i => <g key={i} transform={`translate(${i * 76} 0)`}>
          <rect width="70" height="18" rx="4" fill="#455873" />
          <rect width={70 * Math.min(1, Math.max(0, amount / fullTurn - i))} height="18" rx="4" fill="#ffc364" />
        </g>)}
      </g>
      <g transform={`rotate(${-amount})`} onPointerDown={start} onPointerMove={move}
        onPointerCancel={stop} onPointerUp={stop} onLostPointerCapture={stop} style={{ cursor: 'grab' }}>
        <g transform="scale(1.05)">
          <Spanner />
          <circle cx="282" r="44" stroke="white" strokeWidth="4" fill="none" />
        </g>
        <rect x="34" y="-48" width="242" height="96" fill="transparent" />
        <circle data-tip="" cx="296" r="56" fill="transparent" />
      </g>
    </g>
  </svg>
}
