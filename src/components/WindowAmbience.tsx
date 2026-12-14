import { useId } from 'react'
import './WindowAmbience.css'

const snowFlakes = [
  { x: 4, delay: 0.2, duration: 4.1 },
  { x: 10, delay: 2.3, duration: 4.9 },
  { x: 16, delay: 1.1, duration: 3.8 },
  { x: 22, delay: 3.4, duration: 5.2 },
  { x: 28, delay: 0.7, duration: 4.4 },
  { x: 34, delay: 2.8, duration: 3.9 },
  { x: 41, delay: 1.6, duration: 5.0 },
  { x: 47, delay: 3.9, duration: 4.2 },
  { x: 53, delay: 0.5, duration: 4.7 },
  { x: 59, delay: 2.1, duration: 3.7 },
  { x: 65, delay: 3.2, duration: 5.1 },
  { x: 71, delay: 1.4, duration: 4.3 },
  { x: 78, delay: 0.9, duration: 4.6 },
  { x: 84, delay: 2.7, duration: 3.9 },
  { x: 90, delay: 1.8, duration: 4.8 },
  { x: 95, delay: 3.6, duration: 4.2 },
] as const

const heavySnowFlakes = [
  ...snowFlakes,
  { x: 2, delay: 1.5, duration: 2.3 },
  { x: 7, delay: 0.4, duration: 2.8 },
  { x: 13, delay: 2.1, duration: 2.2 },
  { x: 19, delay: 0.9, duration: 2.6 },
  { x: 25, delay: 1.8, duration: 2.1 },
  { x: 31, delay: 0.3, duration: 2.9 },
  { x: 37, delay: 2.4, duration: 2.4 },
  { x: 44, delay: 1.2, duration: 2.2 },
  { x: 50, delay: 0.6, duration: 2.7 },
  { x: 56, delay: 1.9, duration: 2.3 },
  { x: 62, delay: 0.8, duration: 2.5 },
  { x: 68, delay: 2.2, duration: 2.1 },
  { x: 74, delay: 1.0, duration: 2.8 },
  { x: 81, delay: 0.5, duration: 2.3 },
  { x: 87, delay: 1.7, duration: 2.6 },
  { x: 93, delay: 2.5, duration: 2.2 },
  { x: 97, delay: 1.3, duration: 2.4 },
] as const

const paneClipPaths = {
  dinner: {
    main: '0,0 0.282,0 0.219,0.33 0.36,0.33 0.395,0.48 0.565,0.48 0.593,0.33 0.706,0.33 0.706,1 0,1',
    upperHeight: 0.289,
    lowerY: 0.384,
    lowerHeight: 0.616,
  },
  bedroom: {
    main: '0,0 0.282,0 0.226,0.35 0.381,0.35 0.402,0.47 0.586,0.47 0.6,0.36 0.706,0.36 0.706,1 0,1',
    upperHeight: 0.289,
    lowerY: 0.378,
    lowerHeight: 0.622,
  },
} as const

const dinnerWindows = [
  { x: 41.1, y: 23.8, delay: -2 },
  { x: 43.1, y: 24.9, delay: -7 },
  { x: 47.4, y: 25.9, delay: -5 },
  { x: 53.1, y: 23.3, delay: -3 },
  { x: 57.8, y: 25.7, delay: -8 },
]

const bedroomWindows = [
  { x: 41.1, y: 23.5, delay: -6 },
  { x: 43.5, y: 24.7, delay: -2 },
  { x: 53.2, y: 22.8, delay: -8 },
  { x: 57.7, y: 25.2, delay: -4 },
]

export function WindowAmbience({ paused, room, heavySnow = false }: {
  paused: boolean
  room: 'dinner' | 'bedroom' | 'bathroom' | 'bathroomWindow'
  heavySnow?: boolean
}) {
  const clipId = useId()
  const distantWindows = room === 'bedroom'
    ? bedroomWindows
    : room === 'bathroom' || room === 'bathroomWindow'
      ? []
      : dinnerWindows
  const clip = room === 'dinner' || room === 'bedroom' ? paneClipPaths[room] : null
  const bathroom = room === 'bathroom'
  const closeup = room === 'bathroomWindow'
  const flakes = heavySnow ? heavySnowFlakes : snowFlakes
  return (
    <div className="window-ambience" data-paused={paused} data-room={room} data-heavy-snow={heavySnow || undefined} aria-hidden="true">
      {(clip || bathroom || closeup) && (
        <svg className="window-ambience__clip-defs" width="0" height="0" aria-hidden="true">
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              {clip ? <>
                <polygon points={clip.main} />
                <rect x="0.756" y="0" width="0.244" height={clip.upperHeight} />
                <rect x="0.756" y={clip.lowerY} width="0.244" height={clip.lowerHeight} />
              </> : closeup ? <>
                {/* The close-up crops the bathroom background at (192, 14), 128 × 64. */}
                <rect x="0.328125" y="0.171875" width="0.1875" height="0.203125" />
                <rect x="0.5390625" y="0.171875" width="0.171875" height="0.203125" />
                <polygon points="0.328125,0.4375 0.7109375,0.4375 0.7109375,0.625 0.671875,0.625 0.671875,0.609375 0.6328125,0.609375 0.6328125,0.640625 0.59375,0.640625 0.59375,0.671875 0.5625,0.671875 0.5625,0.734375 0.546875,0.734375 0.546875,0.875 0.328125,0.875" />
              </> : <>
                {/* The coordinates follow the glass and foreground plant in the bathroom artwork. */}
                <rect x="0.73125" y="0.15625" width="0.075" height="0.08125" />
                <rect x="0.815625" y="0.15625" width="0.06875" height="0.08125" />
                <polygon points="0.73125,0.2625 0.884375,0.2625 0.884375,0.3375 0.86875,0.3375 0.86875,0.33125 0.853125,0.33125 0.853125,0.34375 0.8375,0.34375 0.8375,0.35625 0.825,0.35625 0.825,0.38125 0.81875,0.38125 0.81875,0.4375 0.73125,0.4375" />
              </>}
            </clipPath>
          </defs>
        </svg>
      )}
      {distantWindows.map(({ x, y, delay }) => (
        <span key={x} className="window-ambience__light"
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }} />
      ))}
      {room === 'bedroom' && (
        <div className="window-ambience__glass window-ambience__glass--main">
          <span className="window-ambience__tower">
            <span className="window-ambience__tower-beacon" />
          </span>
        </div>
      )}
      <div className="window-ambience__weather" style={bathroom || closeup ? { clipPath: `url(#${clipId})` } : undefined}>
      <div className="window-ambience__snow-field" style={clip ? { clipPath: `url(#${clipId})` } : undefined}>
        {flakes.map(({ x, delay, duration }, index) => (
          <span key={`${x}-${index}`} className="window-ambience__snow" style={{
            left: `${x}%`,
            animationDelay: `-${delay}s`,
            animationDuration: `${heavySnow ? (duration * 0.62).toFixed(2) : duration}s`,
          }} />
        ))}
      </div>
      </div>
    </div>
  )
}
