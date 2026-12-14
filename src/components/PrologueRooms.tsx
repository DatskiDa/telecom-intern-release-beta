import { heroName } from '../data/heroIdentity'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import hall from '../assets/hallway-panorama.jpg'
import bed from '../assets/prologue-bedroom.webp'
import bathroomBg from '../assets/morning-bathroom.png'
import { BathroomWindowView } from './BathroomWindowView'
import lampOffPatch from '../assets/bedroom-desk-lamp-off.webp'
import { useHeroSprite } from '../hooks/useHeroSprite'
import { useMorningWalk } from '../hooks/useMorningWalk'
import { morningRoutes, toothbrushingDuration } from '../data/morningRoute'
import { SkipTransitionHint } from './SkipTransitionHint'
import { MorningRoutineEffects } from './MorningRoutine'
import { eventBus } from '../engine/eventBus'
import { selectActiveTrigger, useGameStore } from '../store/gameStore'
import { bedroomLighting } from '../data/roomLighting'
import { apartmentDoors } from '../data/apartment'
import { InteractiveHotspot } from './InteractiveHotspot'
import { bedtimeObjectives } from '../data/prologueLabels'
import { SceneObjective } from './SceneObjective'
import { RoomLighting } from './RoomLighting'
import { HallwayViewport } from './HallwayViewport'
import { SleepingHero } from './SleepingHero'
import { WindowAmbience } from './WindowAmbience'
import './PrologueRooms.css'

function RoomMessage() {
  const toast = useGameStore((state) => state.toast)
  const dismiss = useGameStore((state) => state.dismissToast)
  if (!toast) return null
  return (
    <section className="room-message" role="status">
      <p>{toast}</p>
      <button onClick={dismiss}>Закрыть</button>
    </section>
  )
}

export function PrologueRoom() {
  const { mode, roomId, playerX, playerY, facing, isMoving, toast, interact, isPaused, deskLampOn, bedsideLampOn } = useGameStore((state) => state)
  const trigger = useGameStore(selectActiveTrigger)
  const [bathroomBeat, setBathroomBeat] = useState<'off' | 'bathroom' | 'brush' | 'bathroomExit'>('off')
  const [lookingOutWindow, setLookingOutWindow] = useState(false)
  const [bathLastFacing, setBathLastFacing] = useState<'left' | 'right' | 'up' | 'down'>('right')
  const inBathroom = bathroomBeat !== 'off'
  const bathRoute = !lookingOutWindow && (bathroomBeat === 'bathroom' || bathroomBeat === 'bathroomExit') ? bathroomBeat : null
  const bathWalk = useMorningWalk(bathRoute, isPaused)
  const bedroom = roomId === 'bedroom'
  const sleeping = bedroom && mode === 'fade_out'

  useEffect(() => {
    const enter = () => setBathroomBeat('bathroom')
    window.addEventListener('evening-bathroom-enter', enter)
    return () => window.removeEventListener('evening-bathroom-enter', enter)
  }, [])

  useEffect(() => {
    if (!inBathroom) return
    document.documentElement.dataset.eveningBathroom = 'true'
    return () => { delete document.documentElement.dataset.eveningBathroom }
  }, [inBathroom])

  useEffect(() => {
    if (roomId !== 'hallway') setBathroomBeat('off')
  }, [roomId])

  useEffect(() => {
    if (bathroomBeat !== 'brush' || isPaused) return
    eventBus.emit('SFX_PLAY', { name: 'brush' })
    const timer = window.setTimeout(() => setBathroomBeat('bathroomExit'), toothbrushingDuration)
    return () => window.clearTimeout(timer)
  }, [bathroomBeat, isPaused])

  useEffect(() => {
    if (!inBathroom || isPaused) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.defaultPrevented) return
      if (lookingOutWindow && (event.code === 'KeyE' || event.code === 'Escape')) {
        event.preventDefault()
        setLookingOutWindow(false)
        return
      }
      if (event.code !== 'KeyE') return
      const x = bathWalk.x ?? morningRoutes.bathroom.start
      const atSink = Math.abs(x - morningRoutes.bathroom.end) <= 6
      const atDoor = Math.abs(x - morningRoutes.bathroom.start) <= 6
      const atWindow = x >= 78
      if (bathroomBeat !== 'brush' && atSink) {
        event.preventDefault()
        setBathroomBeat('brush')
      } else if (bathroomBeat !== 'brush' && atWindow) {
        event.preventDefault()
        setLookingOutWindow(true)
      } else if (bathroomBeat !== 'brush' && atDoor) {
        event.preventDefault()
        eventBus.emit('SFX_PLAY', { name: 'door' })
        setBathroomBeat('off')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [inBathroom, isPaused, bathroomBeat, bathWalk.x, lookingOutWindow])

  useEffect(() => {
    if (bathWalk.direction) setBathLastFacing(bathWalk.direction)
  }, [bathWalk.direction])

  const bathFacing = bathroomBeat === 'brush' ? 'up' : (bathWalk.direction ?? bathLastFacing)
  const bathMoving = Boolean(bathRoute && bathWalk.direction && !isPaused)
  const bathSprite = useHeroSprite(bathFacing, bathMoving)

  useEffect(() => {
    if (!bathMoving) return
    eventBus.emit('SFX_PLAY', { name: 'footstep' })
    const timer = window.setInterval(() => {
      eventBus.emit('SFX_PLAY', { name: 'footstep' })
    }, 340)
    return () => window.clearInterval(timer)
  }, [bathMoving])

  const title = inBathroom ? 'Ванная' : bedroom ? 'Спальня' : 'Коридор'
  const background = inBathroom ? bathroomBg : bedroom ? bed : hall
  const playerSprite = useHeroSprite(facing, isMoving)
  const objectiveStep = bedroom
    ? (deskLampOn || bedsideLampOn ? bedtimeObjectives.turnOffLights : bedtimeObjectives.sleep)
    : bedtimeObjectives.goToBedroom
  const actionLabel = trigger?.type === 'desk_lamp' || trigger?.type === 'bedside_lamp'
    ? 'Свет'
    : trigger?.type === 'bathroom'
      ? 'Войти в ванную'
      : trigger?.type === 'sleep'
        ? 'Спать'
        : trigger?.type === 'door'
          ? (trigger.targetRoomId === 'bedroom' ? 'В спальню' : trigger.targetRoomId === 'dinner' ? 'В гостиную' : 'В коридор')
          : 'Действие'

  if (inBathroom) {
    if (lookingOutWindow) return <BathroomWindowView paused={isPaused} onClose={() => setLookingOutWindow(false)} />

    const bathX = bathroomBeat === 'brush' ? morningRoutes.bathroom.end : (bathWalk.x ?? morningRoutes.bathroom.start)
    const bathY = bathroomBeat === 'brush' ? 0 : bathWalk.y
    const atSink = bathroomBeat !== 'brush' && Math.abs(bathX - morningRoutes.bathroom.end) <= 6
    const atDoor = bathroomBeat !== 'brush' && Math.abs(bathX - morningRoutes.bathroom.start) <= 6
    const atWindow = bathroomBeat !== 'brush' && bathX >= 78
    const bathAction = atSink
      ? { label: 'Почистить зубы', onClick: () => setBathroomBeat('brush') }
      : atWindow
        ? { label: 'Посмотреть в окно', onClick: () => setLookingOutWindow(true) }
        : atDoor
          ? { label: 'Выйти в коридор', onClick: () => { eventBus.emit('SFX_PLAY', { name: 'door' }); setBathroomBeat('off') } }
          : null

    return (
      <section className="dinner-scene prologue-room prologue-room--bathroom" data-breathing-paused={isPaused} aria-label="Ванная"
        style={{ '--toothbrushing-duration': `${toothbrushingDuration}ms` } as CSSProperties}>
        <div className="dinner-scene__stage">
          <div className="dinner-scene__room">
            <img className="dinner-scene__background" src={bathroomBg} alt="" draggable={false} />
            <WindowAmbience room="bathroom" paused={isPaused} />
            <MorningRoutineEffects brushing={bathroomBeat === 'brush'}
              reflection={{ x: bathX, facing: bathFacing, moving: bathMoving,
                breathing: !bathMoving && bathroomBeat !== 'brush' }}
              inCourtyard={false} />
            <img className="dinner-scene__guest" src={bathSprite.src} alt={heroName} draggable={false}
              data-facing={bathSprite.mirrored ? 'left' : 'front'} data-walking={bathMoving ? 'true' : undefined}
              data-breathing={bathMoving || bathroomBeat === 'brush' ? undefined : 'hero'}
              style={{ left: `${bathX}%`, bottom: `${6 + bathY}%`, width: 'calc(var(--standing-hero-width) * 1.05)' }} />
            {bathAction && (
              <button type="button" className="prologue-room__trigger"
                style={{ left: `${bathX}%`, bottom: '52%' }}
                onClick={bathAction.onClick} aria-keyshortcuts="E">
                <span>{bathAction.label}</span><kbd aria-hidden="true">E</kbd>
              </button>
            )}
          </div>
        </div>
        <SceneObjective goal={bedtimeObjectives.goal} step={bathroomBeat === 'brush' ? 'Чистит зубы…' : (bathWalk.goal ?? bedtimeObjectives.goToBedroom)} />
        <SkipTransitionHint active={bathroomBeat === 'brush'} paused={isPaused} onSkip={() => setBathroomBeat('bathroomExit')} />
      </section>
    )
  }

  return (
    <section className={`dinner-scene prologue-room prologue-room--${roomId}`} data-dialog={Boolean(toast)} data-breathing-paused={isPaused} aria-label={title}>
      <div className="dinner-scene__stage">
        <div className="dinner-scene__room">
          <HallwayViewport active={!bedroom} x={playerX}>
          <img className="dinner-scene__background" src={background} alt="" draggable={false} />
          {bedroom && <WindowAmbience room="bedroom" paused={isPaused} />}
          {sleeping ? <SleepingHero phase="settling" /> :
          <img className="dinner-scene__guest" src={playerSprite.src} alt={heroName} draggable={false}
            data-facing={playerSprite.mirrored ? 'left' : 'front'} data-walking="true" data-breathing={isMoving ? undefined : 'hero'} style={{ left: `${playerX}%`, bottom: `${3.5 + playerY}%`, width: `calc(var(--standing-hero-width) * ${1 - playerY * 0.18 / 23})` }} />}
          {bedroom && <RoomLighting config={bedroomLighting} deskLampOn={deskLampOn}
            bedsideLampOn={bedsideLampOn} lampOffPatch={lampOffPatch} fixtureTexture={bed} />}
          {!bedroom && mode === 'explore' && (
            <InteractiveHotspot left={apartmentDoors.bedroom} bottom={16} width={10} height={62}
              active={trigger?.id === 'to-bedroom'} paused={isPaused} />
          )}
          {bedroom && mode === 'explore' && <>
            {deskLampOn && <InteractiveHotspot left={29} bottom={58} width={8} height={20}
              active={trigger?.type === 'desk_lamp'} paused={isPaused} />}
            {bedsideLampOn && <InteractiveHotspot left={92} bottom={44} width={8} height={18}
              active={trigger?.type === 'bedside_lamp'} paused={isPaused} />}
            {!deskLampOn && !bedsideLampOn && <InteractiveHotspot left={76} bottom={26} width={18} height={32}
              active={trigger?.type === 'sleep'} paused={isPaused} />}
          </>}
          {trigger && <button className="prologue-room__trigger" style={{ left: `${trigger.x}%`, bottom: `${52 + playerY * .64}%` }}
            onClick={interact} data-edge={trigger.x >= 80 ? 'right' : trigger.x <= 20 ? 'left' : undefined}
            aria-keyshortcuts="E"><span>{actionLabel}</span><kbd aria-hidden="true">E</kbd></button>}
          </HallwayViewport>
        </div>
      </div>
      {mode === 'explore' && <SceneObjective goal={bedtimeObjectives.goal} step={objectiveStep} />}
      <RoomMessage />
    </section>
  )
}

export function SleepPrompt() {
  const panel = useRef<HTMLDialogElement>(null)
  const close = useGameStore((state) => state.closeSleepPrompt)
  const confirm = useGameStore((state) => state.confirmSleep)

  useEffect(() => {
    const dialog = panel.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog ref={panel} className="pause-menu" aria-labelledby="sleep-question"
      onCancel={(event) => { event.preventDefault(); close() }}>
      <h2 id="sleep-question">Лечь спать?</h2>
      <div className="pause-menu__pair">
        <button className="pause-menu__primary" onClick={confirm}>Да</button>
        <button autoFocus onClick={close}>Ещё походить</button>
      </div>
    </dialog>
  )
}

const lieDownDuration = 650

export function PrologueFade() {
  const finish = useGameStore((state) => state.finishFade)
  useEffect(() => {
    const timer = window.setTimeout(finish, lieDownDuration + 1000)
    return () => window.clearTimeout(timer)
  }, [finish])
  return <div className="prologue-fade" style={{ animationDelay: `${lieDownDuration}ms` }} aria-hidden="true" />
}
