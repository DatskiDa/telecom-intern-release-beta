import { useState, useRef, useEffect, type ReactNode, type PointerEvent } from 'react'
import { apartment, valid, type Point } from '../engine/homeWifi'
import { feedback } from '../data/wifiStory'

const icons = [
  'M-21 -16H11V8H-21Z M-5 8V16M-14 16H4 M17 -16H24V16H17Z',
  'M-18 -14H18V10H-18Z M-18 10L-24 16H24L18 10',
  'M-23 -15H23V12H-23Z M-11 12L-16 18M11 12L16 18',
  'M-21 -13H8V8H-21Z M8 -4L22 -11V7L8 1 M-6 8V17H-18',
  'M-13 -21H13V21H-13Z M-3 15H3',
  'M-22 0H22V16H-22Z M-18 0V-19 M18 0V-19 M-14 8H-11 M-4 8H-1 M-11 -15Q0 -25 11 -15 M-5 -9Q0 -14 5 -9',
]
export function Blueprint({
  children,
  selected,
  pick,
}: {
  children?: ReactNode
  selected?: number
  pick?: (i: number) => void
}) {
  return (
    <svg className="wf-plan" viewBox="-12 -12 924 584">
      {apartment.rooms.map(({ name, box: [x, y, r, b], extension }, i) => (
        <g key={name} onClick={() => pick?.(i)} fill={selected === i ? '#16537d' : 'transparent'}>
          <rect x={x} y={y} width={r - x} height={b - y} />
          {extension && <rect x={480} y={300} width={60} height={50} />}
          <text x={(x + r) / 2} y={y + 44} textAnchor="middle" fill="#def4ff" fontSize="26" fontWeight="600">
            {name}
          </text>
        </g>
      ))}
      <g pointerEvents="none" fill="none" stroke="#5084ac" strokeWidth="3">
        <path d="M25 86H199V180H25Z M84 195H140V233H84Z M320 92H459V186H320Z M370 197H413V230H370Z M468 73H525V215H468Z M468 118H525 M475 82H518V108H475Z M764 78H875V222H764Z M513 484H590V539H513Z M551 484V539 M522 493H543V530H522Z M802 370H879V538H802Z M802 477H879 M817 490H865V526H817Z M660 410H780V526H660Z M610 439H646V496H610Z" />
        <rect x="578" y="71" width="93" height="158" rx="14" />
        <path d="M602 71V229M602 93H671M602 207H671M602 150H671" />
        <path d="M174 300V226A74 74 0 0 1 248 300 M350 300V225A75 75 0 0 1 425 300 M540 245H615A75 75 0 0 1 540 320 M480 470H560A80 80 0 0 0 480 390 M0 542H98A98 98 0 0 0 0 444" />
        <path d="M0 444V0H900V560H0V542" stroke="#96d9ff" strokeWidth="9" />
        {apartment.walls.map(([x, y, r, b, k], i) => (
          <line key={i} x1={x} y1={y} x2={r} y2={b} stroke="#96d9ff" strokeWidth={k === 'thin' ? 6 : 12} />
        ))}
      </g>
      {children}
    </svg>
  )
}
const bubbles = [
  [6, 280],
  [296, 294],
  [600, 294],
  [4, 346],
  [548, 346],
] as const
export type Reading = { at: Point; text: string }
export default function WifiPlan({
  router,
  moving,
  move,
  select,
  room,
  selected,
  complaints,
  reading,
  highlight,
}: {
  router: Point
  moving: boolean
  move: (p?: Point) => void
  select: (i: number) => void
  room: (i: number) => void
  selected: number
  complaints: number[]
  reading: Reading | null
  highlight: number
}) {
  const [ghost, set] = useState<Point | null>(null)
  const drag = useRef<number | null>(null)
  const suppressClick = useRef(false)
  function cancel() {
    drag.current = null
    set(null)
  }
  useEffect(() => {
    if (!moving) cancel()
  }, [moving])
  function point(e: PointerEvent<SVGGElement>): Point {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.ownerSVGElement!.getScreenCTM()!.inverse(),
    )
    return [p.x, p.y]
  }
  const [rx, ry] = ghost ?? router
  return (
    <Blueprint selected={selected} pick={room}>
      {[...apartment.devices, { name: 'Роутер', at: [rx, ry] }].map(({ name, at: [x, y] }, i) => {
        const active = i === 5 && moving
        return (
          <g
            key={name}
            role="button"
            aria-label={name}
            transform={'translate(' + x + ' ' + y + ')'}
            className={'wf-icon ' + (active || highlight === i ? 'lit' : '')}
            onClick={() => {
              if (!active && !suppressClick.current) select(i)
            }}
            onPointerDown={(e) => {
              suppressClick.current = active
              if (active && e.isPrimary) {
                drag.current = e.pointerId
                e.currentTarget.setPointerCapture(e.pointerId)
              }
            }}
            onPointerMove={(e) => {
              if (drag.current === e.pointerId) set(point(e))
            }}
            onLostPointerCapture={(e) => {
              if (drag.current === e.pointerId) {
                cancel()
                move()
              }
            }}
            onPointerUp={(e) => {
              if (drag.current !== e.pointerId) return
              const p = point(e)
              cancel()
              move(ghost && valid(p) ? p : undefined)
            }}
          >
            <circle r="42" fill="transparent" />
            <circle
              r="33"
              fill={i === 5 ? '#774725' : '#104777'}
              stroke={i === 5 ? '#ffcd76' : '#64e1ff'}
              strokeWidth="3"
            />
            <path
              d={icons[i]}
              fill="none"
              stroke="white"
              strokeWidth="3.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        )
      })}
      <g pointerEvents="none">
        {complaints.map((i) => {
          const [x, y] = apartment.devices[i]!.at,
            [left, width] = bubbles[i]!
          return (
            <g key={i}>
              <path d={'M' + (x - 12) + ' ' + (y - 42) + 'h24l-12 13Z'} fill="#fff5df" />
              <foreignObject x={left} y={y - 134} width={width} height="94">
                <div className="wf-bubble">{feedback[i]![0]}</div>
              </foreignObject>
            </g>
          )
        })}
        {reading && (
          <g transform={'translate(' + reading.at.join(' ') + ')'}>
            <circle r="8" fill="#fff" />
            {reading.text ? (
              <foreignObject
                x={Math.max(5 - reading.at[0], Math.min(630 - reading.at[0], -132))}
                y={reading.at[1] < 58 ? 15 : -58}
                width="265"
                height="45"
              >
                <div className="wf-bubble">{reading.text}</div>
              </foreignObject>
            ) : (
              [0, 1, 2].map((i) => (
                <circle
                  key={i}
                  className="wf-wave"
                  style={{ animationDelay: i * 0.33 + 's' }}
                  r="8"
                  fill="none"
                  stroke="#65ffff"
                  strokeWidth="4"
                />
              ))
            )}
          </g>
        )}
      </g>
    </Blueprint>
  )
}
