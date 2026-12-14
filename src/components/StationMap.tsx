import { p, inside } from '../engine/station'
const m = p.map
export function StationMap({ angle, busy, users }: { angle: number; busy: boolean; users: number }) {
  const [x, y] = m.station
  function sector(width: number) {
    const a = (width * Math.PI) / 180,
      r = m.radius,
      dx = Math.sin(a) * r,
      dy = Math.cos(a) * r
    return (
      <path
        transform={`translate(${x} ${y}) rotate(${angle})`}
        d={`M0 0 L${-dx} ${-dy} A${r} ${r} 0 0 1 ${dx} ${-dy}Z`}
        fill="#32c9ff36"
        stroke="#77eaff"
        strokeWidth="4"
      />
    )
  }
  return (
    <svg style={{ width: '100%', height: '100%' }} viewBox={m.viewBox.join(' ')} aria-label="Карта района">
      <defs>
        <pattern
          id="district"
          width="172"
          height="130"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-12)"
        >
          <path fill="#183d59" d="M5 5h162v120H5z" />
          <path fill="#27516c" d="M18 18h80v21H40v65H18zM120 32h26v72H70V80h50z" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#district)" />
      {sector(m.halfWidthDegrees)}
      {busy && sector(m.busyHalfWidthDegrees)}
      {m.streets.map(({ name, points }, i) => {
        const ok = points.every((pt) => inside(pt, angle, busy)),
          color = ok ? '#69ffcf' : '#ff967f'
        return (
          <g key={name}>
            <polyline points={points.join(' ')} stroke="#071d35" strokeWidth="38" fill="none" />
            <polyline points={points.join(' ')} stroke={color} strokeWidth="9" fill="none" />
            {points.map((pt, j) => (
              <circle
                key={j}
                cx={pt[0]}
                cy={pt[1]}
                r={inside(pt, angle, busy) ? 10 : 19}
                fill={inside(pt, angle, busy) ? '#69ffcf' : '#ff634e'}
              />
            ))}
            {Array.from({ length: Math.ceil(users / 30) }, (_, j) => {
              const pt = points[j % 3]!
              return (
                <circle
                  key={j}
                  cx={pt[0]! + (j % 2 ? 26 : -26)}
                  cy={pt[1]! + Math.floor(j / 6) * 15}
                  r="6"
                  fill={color}
                />
              )
            })}
            <text
              x={[205, 515, 830][i]}
              y={[145, 62, 162][i]}
              fill={color}
              fontSize="39"
              fontWeight="700"
              textAnchor="middle"
              stroke="#0a2136"
              strokeWidth="9"
              paintOrder="stroke"
            >
              {ok ? '✓ ' : '! '}
              {name}
            </text>
          </g>
        )
      })}
      <g transform={`translate(${x} ${y})`} stroke="#fff" strokeWidth="7" fill="none">
        <path d="M-25 32L0 -32L25 32M-18 17H18M-10 0H10M-22 -52q-19 18 0 36M22 -52q19 18 0 36" />
        <circle cy="-34" r="8" />
      </g>
    </svg>
  )
}
