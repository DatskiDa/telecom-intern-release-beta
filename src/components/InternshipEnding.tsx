import { useCallback, useEffect, useRef, useState } from 'react'
import andrey from '../assets/case-02/andrey.png'
import officeLobby from '../assets/office/farewell-lobby.jpg'
import { endingTiming, farewellBeats, finalLine, type EndingStep } from '../data/internshipEnding'
import { heroName } from '../data/heroIdentity'
import { easeOutCubic, finalAnimationFrame, segmentProgress } from '../engine/internshipEnding'
import { homeHeroSprites } from '../data/heroSprites'
import { useGameStore } from '../store/gameStore'
import type { CenterVisit } from '../types/engine'
import { VNDialogBox } from './VNDialogBox'
import './InternshipEnding.css'

type Pt = readonly [number, number]

interface NetworkStream {
  readonly from: Pt
  readonly ctrl: Pt
  readonly to: Pt
  readonly roadFrom: Pt
  readonly roadCtrl: Pt
  readonly roadTo: Pt
  readonly start: number
  readonly end: number
  readonly major?: boolean
}

const STARS: readonly (readonly [number, number, number, number, number])[] = [
  [54, 44, 1.4, 0.2, 3.8], [118, 92, 1.1, 1.4, 4.6], [176, 38, 1.8, 0.8, 3.2], [234, 118, 1.0, 2.3, 5.0],
  [292, 62, 1.5, 1.9, 3.9], [348, 142, 1.2, 0.5, 4.4], [408, 48, 1.7, 2.7, 3.5], [462, 98, 1.1, 1.1, 4.8],
  [526, 34, 1.9, 0.4, 3.1], [584, 86, 1.2, 2.1, 4.2], [648, 52, 1.6, 1.3, 3.7], [712, 108, 1.1, 2.8, 4.5],
  [774, 42, 1.8, 0.9, 3.4], [836, 94, 1.2, 1.8, 4.7], [898, 56, 1.5, 0.3, 3.9], [964, 114, 1.3, 2.4, 4.1],
  [1028, 44, 1.9, 1.5, 3.3], [1086, 88, 1.1, 0.7, 4.9], [1148, 54, 1.6, 2.2, 3.6], [1214, 102, 1.3, 1.2, 4.3],
  [86, 168, 1.2, 2.5, 4.2], [156, 198, 1.0, 0.6, 5.1], [248, 174, 1.4, 1.7, 3.8], [326, 214, 1.1, 2.9, 4.5],
  [424, 178, 1.5, 0.9, 3.7], [496, 152, 1.2, 2.0, 4.4], [568, 188, 1.0, 1.3, 5.0], [678, 164, 1.3, 0.4, 4.1],
  [748, 192, 1.1, 2.6, 4.6], [818, 154, 1.5, 1.0, 3.8], [1052, 164, 1.4, 2.3, 4.0], [1124, 194, 1.1, 0.8, 4.7],
  [1192, 158, 1.6, 1.6, 3.5], [1248, 212, 1.2, 2.7, 4.3], [36, 232, 1.1, 1.1, 4.8], [202, 256, 1.3, 2.2, 4.0],
  [382, 248, 1.1, 0.3, 4.9], [612, 224, 1.4, 1.8, 3.6], [792, 236, 1.2, 0.7, 4.2], [1088, 244, 1.3, 2.1, 3.9],
]

const SNOWFLAKES: readonly (readonly [number, number, number, number, number])[] = [
  [45, 2.2, 11.5, 0.4, 0.62], [108, 1.5, 14.8, 3.2, 0.42], [164, 2.5, 10.2, 6.1, 0.7], [228, 1.6, 15.6, 1.8, 0.44],
  [284, 2.1, 12.1, 8.4, 0.58], [346, 1.4, 16.4, 4.7, 0.38], [412, 2.4, 10.9, 2.3, 0.66], [476, 1.7, 13.9, 9.1, 0.46],
  [538, 2.0, 12.4, 5.5, 0.55], [602, 1.5, 15.2, 0.9, 0.4], [668, 2.6, 9.8, 7.2, 0.72], [734, 1.6, 14.4, 3.8, 0.44],
  [798, 2.2, 11.8, 10.1, 0.6], [864, 1.4, 16.0, 6.6, 0.38], [928, 2.3, 10.7, 1.5, 0.64], [994, 1.7, 14.1, 8.8, 0.48],
  [1058, 2.1, 12.6, 4.2, 0.56], [1124, 1.5, 15.8, 7.9, 0.42], [1188, 2.4, 11.1, 2.9, 0.68], [1244, 1.8, 13.5, 9.6, 0.5],
  [82, 1.9, 13.0, 6.9, 0.5], [312, 2.3, 10.5, 11.2, 0.62], [568, 1.8, 13.7, 3.1, 0.48], [834, 2.5, 9.9, 5.8, 0.68],
  [1092, 1.9, 12.9, 0.7, 0.52], [192, 1.4, 16.2, 8.3, 0.36], [448, 2.1, 11.6, 7.4, 0.56], [704, 1.5, 15.0, 2.1, 0.42],
]

const NETWORK_STREAMS: readonly NetworkStream[] = [
  // Main trunk: Tower crown -> Telecom center mast -> morphs into inner-right glowing road guide
  { from: [936, 198], ctrl: [768, 178], to: [600, 304], roadFrom: [782, 720], roadCtrl: [704, 548], roadTo: [646, 408], start: 0.0, end: 0.42, major: true },
  // Tower -> Telecom center plaza -> morphs into right road edge
  { from: [936, 266], ctrl: [785, 352], to: [600, 444], roadFrom: [984, 720], roadCtrl: [786, 544], roadTo: [653, 408], start: 0.08, end: 0.48, major: true },
  // Telecom center -> Apartment block -> morphs into inner-left glowing road guide
  { from: [600, 304], ctrl: [452, 268], to: [308, 356], roadFrom: [498, 720], roadCtrl: [576, 548], roadTo: [634, 408], start: 0.24, end: 0.66 },
  // Telecom center -> Foreground left cottage -> morphs into left road edge
  { from: [548, 456], ctrl: [384, 496], to: [204, 542], roadFrom: [296, 720], roadCtrl: [494, 544], roadTo: [627, 408], start: 0.34, end: 0.78 },
  // Apartment block -> Far-left cottage -> morphs into outer-left snowy shoulder line
  { from: [308, 378], ctrl: [224, 368], to: [148, 434], roadFrom: [132, 720], roadCtrl: [432, 542], roadTo: [621, 408], start: 0.44, end: 0.86 },
  // Tower -> Far-right cottages -> morphs into outer-right snowy shoulder line
  { from: [936, 286], ctrl: [1044, 336], to: [1114, 452], roadFrom: [1148, 720], roadCtrl: [848, 542], roadTo: [659, 408], start: 0.28, end: 0.74 },
]

const DISTRICT_NODES: readonly (readonly [number, number, number])[] = [
  [936, 198, 0.02],
  [600, 304, 0.38],
  [600, 444, 0.45],
  [308, 356, 0.62],
  [204, 542, 0.74],
  [148, 434, 0.82],
  [1114, 452, 0.7],
]

// [x, y, width, height, wakeAt]
const DISTRICT_WINDOWS: readonly (readonly [number, number, number, number, number])[] = [
  // Telecom Center (wakes up first)
  [488, 364, 24, 24, 0.36], [526, 364, 24, 24, 0.39], [568, 364, 64, 24, 0.41], [648, 364, 24, 24, 0.43], [686, 364, 24, 24, 0.45],
  [488, 412, 24, 28, 0.44], [526, 412, 24, 28, 0.47], [648, 412, 24, 28, 0.48], [686, 412, 24, 28, 0.50],
  // Apartment block (left-mid)
  [248, 368, 18, 20, 0.58], [280, 368, 18, 20, 0.63], [312, 368, 18, 20, 0.60], [344, 368, 18, 20, 0.66],
  [248, 404, 18, 20, 0.64], [280, 404, 18, 20, 0.61], [344, 404, 18, 20, 0.68],
  [248, 440, 18, 20, 0.67], [312, 440, 18, 20, 0.65], [344, 440, 18, 20, 0.71],
  // Far-left cottage
  [104, 452, 16, 18, 0.78], [136, 452, 16, 18, 0.81], [168, 452, 16, 18, 0.84], [136, 418, 16, 14, 0.85],
  // Foreground-left cottage
  [158, 566, 18, 22, 0.72], [194, 566, 18, 22, 0.75], [230, 566, 18, 22, 0.77],
  // Far-right cottages
  [1066, 464, 16, 18, 0.68], [1096, 464, 16, 18, 0.71], [1126, 464, 16, 18, 0.74],
  [1178, 488, 15, 17, 0.76], [1206, 488, 15, 17, 0.79],
]

const PINE_TREES: readonly (readonly [number, number, number])[] = [
  [18, 448, 0.96], [44, 458, 1.24], [72, 464, 0.84], [406, 470, 0.98], [434, 476, 0.78],
  [756, 468, 0.92], [786, 476, 1.14], [818, 482, 0.76], [1016, 484, 0.98], [1040, 488, 0.76],
  [1156, 496, 0.94], [1246, 514, 1.16],
]

// Layered organic winter forest silhouettes along left & right sides of the dawn highway
const HORIZON_FOREST_FAR: readonly (readonly [number, number, number])[] = [
  [26, 434, 0.56], [62, 430, 0.72], [96, 428, 0.6], [136, 424, 0.78], [176, 422, 0.54],
  [218, 420, 0.68], [258, 418, 0.52], [298, 417, 0.62], [338, 415, 0.46], [376, 414, 0.5],
  [416, 413, 0.36], [454, 412, 0.3], [492, 411, 0.24],
  [788, 411, 0.24], [826, 412, 0.3], [864, 413, 0.38], [904, 414, 0.48], [944, 416, 0.52],
  [1036, 418, 0.64], [1078, 421, 0.58], [1118, 424, 0.76], [1160, 427, 0.62], [1202, 430, 0.8], [1246, 434, 0.66],
]

const HORIZON_FOREST_MID: readonly (readonly [number, number, number])[] = [
  // Left woodland cluster receding into the snow
  [14, 624, 2.05], [58, 594, 1.68], [94, 576, 1.38], [134, 554, 1.52], [166, 536, 1.12],
  [208, 514, 1.24], [244, 496, 0.94], [286, 478, 1.02], [326, 462, 0.76], [364, 450, 0.82],
  [404, 438, 0.58], [446, 428, 0.46], [486, 421, 0.34],
  // Right woodland cluster receding into the snow
  [1266, 624, 2.05], [1222, 594, 1.68], [1186, 576, 1.38], [1146, 554, 1.52], [1114, 536, 1.12],
  [1072, 514, 1.24], [1036, 496, 0.94], [994, 478, 1.02], [954, 462, 0.76], [916, 450, 0.82],
  [876, 438, 0.58], [834, 428, 0.46], [794, 421, 0.34],
]

const ROADSIDE_LAMPS: readonly (readonly [number, number, number, number])[] = [
  // [baseX, baseY, height, side (-1 left, 1 right)]
  [224, 662, 102, -1], [358, 554, 68, -1], [456, 488, 44, -1], [526, 446, 28, -1],
  [1056, 662, 102, 1], [922, 554, 68, 1], [824, 488, 44, 1], [754, 446, 28, 1],
]

const RISING_MOTES: readonly (readonly [number, number, number, number])[] = [
  [520, 620, 2.2, 0.3], [566, 560, 1.8, 1.4], [608, 650, 2.5, 2.2], [640, 520, 2.0, 0.8],
  [674, 610, 2.4, 3.1], [718, 570, 1.7, 1.9], [760, 640, 2.1, 4.0], [588, 488, 1.6, 2.7],
  [692, 496, 1.9, 0.5], [636, 680, 2.6, 3.6], [472, 664, 1.8, 1.1], [808, 658, 2.0, 2.5],
]

function lerp(start: number, end: number, t: number) {
  return start + (end - start) * t
}

function quadPoint(p0: Pt, pc: Pt, p1: Pt, t: number): Pt {
  const u = 1 - t
  return [
    u * u * p0[0] + 2 * u * t * pc[0] + t * t * p1[0],
    u * u * p0[1] + 2 * u * t * pc[1] + t * t * p1[1],
  ]
}

function PineTree({ x, y, scale, fill, snow }: { x: number; y: number; scale: number; fill: string; snow?: boolean }) {
  const w = 22 * scale
  const h = 58 * scale
  return <g>
    <g fill={fill}>
      <polygon points={`${x},${y - h} ${x - w * 0.55},${y - h * 0.56} ${x + w * 0.55},${y - h * 0.56}`} />
      <polygon points={`${x},${y - h * 0.74} ${x - w * 0.8},${y - h * 0.28} ${x + w * 0.8},${y - h * 0.28}`} />
      <polygon points={`${x},${y - h * 0.44} ${x - w},${y} ${x + w},${y}`} />
    </g>
    {snow && scale >= 0.65 && (
      <g fill="#7fa2cc" opacity="0.24">
        <polygon points={`${x},${y - h} ${x - w * 0.34},${y - h * 0.73} ${x + w * 0.24},${y - h * 0.73}`} />
        <polygon points={`${x},${y - h * 0.74} ${x - w * 0.52},${y - h * 0.46} ${x + w * 0.36},${y - h * 0.46}`} />
      </g>
    )}
  </g>
}

function BirchTree({ x, y, scale }: { x: number; y: number; scale: number }) {
  const h = 72 * scale
  return <g stroke="#9db6d6" strokeLinecap="round" fill="none" opacity="0.55">
    <path d={`M ${x} ${y} Q ${x - 2 * scale} ${y - h * 0.5} ${x + 1 * scale} ${y - h}`} strokeWidth={2.4 * scale} />
    <path d={`M ${x} ${y - h * 0.45} L ${x - 14 * scale} ${y - h * 0.72} M ${x} ${y - h * 0.58} L ${x + 15 * scale} ${y - h * 0.82} M ${x + 1 * scale} ${y - h * 0.76} L ${x - 10 * scale} ${y - h * 0.96}`} strokeWidth={1.3 * scale} />
  </g>
}

function useEndingClock(duration: number, paused: boolean, onFinish: () => void) {
  const elapsed = useRef(0)
  const [frame, setFrame] = useState(0)

  useEffect(() => {
    if (!duration || paused) return
    let previous = performance.now()
    let request = 0
    function tick(now: number) {
      // Ignore time spent away from the tab and limit catch-up after a long frame.
      if (!document.hidden) elapsed.current = Math.min(duration, elapsed.current + Math.max(0, Math.min(now - previous, 100)))
      previous = now
      setFrame(elapsed.current)
      if (elapsed.current === duration) onFinish()
      else request = requestAnimationFrame(tick)
    }
    function syncVisibility() {
      previous = performance.now()
    }
    request = requestAnimationFrame(tick)
    document.addEventListener('visibilitychange', syncVisibility)
    return () => {
      cancelAnimationFrame(request)
      document.removeEventListener('visibilitychange', syncVisibility)
    }
  }, [duration, paused, onFinish])

  return frame
}

function OfficeLobby({ elapsed, reduced, walking, paused, entering, next, beat }: {
  elapsed: number
  reduced: boolean
  walking: boolean
  paused: boolean
  entering: boolean
  next: () => void
  beat: number
}) {
  const progress = walking ? (reduced ? 1 : elapsed / endingTiming.officeExit) : 0
  const walk = homeHeroSprites.walk.right
  const frame = Math.floor(elapsed / walk.frameDurationMs) % walk.frames.length
  const hero = walking ? walk.frames[frame] ?? homeHeroSprites.idle.right : homeHeroSprites.idle.left
  const line = walking ? null : farewellBeats[beat]
  const approach = segmentProgress(progress, .65, 1)
  return <main className="internship-ending internship-ending--office" data-paused={paused} aria-label="Входная зона главного офиса">
    <div className="internship-ending__lobby">
      <img className="internship-ending__lobby-background" src={officeLobby} alt="" draggable={false} />
      <img className="internship-ending__andrey" src={andrey} alt="Андрей" draggable={false} />
      <img className="internship-ending__hero" src={hero} alt={heroName} draggable={false}
        style={{
          left: `${57 + 25.5 * progress}%`, top: `${81 - 7 * approach}%`,
          opacity: 1 - segmentProgress(approach, .4, 1),
          transform: `translate(-50%, -100%) scale(${walking ? 1 : -1}, 1)`,
        }} />
    </div>
    {line && <VNDialogBox key={beat} thought={{ ...line, label: 'Прощание с Андреем', blocked: paused, onNext: next }} />}
    {entering && <div className="internship-ending__arrival" style={{ animationDuration: `${endingTiming.officeEntry}ms` }} aria-hidden="true" />}
    {walking && <div className="internship-ending__black" style={{ opacity: segmentProgress(progress, .85, 1) }} aria-hidden="true" />}
  </main>
}

function EndingScene({ elapsed, reduced }: { elapsed: number; reduced: boolean }) {
  const { point, rings, map, network, flash, morph, horizon } = finalAnimationFrame(elapsed)
  const roadReveal = reduced ? easeOutCubic(segmentProgress(elapsed, endingTiming.glow - 400, endingTiming.glow + 500)) : horizon
  const morphFactor = reduced ? 0 : morph
  const districtOpacity = map * (1 - easeOutCubic(segmentProgress(roadReveal, 0.08, 0.82)))
  const skyLift = Math.max(map, roadReveal)
  const districtScale = reduced ? 1 : 1.045 - 0.045 * map + 0.03 * roadReveal
  const horizonScale = reduced ? 1 : 1.04 - 0.04 * roadReveal
  const towerBeaconGlow = Math.max(0, segmentProgress(map, 0.2, 0.8))

  return <svg className="internship-ending__district" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="ending-night-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#070c1b" />
        <stop offset="38%" stopColor="#121e3b" />
        <stop offset="72%" stopColor="#252c54" />
        <stop offset="100%" stopColor="#35315c" />
      </linearGradient>
      <radialGradient id="ending-dawn-sky" cx="50%" cy="57%" r="64%">
        <stop offset="0%" stopColor="#ffe1a8" stopOpacity="0.95" />
        <stop offset="22%" stopColor="#84dff6" stopOpacity="0.54" />
        <stop offset="52%" stopColor="#223661" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#080d1d" stopOpacity="0.98" />
      </radialGradient>
      <linearGradient id="ending-aurora-1" x1="0%" y1="0%" x2="100%" y2="20%">
        <stop offset="0%" stopColor="#4ee3f5" stopOpacity="0" />
        <stop offset="35%" stopColor="#52dcff" stopOpacity="0.22" />
        <stop offset="68%" stopColor="#8b7dff" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#ffd591" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="ending-ray-up" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#fff2cf" stopOpacity="0.58" />
        <stop offset="38%" stopColor="#93e9ff" stopOpacity="0.22" />
        <stop offset="82%" stopColor="#4aa6d6" stopOpacity="0.04" />
        <stop offset="100%" stopColor="#4aa6d6" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="ending-horizon-mist" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#b9eeff" stopOpacity="0" />
        <stop offset="50%" stopColor="#d8f1ff" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#8ec4e6" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="ending-snow-ground" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1b2949" />
        <stop offset="45%" stopColor="#121d36" />
        <stop offset="100%" stopColor="#091022" />
      </linearGradient>
      <linearGradient id="ending-horizon-snow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#273c61" />
        <stop offset="34%" stopColor="#162441" />
        <stop offset="100%" stopColor="#080f1f" />
      </linearGradient>
      <linearGradient id="ending-road-surface" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffe5b5" stopOpacity="0.9" />
        <stop offset="18%" stopColor="#6dcfe8" stopOpacity="0.46" />
        <stop offset="55%" stopColor="#182b47" stopOpacity="0.93" />
        <stop offset="100%" stopColor="#0b1629" stopOpacity="0.98" />
      </linearGradient>
      <linearGradient id="ending-road-shimmer" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff5d8" stopOpacity="0.92" />
        <stop offset="38%" stopColor="#92eeff" stopOpacity="0.38" />
        <stop offset="100%" stopColor="#38a6cf" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="ending-horizon-sun" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff9e8" stopOpacity="1" />
        <stop offset="28%" stopColor="#ffd995" stopOpacity="0.76" />
        <stop offset="62%" stopColor="#6edbf7" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#6edbf7" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="ending-lamp-halo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffe29f" stopOpacity="0.72" />
        <stop offset="55%" stopColor="#f7b361" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#f7b361" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="ending-beacon-halo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ff8a80" stopOpacity="0.95" />
        <stop offset="45%" stopColor="#ff4d4d" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#ff4d4d" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="ending-vignette" cx="50%" cy="48%" r="74%">
        <stop offset="56%" stopColor="#050814" stopOpacity="0" />
        <stop offset="100%" stopColor="#040711" stopOpacity="0.72" />
      </radialGradient>
      <filter id="ending-soft-glow" filterUnits="userSpaceOnUse" x="0" y="0" width="1280" height="720">
        <feGaussianBlur stdDeviation="5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id="ending-line-glow" filterUnits="userSpaceOnUse" x="0" y="0" width="1280" height="720">
        <feGaussianBlur stdDeviation="3.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id="ending-ray-blur" filterUnits="userSpaceOnUse" x="0" y="0" width="1280" height="720">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>

    {/* Base midnight & twilight sky */}
    <rect width="1280" height="720" fill="#060914" />
    <rect width="1280" height="720" fill="url(#ending-night-sky)" opacity={0.28 + 0.72 * skyLift} />
    <rect width="1280" height="720" fill="url(#ending-dawn-sky)" opacity={roadReveal * 0.94} />

    {/* Subtle drifting aurora veil across upper twilight sky */}
    <g className="internship-ending__aurora" opacity={0.28 + 0.42 * skyLift}>
      <path d="M -80 165 Q 280 86 640 158 T 1360 128 L 1360 245 Q 980 288 640 222 T -80 255 Z" fill="url(#ending-aurora-1)" />
      <path d="M -60 224 Q 340 166 720 218 T 1340 184 L 1340 278 Q 920 310 560 264 T -60 296 Z" fill="url(#ending-aurora-1)" opacity="0.62" />
    </g>

    {/* Twinkling starfield */}
    <g opacity={0.25 + 0.75 * Math.max(point, skyLift)}>
      {STARS.map(([x, y, r, delay, dur], idx) => (
        <circle
          key={idx}
          className="internship-ending__star"
          cx={x}
          cy={y}
          r={r}
          fill={idx % 5 === 0 ? '#ffe7b8' : idx % 3 === 0 ? '#b8f3ff' : '#eef7ff'}
          style={{ animationDelay: `-${delay}s`, animationDuration: `${dur}s` }}
        />
      ))}
    </g>

    {/* Phase 1: Initial Signal Spark & Concentric Radio Ripples */}
    <g opacity={Math.max(point, rings * (1 - roadReveal))}>
      {[0, 1, 2, 3, 4].map((ring) => {
        const travel = easeOutCubic(segmentProgress(rings, ring * 0.13, Math.min(1, 0.56 + ring * 0.12)))
        const radius = reduced ? 44 + ring * 44 : 8 + travel * 420
        const fadeOut = 1 - segmentProgress(travel, 0.58, 1)
        return (
          <circle
            key={ring}
            cx="640"
            cy="308"
            r={radius}
            fill="none"
            stroke={ring % 2 === 0 ? '#86eeff' : '#ffd894'}
            strokeWidth={ring === 0 ? 2.4 : 1.5}
            strokeDasharray={ring % 2 === 1 ? '6 9' : undefined}
            opacity={travel * fadeOut * (1 - roadReveal) * 0.58}
          />
        )
      })}
      <circle cx="640" cy="308" r={26 + point * 14} fill="url(#ending-horizon-sun)" opacity={point * 0.65} />
      <circle cx="640" cy="308" r={4.2} fill="#f2feff" opacity={point} filter="url(#ending-soft-glow)" />
    </g>

    {/* Phase 2: Living Snowy Town District & Iconic Telecom Tower */}
    {districtOpacity > 0.004 && (
      <g
        opacity={districtOpacity}
        transform={`translate(640 420) scale(${districtScale}) translate(-640 -420)`}
      >
        {/* Soft moonlit clouds in twilight sky */}
        <g fill="#37406b" opacity="0.28">
          <ellipse cx="220" cy="248" rx="135" ry="18" />
          <ellipse cx="305" cy="242" rx="85" ry="13" />
          <ellipse cx="1055" cy="236" rx="125" ry="16" />
        </g>

        {/* Far mountain & spruce ridge */}
        <path
          d="M 0 432 Q 170 368 360 398 T 740 382 T 1090 364 T 1280 398 L 1280 720 L 0 720 Z"
          fill="#172342"
        />
        <path
          d="M 0 462 Q 210 412 440 434 T 880 422 T 1280 444 L 1280 720 L 0 720 Z"
          fill="#111a34"
        />
        {/* Snowy terrain base */}
        <path
          d="M 0 478 Q 310 456 640 468 T 1280 486 L 1280 720 L 0 720 Z"
          fill="url(#ending-snow-ground)"
        />
        {/* Winding town road */}
        <path
          d="M -20 622 Q 290 544 632 528 T 1300 568 L 1300 620 Q 940 578 632 574 T -20 694 Z"
          fill="#0b1326"
          opacity="0.92"
        />
        <path
          d="M -20 656 Q 290 578 632 551 T 1300 594"
          fill="none"
          stroke="#5976a6"
          strokeWidth="2"
          strokeDasharray="16 20"
          opacity="0.34"
        />

        {/* Background spruce & winter birch silhouettes */}
        {PINE_TREES.map(([x, y, s], idx) => (
          <PineTree key={idx} x={x} y={y} scale={s} fill={idx % 2 === 0 ? '#0f1830' : '#14203d'} snow />
        ))}
        <BirchTree x={64} y={512} scale={1.08} />
        <BirchTree x={412} y={504} scale={0.95} />
        <BirchTree x={1156} y={528} scale={0.85} />

        {/* Far-left wooden cottage + chimney smoke */}
        <g>
          <path className="internship-ending__smoke" d="M 179 392 Q 184 374 176 356 T 186 322" fill="none" stroke="#9db6d6" strokeWidth="4" strokeLinecap="round" opacity="0.22" />
          <rect x="88" y="438" width="114" height="72" fill="#3a334d" />
          <rect x="88" y="438" width="114" height="6" fill="#272136" />
          <polygon points="74,440 145,392 216,440" fill="#252c47" />
          <path d="M 74 440 L 145 392 L 216 440" fill="none" stroke="#cfe2f7" strokeWidth="5.5" strokeLinejoin="round" />
          <rect x="172" y="394" width="14" height="24" fill="#342c44" />
        </g>

        {/* Mid-left 4-story brick apartment house */}
        <g>
          <rect x="232" y="346" width="148" height="156" fill="#463d5c" />
          <rect x="352" y="346" width="28" height="156" fill="#332c46" />
          <rect x="226" y="340" width="160" height="9" rx="2" fill="#cfe2f7" />
          <rect x="232" y="394" width="148" height="3" fill="#312a43" />
          <rect x="232" y="430" width="148" height="3" fill="#312a43" />
          <rect x="232" y="466" width="148" height="3" fill="#312a43" />
          <rect x="290" y="472" width="28" height="30" fill="#211d30" />
        </g>

        {/* Center Landmark: Warm Terracotta Telecom Center */}
        <g>
          <ellipse cx="600" cy="492" rx="145" ry="18" fill="url(#ending-lamp-halo)" opacity={0.18 + 0.25 * network} />
          <rect x="468" y="336" width="264" height="150" fill="#6f4847" />
          <rect x="708" y="336" width="24" height="150" fill="#523438" />
          {/* Roof cornice & snow cap */}
          <rect x="460" y="328" width="280" height="10" rx="2" fill="#d3e5f8" />
          <rect x="466" y="338" width="268" height="5" fill="#9a695f" />
          {/* Classical pilasters & stringcourse */}
          <rect x="474" y="343" width="8" height="143" fill="#8f6058" />
          <rect x="556" y="343" width="8" height="143" fill="#8f6058" />
          <rect x="636" y="343" width="8" height="143" fill="#8f6058" />
          <rect x="718" y="343" width="8" height="143" fill="#8f6058" />
          <rect x="468" y="398" width="264" height="5" fill="#9a695f" />
          {/* Entrance portico */}
          <polygon points="558,412 600,392 642,412" fill="#9a695f" />
          <rect x="566" y="412" width="68" height="74" fill="#523438" />
          <rect x="576" y="424" width="48" height="62" fill="#ffd995" opacity={0.35 + 0.55 * easeOutCubic(segmentProgress(network, 0.32, 0.52))} />
          <rect x="598" y="424" width="4" height="62" fill="#523438" />
          {/* Rooftop comms mast */}
          <line x1="600" y1="328" x2="600" y2="300" stroke="#a9c6e8" strokeWidth="3" />
          <line x1="588" y1="312" x2="612" y2="312" stroke="#a9c6e8" strokeWidth="2.5" />
          <circle cx="600" cy="300" r="4" fill="#8df2ff" opacity={0.4 + 0.6 * segmentProgress(network, 0.25, 0.45)} />
        </g>

        {/* Right Hero Landmark: Iconic Red-and-White Lattice Telecom Tower */}
        <g>
          <rect x="962" y="458" width="54" height="32" fill="#3a4a68" />
          <rect x="958" y="454" width="62" height="5" fill="#cfe2f7" />
          <rect x="974" y="468" width="12" height="22" fill="#233049" />
          <circle cx="1002" cy="469" r="2.6" fill="#6bf0a8" />
          <line x1="894" y1="490" x2="932" y2="178" stroke="#c8d8ec" strokeWidth="4.2" />
          <line x1="978" y1="490" x2="940" y2="178" stroke="#c8d8ec" strokeWidth="4.2" />
          <line x1="900" y1="444" x2="907" y2="386" stroke="#c8514e" strokeWidth="4.8" />
          <line x1="972" y1="444" x2="965" y2="386" stroke="#c8514e" strokeWidth="4.8" />
          <line x1="914" y1="330" x2="921" y2="272" stroke="#c8514e" strokeWidth="4.4" />
          <line x1="958" y1="330" x2="951" y2="272" stroke="#c8514e" strokeWidth="4.4" />
          <line x1="927" y1="226" x2="932" y2="178" stroke="#c8514e" strokeWidth="4.0" />
          <line x1="945" y1="226" x2="940" y2="178" stroke="#c8514e" strokeWidth="4.0" />
          <path
            d="M 896 476 H 976 M 901 434 H 971 M 907 390 H 965 M 912 346 H 960 M 918 302 H 954 M 923 260 H 949 M 928 218 H 944"
            fill="none"
            stroke="#b4c8e2"
            strokeWidth="2.4"
          />
          <path
            d="M 897 476 L 970 434 M 975 476 L 902 434 M 902 434 L 964 390 M 970 434 L 908 390 M 908 390 L 959 346 M 964 390 L 913 346 M 913 346 L 953 302 M 959 346 L 919 302 M 919 302 L 948 260 M 953 302 L 924 260 M 924 260 L 943 218 M 948 260 L 929 218"
            fill="none"
            stroke="#c8514e"
            strokeWidth="2"
            opacity="0.88"
          />
          <rect x="910" y="298" width="52" height="5" fill="#d3e3f5" />
          <rect x="918" y="216" width="36" height="5" fill="#d3e3f5" />
          <rect x="912" y="200" width="6" height="22" rx="1.5" fill="#e2eefc" />
          <rect x="954" y="200" width="6" height="22" rx="1.5" fill="#e2eefc" />
          <rect x="920" y="274" width="6" height="22" rx="1.5" fill="#e2eefc" />
          <rect x="946" y="274" width="6" height="22" rx="1.5" fill="#e2eefc" />
          <ellipse cx="912" cy="250" rx="8" ry="12" fill="#d9e7f7" stroke="#5b7296" strokeWidth="2" />
          <line x1="936" y1="178" x2="936" y2="156" stroke="#dce9f7" strokeWidth="3" />
          <circle
            className="internship-ending__beacon"
            cx="936"
            cy="155"
            r="28"
            fill="url(#ending-beacon-halo)"
            opacity={towerBeaconGlow}
          />
          <circle
            className="internship-ending__beacon"
            cx="936"
            cy="155"
            r="4.2"
            fill="#ff7872"
            opacity={towerBeaconGlow}
          />
        </g>

        {/* Far-right cozy cottages */}
        <g>
          <rect x="1052" y="452" width="104" height="62" fill="#3a334e" />
          <polygon points="1040,454 1104,412 1168,454" fill="#262d47" />
          <path d="M 1040 454 L 1104 412 L 1168 454" fill="none" stroke="#cde0f6" strokeWidth="4.5" strokeLinejoin="round" />
          <rect x="1164" y="478" width="72" height="50" fill="#2f2a42" />
          <polygon points="1156,480 1200,448 1244,480" fill="#222840" />
          <path d="M 1156 480 L 1200 448 L 1244 480" fill="none" stroke="#bdd3ec" strokeWidth="4" strokeLinejoin="round" />
        </g>

        {/* Foreground-left cozy cottage + warm snow glow */}
        <g>
          <ellipse cx="204" cy="638" rx="95" ry="14" fill="url(#ending-lamp-halo)" opacity={0.14 + 0.2 * network} />
          <rect x="140" y="548" width="128" height="86" fill="#2d2940" />
          <polygon points="124,552 204,502 284,552" fill="#1e243c" />
          <path d="M 124 552 L 204 502 L 284 552" fill="none" stroke="#c3d9f1" strokeWidth="5" strokeLinejoin="round" />
        </g>

        {/* Progressive warm windows with crisp mullions lighting up across the district */}
        {DISTRICT_WINDOWS.map(([x, y, w, h, wakeAt], idx) => {
          const lit = easeOutCubic(segmentProgress(network, wakeAt - 0.14, wakeAt + 0.08))
          return (
            <g key={idx}>
              <rect x={x} y={y} width={w} height={h} rx="1.5" fill="#21273d" />
              <rect
                x={x + 1}
                y={y + 1}
                width={w - 2}
                height={h - 2}
                rx="1"
                fill="#ffd68a"
                opacity={0.14 + 0.84 * lit}
              />
              <line x1={x + w / 2} y1={y + 1} x2={x + w / 2} y2={y + h - 1} stroke="#4e3932" strokeWidth="1.2" opacity="0.55" />
              <line x1={x + 1} y1={y + h * 0.45} x2={x + w - 1} y2={y + h * 0.45} stroke="#4e3932" strokeWidth="1.2" opacity="0.45" />
              {lit > 0.35 && (
                <circle
                  cx={x + w / 2}
                  cy={y + h / 2}
                  r={Math.max(w, h) * 0.92}
                  fill="url(#ending-lamp-halo)"
                  opacity={lit * 0.34}
                />
              )}
            </g>
          )
        })}

        {/* Cozy streetlamp warm pools & snow reflections along town avenue */}
        {[312, 464, 618, 796, 1024].map((x, idx) => {
          const y = idx === 0 ? 556 : idx === 1 ? 526 : idx === 2 ? 516 : idx === 3 ? 526 : 548
          return (
            <g key={x}>
              <ellipse cx={x} cy={y + 35} rx="22" ry="5" fill="url(#ending-lamp-halo)" opacity={0.28 + 0.22 * network} />
              <line x1={x} y1={y + 34} x2={x} y2={y} stroke="#445778" strokeWidth="2.4" />
              <circle cx={x} cy={y} r="28" fill="url(#ending-lamp-halo)" opacity={0.45 + 0.4 * network} />
              <circle cx={x} cy={y} r="2.8" fill="#fff0c7" />
            </g>
          )
        })}
      </g>
    )}

    {/* Phase 3 & 4: Dawn Horizon Vista & Open Perspective Road ("За пределами вышки") */}
    {roadReveal > 0.004 && (
      <g
        opacity={roadReveal}
        transform={`translate(640 408) scale(${horizonScale}) translate(-640 -408)`}
      >
        {/* Soft blurred crepuscular dawn rays rising cleanly upward from the horizon */}
        <g className="internship-ending__rays" filter="url(#ending-ray-blur)" opacity={0.42 * roadReveal}>
          <polygon points="640,408 380,40 505,40" fill="url(#ending-ray-up)" />
          <polygon points="640,408 565,20 715,20" fill="url(#ending-ray-up)" />
          <polygon points="640,408 775,40 900,40" fill="url(#ending-ray-up)" />
          <polygon points="640,408 160,155 290,110" fill="url(#ending-ray-up)" opacity="0.65" />
          <polygon points="640,408 990,110 1120,155" fill="url(#ending-ray-up)" opacity="0.65" />
        </g>

        {/* Radiant pre-dawn horizon glow */}
        <circle cx="640" cy="408" r="265" fill="url(#ending-horizon-sun)" opacity={0.72 + 0.24 * roadReveal} />

        {/* Distant rolling hills framing the horizon */}
        <path
          d="M 0 422 Q 200 378 440 402 L 640 408 L 840 402 Q 1080 374 1280 418 L 1280 720 L 0 720 Z"
          fill="#1b2a4a"
        />
        {/* Far distant spruce treeline silhouettes */}
        {HORIZON_FOREST_FAR.map(([x, y, s], idx) => (
          <PineTree key={idx} x={x} y={y} scale={s} fill="#162442" />
        ))}

        {/* Distant iconic telecom tower silhouette on right ridge — echoing "За пределами вышки" */}
        <g opacity={0.9}>
          <path
            d="M 976 406 L 990 322 L 994 322 L 1008 406 M 981 378 H 1003 M 985 352 H 999 M 982 378 L 998 352 M 1002 378 L 986 352 M 992 322 V 309"
            fill="none"
            stroke="#2a3d66"
            strokeWidth="2.2"
          />
          <circle className="internship-ending__beacon" cx="992" cy="308" r="15" fill="url(#ending-beacon-halo)" />
          <circle className="internship-ending__beacon" cx="992" cy="308" r="2.7" fill="#ff7872" />
        </g>

        {/* Soft glowing mist band kissing the snowy horizon */}
        <rect x="0" y="388" width="1280" height="44" fill="url(#ending-horizon-mist)" opacity="0.8" />

        {/* Snowy roadside fields with sculpted winter snowdrifts */}
        <path d="M 0 408 L 1280 408 L 1280 720 L 0 720 Z" fill="url(#ending-horizon-snow)" />
        <path d="M 0 472 Q 180 442 420 434 L 598 408 L 0 408 Z" fill="#2d446c" opacity="0.48" />
        <path d="M 1280 472 Q 1100 442 860 434 L 682 408 L 1280 408 Z" fill="#2d446c" opacity="0.48" />
        <path d="M 0 584 Q 150 546 310 542 L 130 720 L 0 720 Z" fill="#111d36" opacity="0.7" />
        <path d="M 1280 584 Q 1130 546 970 542 L 1150 720 L 1280 720 Z" fill="#111d36" opacity="0.7" />

        {/* Lush organic layered winter woodland receding toward the dawn */}
        {HORIZON_FOREST_MID.map(([x, y, s], idx) => (
          <PineTree
            key={idx}
            x={x}
            y={y}
            scale={s}
            fill={s > 1.25 ? '#0a1224' : s > 0.72 ? '#111d38' : '#192a4c'}
            snow={s > 0.85}
          />
        ))}

        {/* Sweeping perspective open road */}
        <polygon points="622,408 658,408 1148,720 132,720" fill="url(#ending-road-surface)" />
        {/* Luminous golden-cyan dawn reflection down center of road */}
        <polygon points="634,408 646,408 784,720 496,720" fill="url(#ending-road-shimmer)" opacity="0.55" />
        {/* Animated flowing center perspective road dashes */}
        <line
          className="internship-ending__road-dashes"
          x1="640"
          y1="414"
          x2="640"
          y2="720"
          stroke="#fff2cf"
          strokeWidth="3.5"
          strokeDasharray="12 24"
          opacity="0.76"
        />

        {/* Receding warm roadside streetlights + soft reflections on snowy road */}
        {ROADSIDE_LAMPS.map(([x, y, h, side], idx) => {
          const topY = y - h
          const armX = x - side * (h * 0.24)
          return (
            <g key={idx} opacity={0.9}>
              <ellipse cx={armX} cy={y + 4} rx={h * 0.36} ry={Math.max(3, h * 0.08)} fill="url(#ending-lamp-halo)" opacity="0.32" />
              <line x1={x} y1={y} x2={x} y2={topY} stroke="#1c2a46" strokeWidth={Math.max(1.4, h * 0.036)} />
              <line x1={x} y1={topY} x2={armX} y2={topY + 2} stroke="#1c2a46" strokeWidth={Math.max(1.2, h * 0.028)} />
              <circle cx={armX} cy={topY + 3} r={h * 0.44} fill="url(#ending-lamp-halo)" opacity="0.68" />
              <circle cx={armX} cy={topY + 3} r={Math.max(1.6, h * 0.04)} fill="#fff3cf" />
            </g>
          )
        })}

        {/* Floating golden-cyan starlight motes rising softly over the open road */}
        {RISING_MOTES.map(([x, y, r, delay], idx) => (
          <circle
            key={idx}
            className="internship-ending__mote"
            cx={x}
            cy={y}
            r={r}
            fill={idx % 2 === 0 ? '#ffe6a8' : '#9bf2ff'}
            style={{ animationDelay: `-${delay}s` }}
          />
        ))}
      </g>
    )}

    {/* Bridging Metaphor: Curved Luminous Network Streams smoothly weaving into the Open Road */}
    {network > 0.004 && (
      <g filter="url(#ending-line-glow)">
        {NETWORK_STREAMS.map((stream, index) => {
          const draw = easeOutCubic(segmentProgress(network, stream.start, stream.end))
          if (draw <= 0.004) return null
          const p0: Pt = [lerp(stream.from[0], stream.roadFrom[0], morphFactor), lerp(stream.from[1], stream.roadFrom[1], morphFactor)]
          const pc: Pt = [lerp(stream.ctrl[0], stream.roadCtrl[0], morphFactor), lerp(stream.ctrl[1], stream.roadCtrl[1], morphFactor)]
          const p1: Pt = [lerp(stream.to[0], stream.roadTo[0], morphFactor), lerp(stream.to[1], stream.roadTo[1], morphFactor)]
          const pathD = `M ${p0[0]} ${p0[1]} Q ${pc[0]} ${pc[1]} ${p1[0]} ${p1[1]}`
          const roadPathD = `M ${stream.roadFrom[0]} ${stream.roadFrom[1]} Q ${stream.roadCtrl[0]} ${stream.roadCtrl[1]} ${stream.roadTo[0]} ${stream.roadTo[1]}`
          const lineOpacity = (stream.major ? 0.88 : 0.64) * (1 - morphFactor * 0.22) + flash * 0.28
          const strokeColor = morphFactor > 0.55 ? '#ffe7b3' : stream.major ? '#a3f5ff' : '#7ae7ff'
          const packetT = (elapsed * 0.00055 + index * 0.19) % 1
          const packet = quadPoint(p0, pc, p1, packetT)
          const showPacket = !reduced && draw > 0.9 && morphFactor < 0.92

          if (reduced) {
            return (
              <g key={index}>
                <path d={pathD} fill="none" stroke="#8deeff" strokeWidth={stream.major ? 2.8 : 2} opacity={districtOpacity * 0.72} />
                <path d={roadPathD} fill="none" stroke="#ffe5a8" strokeWidth={stream.major ? 2.6 : 1.8} opacity={roadReveal * 0.65} />
              </g>
            )
          }

          return (
            <g key={index}>
              <path
                d={pathD}
                pathLength={1}
                fill="none"
                stroke={strokeColor}
                strokeWidth={(stream.major ? 3.2 : 2.1) + flash * 2.2}
                strokeLinecap="round"
                strokeDasharray="1"
                strokeDashoffset={1 - draw}
                opacity={Math.min(1, lineOpacity)}
              />
              {showPacket && (
                <circle
                  cx={packet[0]}
                  cy={packet[1]}
                  r={stream.major ? 4.2 : 3.2}
                  fill="#ffffff"
                  opacity={(1 - morphFactor) * 0.92}
                />
              )}
            </g>
          )
        })}

        {/* Glowing node blooms across the town */}
        {districtOpacity > 0.05 && DISTRICT_NODES.map(([nx, ny, wake], idx) => {
          const lit = easeOutCubic(segmentProgress(network, wake - 0.08, wake + 0.12))
          if (lit <= 0.01) return null
          return (
            <g key={idx} opacity={lit * districtOpacity}>
              <circle cx={nx} cy={ny} r={10 + flash * 7} fill={idx < 2 ? '#ffe19e' : '#7cebff'} opacity="0.34" />
              <circle cx={nx} cy={ny} r={3.6} fill="#f4feff" />
            </g>
          )
        })}
      </g>
    )}

    {/* Soft cinematic golden-cyan surge at the moment the town opens into the horizon */}
    {flash > 0.005 && (
      <circle
        cx="640"
        cy="408"
        r={340 + flash * 240}
        fill="url(#ending-horizon-sun)"
        opacity={flash * 0.34}
      />
    )}

    {/* Continuous gentle parallax winter snowfall */}
    <g opacity={0.45 + 0.45 * skyLift}>
      {SNOWFLAKES.map(([x, r, dur, delay, op], idx) => (
        <circle
          key={idx}
          className="internship-ending__flake"
          cx={x}
          cy="-16"
          r={r}
          fill={idx % 4 === 0 ? '#fff2d8' : '#e4f2ff'}
          style={{
            opacity: op,
            animationDuration: `${dur}s`,
            animationDelay: `-${delay}s`,
          }}
        />
      ))}
    </g>

    {/* Subtle dark vignette framing the whole shot */}
    <rect width="1280" height="720" fill="url(#ending-vignette)" />
  </svg>
}

function EndingBeat({ step, visit, paused }: { step: EndingStep; visit: CenterVisit; paused: boolean }) {
  const advance = useGameStore((state) => state.advanceEnding)
  const next = useCallback(() => advance(visit), [advance, visit])
  const beat = visit.farewellBeat ?? 0
  const duration = step === 'workFarewell' && farewellBeats[beat] === null ? endingTiming.silence
    : step === 'workExitOffice' ? endingTiming.officeExit
    : step === 'workFinalAnimation' ? endingTiming.finalLine
    : step === 'workFinalFade' ? endingTiming.fade : 0
  const elapsed = useEndingClock(duration, paused, next)
  const fade = step === 'workFinalFade' ? elapsed / endingTiming.fade : 0
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    const sync = () => setReduced(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  if (step === 'workFarewell' || step === 'workExitOffice') {
    const walking = step === 'workExitOffice'
    return <OfficeLobby elapsed={elapsed} reduced={reduced}
      walking={walking} paused={paused} entering={step === 'workFarewell' && beat === 0} next={next} beat={beat} />
  }
  const time = step === 'workFinalAnimation' ? elapsed : endingTiming.finalLine
  const { phrase } = finalAnimationFrame(time)
  return <main className="internship-ending internship-ending--final" data-paused={paused} aria-label="Финал стажировки">
    <EndingScene elapsed={time} reduced={reduced} />
    {phrase > 0 && <div className="internship-ending__message" style={{
      opacity: phrase,
      transform: reduced ? undefined : `translateY(${(1 - phrase) * 18}px)`,
    }}>
      <div className="internship-ending__card">
        <span className="internship-ending__eyebrow" aria-hidden="true">За пределами вышки</span>
        <span className="internship-ending__divider" aria-hidden="true" />
        <p>{finalLine}</p>
        {step !== 'workFinalAnimation' && <button className="morning-story-button internship-ending__menu-btn" type="button"
          disabled={paused || step !== 'workFinalLine'} onClick={next}>В главное меню</button>}
      </div>
    </div>}
    {step === 'workFinalFade' && <div className="internship-ending__black" style={{ opacity: fade }} aria-hidden="true" />}
  </main>
}

export function InternshipEnding(props: { step: EndingStep; visit: CenterVisit; paused: boolean }) {
  return <EndingBeat key={`${props.step}:${props.visit.farewellBeat ?? 0}`} {...props} />
}
