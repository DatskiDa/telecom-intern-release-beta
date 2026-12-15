import { heroName } from '../data/heroIdentity'
import { CarRide, carRideAssets } from './CarRide'
import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import facade from '../assets/center/facade.jpg'
import hall from '../assets/center/hall.webp'
import car from '../assets/center/car.png'
import bench from '../assets/center/bench.png'
import desk from '../assets/center/desk.png'
import receptionist from '../assets/center/receptionist.webp'
import visitors1 from '../assets/center/visitors-1.webp'
import visitors2 from '../assets/center/visitors-2.webp'
import visitors3 from '../assets/center/visitors-3.webp'
import visitors4 from '../assets/center/visitors-4.webp'
import visitors5 from '../assets/center/visitors-5.webp'
import { auditorium, CenterMeeting } from './CenterMeeting'
import { centerVisitGoal, meetingOffice, officeNumbers, officePositions, receptionDialogue, receptionReminder, receptionX } from '../data/centerVisit'
import { centerHallBenches, centerHallVisitors } from '../data/rooms'
import { standingFamilySprites } from '../data/familySprites'
import { centerInteraction } from '../engine/centerVisit'
import { eventBus } from '../engine/eventBus'
import { useHeroSprite } from '../hooks/useHeroSprite'
import { useGameStore } from '../store/gameStore'
import type { CenterVisit } from '../types/engine'
import { Backpack } from './Backpack'
import { InteractiveHotspot } from './InteractiveHotspot'
import { SceneObjective } from './SceneObjective'
import { SkipTransitionHint } from './SkipTransitionHint'
import { VNDialogBox } from './VNDialogBox'
import './CenterVisitScene.css'

const visitorSprites = [visitors1, visitors2, visitors3, visitors4, visitors5] as const

export const centerTransitionDuration = { weekend: 1300, drive: 5000 } as const

export function CenterVisitScene({ visit }: { visit: CenterVisit }) {
  const { stage, receptionLine } = visit
  const paused = useGameStore((state) => state.isPaused)
  const x = useGameStore((state) => state.playerX)
  const y = useGameStore((state) => state.playerY)
  const facing = useGameStore((state) => state.facing)
  const moving = useGameStore((state) => state.isMoving)
  const toast = useGameStore((state) => state.toast)
  const interact = useGameStore((state) => state.interactAtCenter)
  const dismissToast = useGameStore((state) => state.dismissToast)
  const advance = useGameStore((state) => state.advanceCenterTransition)
  const advanceDialogue = useGameStore((state) => state.advanceReceptionDialogue)
  const timer = useRef<{ stage: string; remaining: number } | null>(null)
  const sprite = useHeroSprite(facing, moving && !paused)
  const target = centerInteraction(visit, x, y)
  const line = receptionLine === 'repeat' ? receptionReminder : receptionLine !== null ? receptionDialogue[receptionLine] : null

  useEffect(() => {
    for (const asset of [...carRideAssets, car, facade, hall, bench, desk, receptionist, auditorium, standingFamilySprites.dad, ...visitorSprites]) {
      const image = new Image()
      image.src = asset
    }
  }, [])

  useEffect(() => {
    if (stage === 'weekend') {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'home' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'home' })
    } else if (stage === 'drive') {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'car' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'title' })
    } else if (stage === 'parking') {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'street' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'none' })
    } else {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'office' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'office' })
    }
  }, [stage])

  useEffect(() => {
    if (stage !== 'weekend' && stage !== 'drive') return
    if (timer.current?.stage !== stage) timer.current = { stage, remaining: centerTransitionDuration[stage] }
    if (paused) return
    const clock = timer.current
    const start = Date.now()
    const timeout = window.setTimeout(advance, clock.remaining)
    return () => {
      window.clearTimeout(timeout)
      clock.remaining = Math.max(0, clock.remaining - (Date.now() - start))
    }
  }, [stage, paused, advance])

  useEffect(() => {
    if (!toast || paused) return
    const timeout = window.setTimeout(dismissToast, 1200)
    return () => window.clearTimeout(timeout)
  }, [toast, paused, dismissToast])

  if (stage === 'meeting') return <CenterMeeting step={visit.meetingStep ?? 'title'} />

  if (stage === 'weekend') {
    return (
      <main className="morning-weekend" data-paused={paused} aria-label="Переход к выходным">
        <h1>На выходных. Утро</h1>
        <SkipTransitionHint active paused={paused} onSkip={advance} />
      </main>
    )
  }

  const objectiveStep = stage === 'parking' ? 'Подойди ко входу и зайди в центр'
    : visit.knowsOffice ? `Найди кабинет ${meetingOffice} и войди`
    : line ? 'Узнай номер кабинета' : 'Подойди к стойке и спроси, где встреча'

  return (
    <main className="dinner-scene center-visit" data-stage={stage} data-paused={paused}
      style={{ '--center-drive-duration': `${centerTransitionDuration.drive}ms` } as CSSProperties}
      aria-label={{ drive: 'Поездка в центр', parking: 'Парковка у центра', hall: 'Коридор центра' }[stage]}>
      <div className="dinner-scene__stage">
        <div className="dinner-scene__room center-visit__frame">
          {stage === 'drive' ? <CarRide /> : <div className="center-visit__world" style={{ '--center-player-x': `${x}%` } as CSSProperties}>
              <img className="dinner-scene__background" src={stage === 'parking' ? facade : hall} alt="" draggable={false} />
              {stage === 'parking' ? <>
                <img className="center-visit__parent" src={standingFamilySprites.dad} alt="Папа" draggable={false} />
                <img className="center-visit__parked-car" src={car} alt="Машина" draggable={false} />
                <InteractiveHotspot left={78} bottom={14} width={14} height={46} active={Boolean(target)} paused={paused} />
              </> : <>
                <img className="center-visit__receptionist" src={receptionist} style={{ left: `${receptionX}%` }}
                  alt="Сотрудница стойки" draggable={false} />
                <img className="center-visit__desk" src={desk} alt="Стойка" draggable={false} />
                {!visit.knowsOffice && !line && (
                  <InteractiveHotspot left={receptionX} bottom={18} width={14} height={46} active={target?.kind === 'reception'} paused={paused} />
                )}
                {visit.knowsOffice && (
                  <InteractiveHotspot left={officePositions[officeNumbers.indexOf(meetingOffice)] ?? 60} bottom={18} width={10} height={52}
                    active={target?.kind === 'office' && target.office === meetingOffice} paused={paused} />
                )}
                {centerHallVisitors.map(({ x: visitorX, depth }, index) => (
                  <img key={visitorX} className="center-visit__visitors" src={visitorSprites[index]} alt=""
                    draggable={false} style={{ left: `${visitorX}%`, bottom: `${depth}%`, zIndex: y >= depth ? 5 : 1 }} />
                ))}
                {centerHallBenches.map(({ minX, maxX }) => (
                  <img key={minX} className="center-visit__bench" src={bench} alt="" draggable={false}
                    style={{ left: `${minX}%`, width: `${maxX - minX}%` }} />
                ))}
                {officeNumbers.map((office, index) => <span className="center-visit__number"
                  style={{ left: `${officePositions[index]}%` }} key={office}>{office}</span>)}
              </>}
              <div className="morning-scene__hero center-visit__hero" data-heading={facing}
                data-outfit="street" data-mirrored={sprite.mirrored} data-front={y <= (stage === 'parking' ? 7 : 26)}
                style={{ left: `${x}%`, bottom: `${y}%` }}>
                <img className="morning-scene__sprite" src={sprite.src} alt={heroName} draggable={false} />
                <div className="morning-costume" aria-hidden="true"><img src={sprite.src} alt="" /></div>
                <Backpack placement="worn" facing={facing} />
              </div>
            </div>}
        </div>
      </div>
      {stage !== 'drive' && <SceneObjective goal={centerVisitGoal} step={objectiveStep} />}
      {(stage === 'drive' || stage === 'parking') && <div key={stage} className="center-visit__transition" aria-hidden="true" />}
      <SkipTransitionHint active={stage === 'drive'} paused={paused} onSkip={advance} />
      {line && <VNDialogBox key={receptionLine} thought={{
        ...line, label: 'Разговор у стойки', highlight: String(meetingOffice), blocked: paused, onNext: advanceDialogue,
      }} />}
      {toast && stage === 'hall' && <button className="center-visit__toast" type="button" onClick={dismissToast}>{toast}</button>}
      {target && !toast && <div className="morning-scene__guide">
        <button type="button" className="morning-story-button" aria-label={target.label}
          aria-keyshortcuts="E" disabled={paused} onClick={interact}>{target.label} <kbd>E</kbd></button>
      </div>}
    </main>
  )
}
