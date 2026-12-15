import type { Fasteners } from '../engine/antennaTask'
import { antennaGeometry, type Orientation, type Point } from '../engine/antenna'

function Bolt({ x, y, angle = 0 }: { x: number, y: number, angle?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#303953" strokeWidth="1.8">
      <circle cy="2" r="17" fill="#26324b" opacity=".65" />
      <circle r="16.5" fill="url(#steel)" />
      <circle r="13.5" fill="#54657d" stroke="#edf4ff" strokeWidth="1" />
      <g transform={`rotate(${angle})`}>
        <path d="M-12 0 -6 -10.4H6L12 0 6 10.4H-6Z" fill="url(#bracket)" />
        <path d="M-10 0 -5 -8.6H5L10 0" fill="none" stroke="#fffbea" strokeWidth="1.4" />
        <circle r="5.6" fill="#394760" />
        <circle cy="-.6" r="4.1" fill="#a2b3c5" stroke="none" />
        <path d="M-2.7 -2L2.7 1" stroke="#53637b" strokeWidth="1.2" />
      </g>
    </g>
  )
}

function Neighbor({ transform }: { transform: string }) {
  return (
    <g transform={transform} stroke="#424e70" strokeWidth="4" strokeLinejoin="round">
      <path d="M32 437C30 580 161 624 163 461V196M75 437C85 570 182 580 182 470V190" fill="none" stroke="#344450" strokeWidth="10" />
      <rect x="149" y="-25" width="46" height="542" rx="6" fill="url(#steel)" />
      <path d="M0 5L41 -6 120 0 120 436 78 450 0 440Z" fill="#899aba" />
      <rect x="38" width="87" height="447" rx="10" fill="url(#porcelain)" />
      <path d="M10 10V430M52 12V435" stroke="#bcc8dd" strokeWidth="5" />
      <path d="M45 427H117M45 20H117" stroke="#8998b4" />
      {[74, 348].map(y => <g key={y} transform={`translate(71 ${y})`}>
        <rect width="134" height="27" rx="4" fill="url(#bracket)" />
        <path d="M2 5H132" stroke="white" />
        <Bolt x={99} y={14} />
      </g>)}
    </g>
  )
}

export function AntennaFrame() {
  return (
    <g strokeLinejoin="round">
      <defs>
        <linearGradient id="steel">
          <stop stopColor="#526180" /><stop offset=".14" stopColor="#a1b1c6" />
          <stop offset=".32" stopColor="#f9faf3" /><stop offset=".52" stopColor="#bfcede" />
          <stop offset=".82" stopColor="#788ba5" /><stop offset="1" stopColor="#465875" />
        </linearGradient>
        <linearGradient id="bracket" x2="0" y2="1">
          <stop stopColor="#f8fcff" /><stop offset=".27" stopColor="#dce6f0" />
          <stop offset=".64" stopColor="#a4b5c8" /><stop offset=".65" stopColor="#8397b0" />
          <stop offset="1" stopColor="#526783" />
        </linearGradient>
        <linearGradient id="porcelain">
          <stop stopColor="#b2c1d3" /><stop offset=".08" stopColor="#fffdf3" />
          <stop offset=".22" stopColor="#f5f7fa" /><stop offset=".88" stopColor="#e0e7f0" />
          <stop offset="1" stopColor="#a5b5cd" />
        </linearGradient>
      </defs>
      <g stroke="#303953" strokeWidth="4">
        {[292, 623].map(y => <g key={y} transform={`translate(0 ${y})`}>
          <path d="M-10 -58L270 -41V-17L-10 -35ZM960 0L1610 -50V-27L960 26Z" fill="#e1e1ea" />
          <path d="M-10 -35L270 -17V14L-10 -4ZM960 26L1610 -27V4L960 59Z" fill="#7583a1" />
          <path d="M-10 -8L270 10M960 54L1610 0" fill="none" stroke="#536679" strokeWidth="6" />
        </g>)}
        <path d="M1124 655L1555 262H1600L1170 655Z" fill="#8da1b1" />
        <path d="M1124 655L1555 262" stroke="#d7e1e6" strokeWidth="9" />
        <path d="M996 944V463Q996 434 1032 433L1650 382M1013 944V472Q1013 452 1036 451L1650 400" stroke="#202943" fill="none" strokeWidth="13" />
        <path d="M992 944V463Q992 434 1032 430L1650 379" stroke="#637587" fill="none" />
        <Neighbor transform="translate(78 118) skewY(4) scale(1.12)" />
        <Neighbor transform="translate(1516 113) skewY(-4) scale(-1.1 1.1)" />
        <rect x="924" y="106" width="72" height="850" fill="url(#steel)" />
        <ellipse cx="960" cy="106" rx="36" ry="7" fill="#dfe7ea" />
        <rect x="914" y="792" width="92" height="37" rx="5" fill="url(#steel)" />
        <Bolt x={960} y={810} />
        <rect x="931" y="738" width="57" height="38" rx="6" fill="#62788c" />
        <path d="M941 745H979V768H941Z" fill="#263e50" />
      </g>
    </g>
  )
}

// Map a local rectangle onto its projected face. The winding selects visible faces.
function face(origin: Point, right: Point, bottom: Point, width: number, height: number) {
  const a = (right[0] - origin[0]) / width
  const b = (right[1] - origin[1]) / width
  const c = (bottom[0] - origin[0]) / height
  const d = (bottom[1] - origin[1]) / height
  if (a * d - b * c <= 0) return null
  return `matrix(${a} ${b} ${c} ${d} ${origin[0]} ${origin[1]})`
}

export function AntennaPanel({ bolts, ...pose }: Orientation & { bolts: Fasteners }) {
  const { panel: p, upper, joint, anchor, lower, base, topClamp, bottomClamp } = antennaGeometry(pose)
  const rear = face(p(-75,-267,-62), p(75,-267,-62), p(-75,267,-62), 150, 534)
  const left = face(p(-75,-267,-138), p(-75,-267,-62), p(-75,267,-138), 76, 534)
  const right = face(p(75,-267,-62), p(75,-267,-138), p(75,267,-62), 76, 534)
  const top = face(p(-75,-267,-138), p(75,-267,-138), p(-75,-267,-62), 150, 76)
  const bottom = face(p(-75,267,-62), p(75,267,-62), p(-75,267,-138), 150, 76)

  return (
    <g stroke="#303953" strokeWidth="4" strokeLinejoin="round">
      {[-48, 0, 48].map((offset, i) => {
        const [x,y] = p(offset, 255, -60)
        const loop = y + 180 - i * 31
        const cable = `M${x} ${y} C${x} ${loop} ${915-i*16} ${loop} ${915-i*16} 786 Q${915-i*16} 757 946 757`
        return <g key={offset} fill="none" pointerEvents="none">
          <path d={cable} stroke="#182038" strokeWidth="13" />
          <path d={cable} stroke="#516182" strokeWidth="4" />
        </g>
      })}
      {(left || right) && <g transform={left || right!}>
        <rect width="76" height="534" rx="7" fill="#8595b7" />
        <path d="M12 5V529M66 5V529" stroke="#cbd4e6" strokeWidth="4" />
        <path d="M18 5V529" stroke="#586888" strokeWidth="3.5" />
      </g>}
      {(top || bottom) && <rect transform={top || bottom!} width="150" height="76" rx="7" fill={top ? '#fffef5' : '#8298ae'} />}
      <g transform={rear!}>
        <rect width="150" height="534" rx="10" fill="url(#porcelain)" />
        <rect x="8" y="9" width="134" height="516" rx="7" stroke="#acbfcc" strokeWidth="3.5" fill="none" />
        <path d="M16 20V512M24 20V512M126 20V512M134 20V512" stroke="#bac6da" strokeWidth="4" />
        {[19, 515].map(y => [18, 132].map(x => <circle key={x} cx={x} cy={y} r="3" fill="#8498a9" />))}
        {[-48,0,48].map(x => <g key={x} transform={`translate(${75+x} 514)`}>
          <rect x="-10" width="20" height="29" rx="4" fill="url(#steel)" />
          <rect x="-12" y="8" width="24" height="10" rx="2" fill="#647b8d" />
        </g>)}
        {[-164,164].map(y => <g key={y} transform={`translate(30 ${y+231})`}>
          <rect x="6" y="9" width="94" height="74" rx="5" fill="#a6b2ca" stroke="none" />
          <rect width="90" height="72" rx="7" fill="#8297a9" />
          <rect x="4" y="2" width="82" height="62" rx="5" fill="url(#steel)" />
          <path d="M10 11H80M10 55H80" stroke="#74899a" strokeWidth="4" />
          {[12, 54].map(row => [12, 78].map(col =>
            <g key={row + '-' + col} transform={`translate(${col} ${row})`} strokeWidth="1.6">
              <circle r="5" fill="url(#bracket)" />
              <path d="M-2 0H2M0 -2V2" />
            </g>
          ))}
        </g>)}
      </g>
      <g pointerEvents="none">
        {[topClamp, bottomClamp].map(([x,y]) =>
          <g key={y} transform={`translate(${x} ${y})`}>
            <rect x="-48" y="-22" width="96" height="44" rx="6" fill="url(#steel)" />
            <path d="M-44 -17H44" stroke="#fff" strokeWidth="2" opacity=".75" />
            <path d="M-44 17H44" stroke="#465b76" strokeWidth="3" />
            <rect x="30" y="-18" width="10" height="36" rx="2" fill="url(#bracket)" strokeWidth="2" />
          </g>
        )}
        <Link from={topClamp} to={anchor} />
        <Link from={anchor} to={base} />
        <Link from={bottomClamp} to={lower} />
        <Link from={anchor} to={joint} />
        <Link from={joint} to={upper} />
        {[upper, lower, anchor].map(([x,y], i) => <Bolt key={i} x={x} y={y} />)}
        <Bolt x={joint[0]} y={joint[1]} angle={-bolts.tilt} />
        <Bolt x={bottomClamp[0]} y={bottomClamp[1]} angle={-bolts.yaw} />
      </g>
    </g>
  )
}

function Link({ from, to }: { from: Point, to: Point }) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]) * 180 / Math.PI
  return <g transform={`translate(${from}) rotate(${angle})`}>
    <rect x="-12" y="-10" width={length+24} height="26" rx="12" fill="#334561" opacity=".6" />
    <rect x="-12" y="-12" width={length+24} height="24" rx="12" fill="url(#bracket)" strokeWidth="3" />
    <path d={`M0 -8H${length}`} stroke="#fff" strokeWidth="2" />
    {length > 58 && <rect x="21" y="-3" width={length-42} height="6" rx="3" fill="#90a5bb" stroke="#687e98" strokeWidth="1.5" />}
  </g>
}

function AxisHint({ point: [x,y], vertical = false }: { point: Point, vertical?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${vertical ? 90 : 0})`}>
      <circle r="23" fill="none" stroke="#413652" strokeWidth="9" />
      <circle r="23" fill="none" stroke="#ffc34e" strokeWidth="5.5" />
      <rect x="30" y="-22" width="44" height="44" rx="8" fill="#ecf4ff" stroke="#263958" strokeWidth="3" />
      <path d="M38 0H66M46 -8L38 0 46 8M58 -8L66 0 58 8" fill="none"
        stroke="#183a61" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

export function AntennaHints(pose: Orientation) {
  const { joint, bottomClamp } = antennaGeometry(pose)
  return (
    <g pointerEvents="none">
      <AxisHint point={joint} vertical />
      <AxisHint point={bottomClamp} />
    </g>
  )
}
