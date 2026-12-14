import { lazy, Suspense, useCallback, useEffect, useRef } from 'react'
import { isEndingStep } from '../data/internshipEnding'
import { InternshipEnding } from './InternshipEnding'
import { heroName } from '../data/heroIdentity'
import { currentWorkCase, usesFirstBranchChronology } from '../data/callsCase'

const AntennaMonday = lazy(() => import('./AntennaMonday'))
const CallsRestoration = lazy(() => import('./CallsRestoration').then((m) => ({ default: m.CallsRestoration })))
const HomeWifi = lazy(() => import('./HomeWifi'))
const DhcpCase = lazy(() => import('./DhcpCase').then((m) => ({ default: m.DhcpCase })))
const FiberBreakCase = lazy(() => import('./FiberBreakCase').then((m) => ({ default: m.FiberBreakCase })))
const NodeOutage = lazy(() => import('./NodeOutage').then((m) => ({ default: m.NodeOutage })))
const ChannelOverloadCase = lazy(() => import('./ChannelOverloadCase').then((m) => ({ default: m.ChannelOverloadCase })))
const ConnectorCase = lazy(() => import('./ConnectorCase').then((m) => ({ default: m.ConnectorCase })))
const StationTuesday = lazy(() => import('./StationTuesday'))
const FiberPlanningCase = lazy(() => import('./FiberPlanningCase').then((m) => ({ default: m.FiberPlanningCase })))
import { useGameStore } from '../store/gameStore'
import { DinnerScene } from './DinnerScene'
import { MondayLobby } from './MondayLobby'
import { TuesdayLounge } from './TuesdayLounge'
import { OfficeArrival } from './OfficeArrival'
import type { CenterVisit } from '../types/engine'
import type { CSSProperties } from 'react'
import { CarRide } from './CarRide'
import { eventBus } from '../engine/eventBus'
import deskLampOff from '../assets/bedroom-desk-lamp-off.webp'
import { bedroomLighting, dawnBedroomLighting } from '../data/roomLighting'
import { RoomLighting } from './RoomLighting'
import { WindowAmbience } from './WindowAmbience'
import bedroom from '../assets/prologue-bedroom.webp'
import { homeHeroSprites } from '../data/heroSprites'
import {
  eveningRecount, internshipMorningGoal, isMondayLobbyStep, isTuesdayLoungeStep, officeRideDuration, overloadMemoryFadeDuration, sundayPhoneGoal,
  sundayPhoneSteps, sundayTimings, tuesdayConversation, wednesdayConversation,
  workdayTitles, wednesdayMemoryFadeDuration, workHomeFadeDuration, workMorningTitles, type SundayStep,
} from '../data/sundayEvening'
import { BedroomDawn } from './BedroomDawn'
import { MorningPhone, type PhoneScreen } from './MorningPhone'
import { SkipTransitionHint } from './SkipTransitionHint'
import { SleepingHero } from './SleepingHero'
import { SceneObjective } from './SceneObjective'
import './SundayEvening.css'

const phoneScreens: Partial<Record<SundayStep, PhoneScreen>> = {
  sundayLocked: 'locked', sundayUnlocking: 'unlocking', sundayScanning: 'scanning',
  sundayUnlocked: 'unlocked', sundayHome: 'home', sundayMessenger: 'andreyList',
  sundayMessage: 'andreyMessage', sundayTyping: 'andreyTyping', sundaySent: 'andreySent',
}

export function SundayEvening({ step, paused, advance }: {
  step: SundayStep
  paused: boolean
  advance: (step: SundayStep, visit?: CenterVisit) => void
}) {
  const timer = useRef<{ step: SundayStep; loadVersion: number; remaining: number } | null>(null)
  const screen = phoneScreens[step]
  const visit = useGameStore((state) => state.centerVisit)
  const next = useCallback(() => advance(step, visit ?? undefined), [advance, step, visit])
  const caseNumber = currentWorkCase(visit)
  const memoryFadeDuration = step === 'mondayMemoryFade' && caseNumber === 7 ? overloadMemoryFadeDuration : undefined
  const stepDuration = memoryFadeDuration ?? sundayTimings[step]
  const workDay = visit?.workDay ?? 1
  const loadVersion = useGameStore((state) => state.loadVersion)
  const resetGame = useGameStore((state) => state.resetGame)
  const finishCallsCase = useGameStore((state) => state.finishCallsCase)
  const finishCalls = useCallback(() => {
    if (visit) finishCallsCase(visit)
  }, [visit, finishCallsCase])
  const finishOverloadCase = useGameStore((state) => state.finishOverloadCase)
  const finishOverload = useCallback(() => {
    if (visit) finishOverloadCase(visit)
  }, [visit, finishOverloadCase])
  const finishFiberCase = useGameStore((state) => state.finishFiberCase)
  const finishFiber = useCallback(() => {
    if (visit) finishFiberCase(visit)
  }, [visit, finishFiberCase])
  const sleeping = step === 'sundayNight' || step === 'workNight'
  const atDesk = !sleeping && step !== 'mondayWake'
  const phoneStep = sundayPhoneSteps[step]
  const objective = phoneStep ? <SceneObjective goal={sundayPhoneGoal} step={phoneStep} />
    : step === 'mondayWake' ? <SceneObjective goal={internshipMorningGoal} step="Встань с кровати" /> : undefined

  useEffect(() => {
    if (step === 'workFinalAnimation' || step === 'workFinalLine' || step === 'workFinalFade') {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'none' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'home' })
    } else if (step === 'mondayReady' || step === 'mondayDadQuestion' || step === 'mondayDadAnswer'
      || step === 'tuesdayWalkToDad' || step === 'tuesdayQuestion' || step === 'tuesdayStoryStart' || step === 'tuesdayAnswer' || step === 'tuesdayGoHome' || step === 'tuesdayMemory' || step === 'tuesdayHomeFade') {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'car' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'office' })
    } else if (
      step === 'mondayOfficeArrival' || step === 'mondayOfficeEntering' || step === 'mondayOfficeSkip'
      || step === 'mondayOfficeEvening' || step === 'workTask' || step === 'workWalkToDad' || step === 'workGoHome'
      || step === 'workFarewell' || step === 'workExitOffice'
      || isMondayLobbyStep(step) || isTuesdayLoungeStep(step)
    ) {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'office' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'office' })
    } else {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'home' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'home' })
    }
  }, [step])

  useEffect(() => {
    const duration = stepDuration
    if (duration === undefined) return
    if (timer.current?.step !== step || timer.current.loadVersion !== loadVersion) {
      timer.current = { step, loadVersion, remaining: duration }
    }
    if (paused) return
    const clock = timer.current
    const start = Date.now()
    const timeout = window.setTimeout(next, clock.remaining)
    return () => {
      window.clearTimeout(timeout)
      clock.remaining = Math.max(0, clock.remaining - (Date.now() - start))
    }
  }, [step, paused, next, stepDuration, loadVersion])

  useEffect(() => {
    if (paused || (step !== 'sundayBedroom' && step !== 'mondayWake')) return
    const keyDown = (event: KeyboardEvent) => {
      if (event.code !== 'KeyE' || event.repeat || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
      event.preventDefault()
      next()
    }
    window.addEventListener('keydown', keyDown)
    return () => window.removeEventListener('keydown', keyDown)
  }, [step, paused, next])

  if (step === 'mondayReady') {
    return <main className="dinner-scene center-visit" data-stage="drive" data-paused={paused}
      style={{ '--center-drive-duration': `${officeRideDuration}ms` } as CSSProperties} aria-label="Поездка в офис">
      <div className="dinner-scene__stage">
        <div className="dinner-scene__room center-visit__frame"><CarRide /></div>
      </div>
      <div className="center-visit__transition" aria-hidden="true" />
      <SkipTransitionHint active paused={paused} onSkip={next} />
    </main>
  }

  if (step === 'mondayOfficeArrival' || step === 'mondayOfficeEntering') {
    return <OfficeArrival entering={step === 'mondayOfficeEntering'} paused={paused} onEnter={next}
      objective={step === 'mondayOfficeArrival'
        ? <SceneObjective goal={internshipMorningGoal} step="Подойди ко входу и зайди в офис" /> : undefined} />
  }

  if (step === 'mondayOfficeSkip') {
    return <main className="morning-weekend" data-paused={paused}>
      <h1>Спустя 8 часов</h1>
      <SkipTransitionHint active paused={paused} onSkip={next} />
    </main>
  }

  if (isMondayLobbyStep(step)) {
    return <MondayLobby key={loadVersion} step={step} paused={paused} next={next}
      invitation={caseNumber === 4 && step === 'mondayInviteToDesk' ? 'Пойдём, покажу офис. По дороге расскажу про первое задание.' : undefined} />
  }

  const title = workdayTitles[step]
  if (title) return <main className="morning-weekend workday-title" data-paused={paused}>
    <h1>{title}</h1>
    <SkipTransitionHint active paused={paused} onSkip={next} />
  </main>

  if (step === 'tuesdayWalkToDad') {
    return <OfficeArrival key={loadVersion} evening entering={false} paused={paused} onEnter={next}
      objective={<SceneObjective goal="Расскажи папе о стажировке" step="Подойди к папе у машины" />} />
  }

  if (step === 'tuesdayQuestion' || step === 'tuesdayStoryStart' || step === 'tuesdayAnswer'
    || step === 'tuesdayGoHome' || step === 'tuesdayMemory' || step === 'tuesdayHomeFade') {
    const fading = step === 'tuesdayMemory' || step === 'tuesdayHomeFade'
    return <OfficeArrival key={loadVersion} evening entering={false} paused={paused} onEnter={next}
      conversationLabel="Разговор о втором дне" line={fading ? undefined : tuesdayConversation[step]} fading={fading}
      fadeDuration={step === 'tuesdayHomeFade' ? workHomeFadeDuration : undefined} />
  }

  if (isTuesdayLoungeStep(step)) {
    return <TuesdayLounge key={loadVersion} step={step} paused={paused} next={next} fiberCase={caseNumber === 5} />
  }

  if (step === 'wednesdayQuestion' || step === 'wednesdayAnswer' || step === 'wednesdayMemory') {
    const conversation = step === 'wednesdayMemory' ? undefined
      : { ...wednesdayConversation[step], label: 'Разговор за ужином', blocked: paused, onNext: next }
    return <DinnerScene conversation={conversation}>
      {step === 'wednesdayMemory' && <div className="internship-ending__black workday-fade"
        style={{ '--desk-transition-duration': `${wednesdayMemoryFadeDuration}ms` } as CSSProperties} aria-hidden="true" />}
    </DinnerScene>
  }

  if (step === 'workTask') {
    const finishCase = visit?.developerWorkCase !== undefined ? resetGame : next
    const content =
      caseNumber === 1 ? <AntennaMonday key={`${workDay}:${loadVersion}`} onFinish={finishCase} /> :
      caseNumber === 2 ? <CallsRestoration key={`${workDay}:${loadVersion}`} paused={paused} onFinish={finishCalls}
        monday={workDay === 1 && usesFirstBranchChronology(visit)} /> :
      caseNumber === 3 ? <HomeWifi key={`${workDay}:${loadVersion}`} onFinish={finishCase} /> :
      caseNumber === 4 ? <DhcpCase key={`${workDay}:${loadVersion}`} paused={paused} onFinish={finishCase} /> :
      caseNumber === 5 ? <FiberBreakCase key={`${workDay}:${loadVersion}`} paused={paused} onFinish={finishFiber} /> :
      caseNumber === 6 ? <NodeOutage key={loadVersion} incident={visit?.incident ?? 'A'} paused={paused} onFinish={finishCase}
        storyMode={visit?.developerWorkCase === undefined} /> :
      caseNumber === 7 ? <ChannelOverloadCase key={`${workDay}:${loadVersion}`} paused={paused} onFinish={finishOverload}
        revealOffice={workDay === 3 && usesFirstBranchChronology(visit)} /> :
      caseNumber === 8 ? <ConnectorCase key={loadVersion} paused={paused} onFinish={finishCase} /> :
      caseNumber === 9 ? <StationTuesday key={`${workDay}:${loadVersion}`} onFinish={finishCase} /> :
      caseNumber === 10 ? <FiberPlanningCase key={loadVersion} paused={paused} onFinish={finishCase} /> :
      <main className="morning-weekend work-task" data-paused={paused}>
        <h1>{caseNumber ? `Кейс ${caseNumber} · заглушка` : 'заглушка'}</h1>
        <button className="morning-story-button work-task__action" disabled={paused} type="button" onClick={next}>пройти игру</button>
      </main>
    return <Suspense fallback={null}>{content}</Suspense>
  }

  if (step === 'workMorningTitle') {
    return <main className="morning-weekend work-morning-title" data-paused={paused}>
      <div><h1>На следующее утро</h1><p>{workMorningTitles[workDay === 3 ? 3 : 2]}</p></div>
      <SkipTransitionHint active paused={paused} onSkip={next} />
    </main>
  }

  if (isEndingStep(step)) {
    return visit && <InternshipEnding key={loadVersion} step={step} visit={visit} paused={paused} />
  }

  if (step === 'mondayOfficeEvening' || step === 'mondayDadQuestion' || step === 'mondayDadAnswer' || step === 'mondayMemoryFade' || step === 'workWalkToDad' || step === 'workGoHome' || step === 'workHomeFade') {
    const line = step === 'mondayDadQuestion' ? eveningRecount.question
      : step === 'mondayDadAnswer' ? eveningRecount.answer
      : step === 'workGoHome' ? { speaker: 'Папа', text: 'Ну, поехали домой' } : undefined
    return <OfficeArrival key={loadVersion} evening entering={false} paused={paused} onEnter={next} line={line}
      objective={step === 'mondayOfficeEvening' || step === 'mondayDadQuestion' || step === 'mondayDadAnswer'
        ? <SceneObjective goal="Расскажи папе о стажировке"
          step={line ? 'Расскажи о задании дня' : 'Подойди к папе у машины'} />
        : step === 'workWalkToDad'
          ? <SceneObjective goal="Поезжай домой" step="Вернись к папе у машины" /> : undefined}
      appearing={step === 'workWalkToDad' || step === 'workGoHome'}
      fading={step === 'mondayMemoryFade' || step === 'workHomeFade'}
      fadeDuration={step === 'workHomeFade' ? workHomeFadeDuration : memoryFadeDuration} />
  }

  return <main className="dinner-scene sunday-evening" data-paused={paused} aria-label={atDesk ? 'Спальня вечером' : 'Спальня перед работой'}>
    <div className="dinner-scene__stage">
      <div className="dinner-scene__room sunday-evening__room" data-bedroom-dawn={!atDesk}>
        <img className="dinner-scene__background" src={bedroom} alt="" draggable={false} />
        {atDesk ? <>
          <WindowAmbience room="bedroom" paused={paused} heavySnow />
          <div className="sunday-evening__notebook" aria-hidden="true" />
          <img className="sunday-evening__student" data-writing={!screen} src={homeHeroSprites.seatedBack}
            alt={screen ? `${heroName} сидит за столом` : `${heroName} делает домашку`} draggable={false} />
          <img className="dinner-scene__background sunday-evening__chair" src={bedroom} alt="" draggable={false} />
          {!screen && <span className="sunday-evening__desk-phone" data-vibrating={step === 'sundayBedroom'} aria-hidden="true" />}
          <RoomLighting config={bedroomLighting} deskLampOn bedsideLampOn lampOffPatch={deskLampOff} fixtureTexture={bedroom} />
          {step === 'sundayBedroom' && <div className="sunday-evening__notification">
            <span className="morning-school__vibration">завибрировал телефон</span>
            <button type="button" className="morning-story-button" disabled={paused} onClick={next}
              aria-keyshortcuts="E">Взять телефон <kbd>E</kbd></button>
          </div>}
        </> : <>
          <BedroomDawn running={sleeping} paused={paused} onFinish={next} />
          <SleepingHero phase="asleep" />
          <RoomLighting config={dawnBedroomLighting} deskLampOn={false} bedsideLampOn={false} lampOffPatch={deskLampOff} />
        </>}
      </div>
    </div>
    {step === 'sundayDeskIntro' && <div className="sunday-evening__fade" data-direction="in" aria-hidden="true" />}
    {step === 'sundayBedFade' && <div className="sunday-evening__fade" data-direction="out" aria-hidden="true" />}
    {(sleeping || (step === 'mondayWake' && workDay > 1)) && <div key={step} className="sunday-evening__fade" data-direction="in" aria-hidden="true" />}
    {step === 'mondayWake' && <button type="button" className="morning-story-button sunday-evening__wake"
      aria-label="Встать" aria-keyshortcuts="E" disabled={paused} onClick={next}>Встать <kbd>E</kbd></button>}
    {!screen && objective}
    {screen && <MorningPhone screen={screen} objective={objective} blocked={paused} app="messenger" time="22:27" andreyConversation useSceneBackdrop
      onNext={next} onBack={undefined} photo={undefined} onCapture={() => undefined} />}
    <SkipTransitionHint active={step === 'sundayDeskIntro' || step === 'sundayHomework'} paused={paused} onSkip={next} />
  </main>
}
