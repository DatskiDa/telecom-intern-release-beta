import { heroName } from '../data/heroIdentity'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import bedroom from '../assets/prologue-bedroom.webp'
import deskLampOff from '../assets/bedroom-desk-lamp-off.webp'
import { dawnBedroomLighting } from '../data/roomLighting'
import { RoomLighting } from './RoomLighting'
import hallway from '../assets/hallway-panorama.jpg'
import street from '../assets/prologue-morning.webp'
import bathroom from '../assets/morning-bathroom.png'
import stairwell from '../assets/morning-stairwell.jpg'
import courtyard from '../assets/morning-courtyard.jpg'
import school from '../assets/morning-school.jpg'
import { apartmentDoors } from '../data/apartment'
import { standingFamilySprites } from '../data/familySprites'
import { hallwayReturnBackpackFootprint } from '../data/rooms'
import {
  homeConversation, homeGoal, homeObjectiveSteps, invitationGoal, invitationSteps, morningStory,
  phoneAppSteps, phoneUnlockTiming, registrationGoal, schoolGoal, schoolObjectiveSteps, senderGoal,
} from '../data/morningStory'
import { morningRoutes, outfitChangeTiming, stairFoot, stairPosition, stairTurn, toothbrushingDuration } from '../data/morningRoute'
import type { MorningRouteId } from '../data/morningRoute'
import { useHeroSprite } from '../hooks/useHeroSprite'
import { useMorningWalk } from '../hooks/useMorningWalk'
import { eventBus } from '../engine/eventBus'
import type { SfxName } from '../engine/soundSynth'
import { useGameStore } from '../store/gameStore'
import { MorningPhone } from './MorningPhone'
import type { PhoneApp, PhoneScreen } from './MorningPhone'
import type { CameraFrame } from './PhoneCamera'
import { clickToContinue, RevealingLine, VNDialogBox } from './VNDialogBox'
import { MorningIndoorLight } from './MorningIndoorLight'
import { BathroomWindowView } from './BathroomWindowView'
import { BedroomDawn } from './BedroomDawn'
import { CenterVisitScene } from './CenterVisitScene'
import { SchoolDaylight } from './SchoolDaylight'
import { SleepingHero } from './SleepingHero'
import { InteractiveHotspot, type HotspotRect } from './InteractiveHotspot'
import { SceneObjective } from './SceneObjective'
import { internshipMorningGoal } from '../data/sundayEvening'
import { MorningRoutineEffects } from './MorningRoutine'
import { Backpack } from './Backpack'
import { HallwayViewport } from './HallwayViewport'
import './MorningIntro.css'

export type MorningBeat = 'overnight' | 'bedroom' | 'getUp' | MorningRouteId | 'leaveBedroom' | 'enterBathroom' | 'brush' | 'leaveBathroom' | 'dress' | 'dressReady' | 'exit'
  | 'stairUpper' | 'stairLower' | 'streetDoor'
  | 'wait' | 'camera' | 'drawPhone' | PhoneScreen | 'discovery' | 'green' | 'cross' | 'worry' | 'chatThought' | 'chatPrompt' | 'salaryThought' | 'sidewalk' | 'walkToSchool' | 'streetEdge' | 'enterSchool' | 'schoolLessons' | 'leaveSchool' | 'schoolNotification'

  | 'returnWait' | 'returnGreen' | 'returnCross' | 'returnStairLower' | 'returnStairUpper'
  | 'undress' | 'undressReady' | 'dadConversation' | 'workDad'

type Beat = MorningBeat

const workMorningSteps: Partial<Record<Beat, string>> = {
  getUp: 'Встань с кровати',
  bedroomWalk: 'Выйди из спальни',
  leaveBedroom: 'Выйди из спальни',
  hallwayWork: 'Надень куртку и возьми рюкзак',
  dress: 'Надень куртку и возьми рюкзак',
  dressReady: 'Подойди к папе у двери',
  hallwayExit: 'Подойди к папе у двери',
  workDad: 'Поговори с папой',
}

const schoolDoorDuration = 800
const returnBag = hallwayReturnBackpackFootprint
const homeAppDestinations: Record<PhoneApp, Beat> = {
  camera: 'launch',
  vacancies: 'vacancySearch',
  messenger: 'messenger',
}

const backgrounds = { bedroom, bathroom, hallway, stairwell, courtyard, street, school }
const actionPrompts: Partial<Record<Beat, { next: Beat; label: string; text: string; phoneApp?: PhoneApp }>> = {
  bedroom: { next: 'getUp', label: 'Встать', text: '◴ 07:35 · Пора в школу' },
  bedroomWalk: { next: 'leaveBedroom', label: 'Выйти в коридор', text: 'Дверь спальни' },
  hallwayToBathroom: { next: 'enterBathroom', label: 'Войти в ванную', text: 'Дверь ванной' },
  bathroom: { next: 'brush', label: 'Почистить зубы', text: 'У раковины' },
  bathroomExit: { next: 'leaveBathroom', label: 'Выйти в коридор', text: 'Дверь ванной' },
  hallway: { next: 'dress', label: 'Одеться', text: 'Куртка и рюкзак' },
  hallwayWork: { next: 'dress', label: 'Одеться', text: 'Куртка и рюкзак' },
  hallwayExit: { next: 'exit', label: 'В подъезд', text: 'Дверь квартиры' },
  cross: { next: 'salaryThought', label: 'Дальше', text: 'Другой тротуар' },
  returnCross: { next: 'streetHome', label: 'Продолжить путь', text: 'Другой тротуар' },
  walkToSchool: { next: 'school', label: 'Дойти до школы', text: 'Дорога к школе' },
  hallwayToDad: { next: 'dadConversation', label: 'Поговорить с папой', text: 'Папа у комнаты' },
  stairwell: { next: 'streetDoor', label: 'Выйти во двор', text: 'Дверь подъезда' },
  approach: { next: 'wait', label: 'Остановиться у светофора', text: 'Светофор' },
  courtyard: { next: 'approach', label: 'Выйти на улицу', text: 'К дороге' },
  sidewalk: { next: 'drawPhone', label: 'Достать телефон', text: 'На другой стороне дороги', phoneApp: 'vacancies' },
  chatPrompt: { next: 'home', label: 'Написать в чат', text: 'Городской чат', phoneApp: 'messenger' },
  streetEdge: { next: 'school', label: 'Дойти до школы', text: 'Дорога к школе' },
  school: { next: 'enterSchool', label: 'Войти', text: 'Вход в школу' },
  schoolNotification: { next: 'drawPhone', label: 'Достать телефон', text: '', phoneApp: 'messenger' },
  schoolReturn: { next: 'streetReturn', label: 'Дальше', text: 'Дорога домой' },
  streetReturn: { next: 'returnWait', label: 'Остановиться у светофора', text: 'Светофор' },
  streetHome: { next: 'courtyardHome', label: 'Во двор', text: 'Дорога домой' },
  courtyardHome: { next: 'stairwellHome', label: 'В подъезд', text: 'Дверь подъезда' },
  stairwellHome: { next: 'returnStairLower', label: 'Подняться к квартире', text: 'Лестница' },
  hallwayHome: { next: 'undress', label: 'Раздеться', text: 'Вешалка' },
}

const timedBeats: Partial<Record<Beat, { next: Beat; duration: number }>> = {
  getUp: { next: 'bedroomWalk', duration: 850 },
  leaveBedroom: { next: 'hallwayToBathroom', duration: 300 },
  enterBathroom: { next: 'bathroom', duration: 470 },
  brush: { next: 'bathroomExit', duration: toothbrushingDuration },
  leaveBathroom: { next: 'hallway', duration: 360 },
  dress: { next: 'dressReady', duration: outfitChangeTiming.cover },
  dressReady: { next: 'hallwayExit', duration: outfitChangeTiming.reveal },
  exit: { next: 'stairUpper', duration: 600 },
  streetDoor: { next: 'courtyard', duration: 600 },
  wait: { next: 'camera', duration: 1400 },
  drawPhone: { next: 'locked', duration: 820 },
  unlocking: { next: 'scanning', duration: phoneUnlockTiming.contact },
  scanning: { next: 'unlocked', duration: phoneUnlockTiming.scan },
  unlocked: { next: 'home', duration: phoneUnlockTiming.confirm },
  launch: { next: 'aim', duration: 360 },
  green: { next: 'cross', duration: 650 },
  enterSchool: { next: 'schoolLessons', duration: schoolDoorDuration },
  leaveSchool: { next: 'schoolNotification', duration: schoolDoorDuration },
  dadWaiting: { next: 'dadReply', duration: 1000 },
  returnWait: { next: 'returnGreen', duration: 1400 },
  returnGreen: { next: 'returnCross', duration: 650 },
  undress: { next: 'undressReady', duration: outfitChangeTiming.cover },
  undressReady: { next: 'hallwayToDad', duration: outfitChangeTiming.reveal },
}

const phoneBeats: Partial<Record<Beat, { screen: PhoneScreen; next: Beat }>> = {
  drawPhone: { screen: 'drawing', next: 'locked' },
  locked: { screen: 'locked', next: 'unlocking' },
  unlocking: { screen: 'unlocking', next: 'scanning' },
  scanning: { screen: 'scanning', next: 'unlocked' },
  unlocked: { screen: 'unlocked', next: 'home' },
  home: { screen: 'home', next: 'launch' },
  launch: { screen: 'launch', next: 'aim' },
  aim: { screen: 'aim', next: 'photo' },
  photo: { screen: 'photo', next: 'typing' },
  typing: { screen: 'typing', next: 'answer' },
  answer: { screen: 'answer', next: 'discovery' },
  vacancySearch: { screen: 'vacancySearch', next: 'vacancies' },
  messenger: { screen: 'messenger', next: 'chat' },
  schoolReply: { screen: 'schoolReply', next: 'companyPage' },
  companyPage: { screen: 'companyPage', next: 'shareEvent' },
  shareEvent: { screen: 'shareEvent', next: 'dadDraft' },
  dadDraft: { screen: 'dadDraft', next: 'dadWaiting' },
  dadWaiting: { screen: 'dadWaiting', next: 'dadReply' },
  dadReply: { screen: 'dadReply', next: 'schoolReturn' },
  chat: { screen: 'chat', next: 'chatSent' },
  chatSent: { screen: 'chatSent', next: 'walkToSchool' },
  vacancies: { screen: 'vacancies', next: 'worry' },
}

const browserBack: Partial<Record<Beat, Beat>> = { photo: 'home', typing: 'photo', answer: 'photo', companyPage: 'schoolReply' }

const routineStops: Partial<Record<Beat, number>> = {
  getUp: morningRoutes.bedroomWalk.start,
  leaveBedroom: morningRoutes.bedroomWalk.end,
  enterBathroom: morningRoutes.hallwayToBathroom.end,
  brush: morningRoutes.bathroom.end,
  leaveBathroom: morningRoutes.bathroomExit.end,
  dress: morningRoutes.hallway.end,
  dressReady: morningRoutes.hallway.end,
  exit: morningRoutes.hallwayExit.end,
  undress: morningRoutes.hallwayHome.end,
  undressReady: morningRoutes.hallwayHome.end,
  dadConversation: morningRoutes.hallwayToDad.end,
  workDad: morningRoutes.hallwayExit.end,
}

const thoughts: Partial<Record<Beat, { text: string; label: string; next: Beat }>> = {
  camera: { text: morningStory.towerThought, label: 'Достать телефон', next: 'drawPhone' },
  discovery: { text: morningStory.discoveryThought, label: 'Продолжить', next: 'green' },
  salaryThought: { text: morningStory.salaryThought, label: 'Продолжить', next: 'sidewalk' },
  worry: { text: morningStory.closingThought, label: 'Продолжить', next: 'chatThought' },
  chatThought: { text: morningStory.chatThought, label: 'Продолжить', next: 'chatPrompt' },
}

function getLocation(beat: Beat): keyof typeof backgrounds {
  switch (beat) {
    case 'overnight': case 'bedroom': case 'getUp': case 'bedroomWalk': case 'leaveBedroom': return 'bedroom'
    case 'bathroom': case 'brush': case 'bathroomExit': case 'leaveBathroom': return 'bathroom'
    case 'hallwayToBathroom': case 'enterBathroom': case 'hallway': case 'hallwayWork': case 'dress': case 'dressReady': case 'hallwayExit': case 'exit': case 'hallwayHome': case 'hallwayToDad':
    case 'undress': case 'undressReady': case 'dadConversation': case 'workDad': return 'hallway'
    case 'stairUpper': case 'stairLower': case 'stairwell': case 'streetDoor':
    case 'stairwellHome': case 'returnStairLower': case 'returnStairUpper': return 'stairwell'
    case 'courtyard': case 'courtyardHome': return 'courtyard'
    case 'school': case 'enterSchool': case 'schoolLessons': case 'leaveSchool':
    case 'schoolNotification': case 'schoolReturn': return 'school'
    default: return 'street'
  }
}

function isWalkBeat(beat: Beat): beat is MorningRouteId {
  return Object.hasOwn(morningRoutes, beat)
}

export function MorningIntro({ initialBeat, previewPhoto, startAfterSchool = false }: {
  initialBeat?: Beat
  previewPhoto?: CameraFrame
  startAfterSchool?: boolean
} = {}) {
  const centerVisit = useGameStore((state) => state.centerVisit)
  if (centerVisit?.meetingStep === 'mondayUp') return <MorningRoutine key="work" initialBeat="getUp" workMorning />
  if (centerVisit) return <CenterVisitScene visit={centerVisit} />
  return <MorningRoutine initialBeat={initialBeat} previewPhoto={previewPhoto} startAfterSchool={startAfterSchool} />
}

function MorningRoutine({ initialBeat, previewPhoto, startAfterSchool = false, workMorning = false }: {
  initialBeat?: Beat | undefined
  previewPhoto?: CameraFrame | undefined
  startAfterSchool?: boolean
  workMorning?: boolean
}) {
  const checkpoint = useGameStore((state) => state.checkpoint)
  const reachHomeCheckpoint = useGameStore((state) => state.reachHomeCheckpoint)
  const [beat, setBeat] = useState<Beat>(() => initialBeat ?? (checkpoint === 'returned_home' ? 'hallwayHome' : 'overnight'))
  const wakeAtDawn = useCallback(() => setBeat('bedroom'), [])
  const [phoneApp, setPhoneApp] = useState<PhoneApp>(startAfterSchool ? 'messenger' : 'camera')
  const finishLessons = useCallback(() => setBeat('leaveSchool'), [])
  const [photo, setPhoto] = useState<CameraFrame | undefined>(previewPhoto)
  const beatClock = useRef<{ beat: Beat; remaining: number } | null>(null)
  const [afterSchool, setAfterSchool] = useState(startAfterSchool)
  const [dadLineIndex, setDadLineIndex] = useState(0)
  const [lookingOutWindow, setLookingOutWindow] = useState(false)
  const finishWorkMorning = useGameStore((state) => state.finishWorkMorning)
  const startCenterVisit = useGameStore((state) => state.startCenterVisit)
  const blocked = useGameStore((state) => state.isPaused)
  const ascending = beat === 'returnStairUpper' || beat === 'returnStairLower'
  const onStairs = ascending || beat === 'stairUpper' || beat === 'stairLower'
  const crossing = beat === 'cross' || beat === 'returnCross'
  const autoWalk = onStairs || crossing
  const route = isWalkBeat(beat) ? beat : beat === 'getUp' ? 'bedroomWalk' : null
  const walk = useMorningWalk(route, blocked || beat === 'getUp' || lookingOutWindow, autoWalk)
  const atBathroomWindow = (beat === 'bathroom' || beat === 'bathroomExit') && (walk.x ?? 0) >= 78
  const prompt = workMorning && beat === 'hallwayExit'
    ? { next: 'workDad' as const, label: 'Поговорить с папой', text: 'Папа у входной двери', phoneApp: undefined }
    : actionPrompts[beat]
  const action = !autoWalk && (!route || walk.arrived) ? prompt : undefined
  const interaction = action?.next ?? (beat === 'camera' ? 'drawPhone' : null)

  const interactionApp = action?.phoneApp
  const advanceInteraction = useCallback((next: Beat) => {
    if (beat === 'schoolNotification') setAfterSchool(true)
    if (interactionApp) setPhoneApp(interactionApp)
    if (next === 'hallwayHome') reachHomeCheckpoint()
    setBeat(next)
  }, [beat, interactionApp, reachHomeCheckpoint])

  useEffect(() => {
    if (!autoWalk || !walk.arrived || blocked) return
    if (onStairs) advanceInteraction(ascending ? 'hallwayHome' : 'stairwell')
    else if (beat === 'cross') advanceInteraction('salaryThought')
    else if (beat === 'returnCross') advanceInteraction('streetHome')
  }, [advanceInteraction, ascending, autoWalk, beat, blocked, onStairs, walk.arrived])

  useEffect(() => {
    const location = getLocation(beat)
    if (location === 'bedroom' || location === 'bathroom' || location === 'hallway') {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'home' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'home' })
    } else if (location === 'school') {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'school' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'home' })
    } else {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'street' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'none' })
    }

    const beatSfx: Partial<Record<Beat, SfxName>> = {
      bedroom: 'alarm',
      leaveBedroom: 'door',
      enterBathroom: 'door',
      leaveBathroom: 'door',
      exit: 'door',
      streetDoor: 'door',
      enterSchool: 'door',
      leaveSchool: 'door',
      brush: 'brush',
      dress: 'zipper',
      undress: 'zipper',
      schoolLessons: 'school_bell',
      schoolNotification: 'phone_notify',
    }
    const sfx = beatSfx[beat]
    if (sfx) eventBus.emit('SFX_PLAY', { name: sfx })
  }, [beat])

  useEffect(() => {
    const transition = timedBeats[beat]
    if (!transition) return
    if (beatClock.current?.beat !== beat) beatClock.current = { beat, remaining: transition.duration }
    if (blocked) return

    const nextBeat = beat === 'leaveBedroom' && workMorning ? 'hallwayWork' : transition.next
    const clock = beatClock.current
    const started = Date.now()
    const timer = window.setTimeout(() => {
      setBeat(nextBeat)
    }, clock.remaining)
    return () => {
      window.clearTimeout(timer)
      clock.remaining = Math.max(0, clock.remaining - (Date.now() - started))
    }
  }, [beat, blocked, workMorning])

  useEffect(() => {
    if (blocked || (!interaction && !atBathroomWindow && !lookingOutWindow)) return
    const next = interaction
    function interact(event: KeyboardEvent) {
      if (event.repeat || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
      if (lookingOutWindow && (event.code === 'KeyE' || event.code === 'Escape')) {
        event.preventDefault()
        setLookingOutWindow(false)
        return
      }
      if (event.code !== 'KeyE') return
      event.preventDefault()
      if (atBathroomWindow) setLookingOutWindow(true)
      else if (next) advanceInteraction(next)
    }
    window.addEventListener('keydown', interact)
    return () => window.removeEventListener('keydown', interact)
  }, [interaction, atBathroomWindow, lookingOutWindow, blocked, advanceInteraction])

  const phone = phoneBeats[beat]
  const location = afterSchool && phone ? 'school' : getLocation(beat)
  const outside = location === 'street' || location === 'courtyard'
  const atSchoolDoor = beat === 'enterSchool' || beat === 'leaveSchool'
  const actorX = walk.x ?? routineStops[beat] ?? (location === 'school' ? morningRoutes.school.end : undefined)
  const inBedroom = location === 'bedroom'
  const crossed = location === 'street' && ([
    'salaryThought', 'sidewalk', 'worry', 'chatThought', 'chatPrompt', 'walkToSchool', 'streetEdge',
    'vacancySearch', 'vacancies', 'messenger', 'chat', 'chatSent', 'streetReturn',
  ].includes(beat) || (phoneApp !== 'camera' && phone !== undefined))
  const stairProgress = onStairs ? walk.x : undefined
  const stairs = stairProgress === undefined ? undefined : stairPosition(stairProgress)
  const crossingProgress = crossing ? (walk.x ?? 0) / 100 : undefined
  const moving = atSchoolDoor || walk.direction !== null
  const green = (crossed && beat !== 'streetReturn') || ['green', 'cross', 'returnGreen', 'returnCross', 'streetHome'].includes(beat)
  const returningOnStreet = ['streetReturn', 'returnWait', 'returnGreen', 'streetHome'].includes(beat)
  const stairFacing = stairProgress !== undefined && stairProgress > stairTurn
    ? (walk.direction === 'up' || (!walk.direction && ascending) ? 'right' : 'left')
    : undefined
  const [bathroomFacing, setBathroomFacing] = useState<NonNullable<typeof walk.direction>>('right')
  useEffect(() => {
    if (location !== 'bathroom') setBathroomFacing('right')
    else if (beat === 'brush') setBathroomFacing('up')
    else if (walk.direction) setBathroomFacing(walk.direction)
  }, [location, beat, walk.direction])

  const facing = location === 'bathroom'
    ? (beat === 'brush' ? 'up' : walk.direction ?? bathroomFacing)
    : stairFacing ?? walk.direction ?? (beat === 'dadConversation' ? 'right'
    : beat === 'approach' ? 'down'
    : beat === 'workDad' ? 'left'
    : beat === 'returnStairLower' ? 'up'
    : beat === 'cross' || beat === 'enterSchool' ? 'up' : location === 'street' && beat !== 'returnCross' ? (returningOnStreet ? 'left' : 'right') : 'down')
  const dressed = location === 'stairwell' || location === 'courtyard' || location === 'street' || location === 'school'
    || beat === 'dressReady' || beat === 'hallwayExit' || beat === 'exit' || beat === 'hallwayHome' || beat === 'undress' || beat === 'workDad'
  const sprite = useHeroSprite(facing, moving && !blocked)

  useEffect(() => {
    if (!moving || blocked) return
    eventBus.emit('SFX_PLAY', { name: 'footstep' })
    const timer = window.setInterval(() => {
      eventBus.emit('SFX_PLAY', { name: 'footstep' })
    }, 340)
    return () => window.clearInterval(timer)
  }, [moving, blocked])
  const back = browserBack[beat]
  const thought = thoughts[beat]
  const returnedClothes = ['undressReady', 'hallwayToDad', 'dadConversation'].includes(beat)
  const workDadInHallway = workMorning && location === 'hallway'
  const dadInHallway = returnedClothes || beat === 'hallwayHome' || beat === 'undress'
  const afternoonOutdoors = ['streetReturn', 'returnWait', 'returnGreen', 'returnCross', 'streetHome', 'courtyardHome'].includes(beat)
  const dadLine = homeConversation[dadLineIndex]
  const useThoughtBox = beat === 'salaryThought' || beat === 'worry' || beat === 'chatThought'

  const routeHotspots: Partial<Record<Beat, HotspotRect>> = {
    bedroomWalk: { left: 10, bottom: 18, width: 10, height: 60 },
    hallwayToBathroom: { left: apartmentDoors.bathroom, bottom: 16, width: 10, height: 62 },
    bathroom: { left: 48, bottom: 26, width: 16, height: 34 },
    bathroomExit: { left: 12, bottom: 16, width: 10, height: 60 },
    hallway: { left: 53, bottom: 42, width: 14, height: 30 },
    hallwayWork: { left: 53, bottom: 42, width: 14, height: 30 },
    hallwayHome: { left: 53, bottom: 42, width: 14, height: 30 },
    hallwayExit: { left: workMorning ? apartmentDoors.entrance - 7 : apartmentDoors.entrance, bottom: 14, width: 10, height: 62 },
    hallwayToDad: { left: apartmentDoors.bedroom + 1, bottom: 10, width: 10, height: 54 },
    stairwell: { left: 84, bottom: 14, width: 12, height: 58 },
    stairwellHome: { left: 20, bottom: 14, width: 14, height: 48 },
    courtyard: { left: 83, bottom: 14, width: 12, height: 42 },
    courtyardHome: { left: 17, bottom: 14, width: 12, height: 52 },
    approach: { left: 44, bottom: 16, width: 10, height: 46 },
    walkToSchool: { left: 92, bottom: 18, width: 10, height: 40 },
    streetReturn: { left: 44, bottom: 16, width: 10, height: 46 },
    streetHome: { left: 13, bottom: 16, width: 10, height: 44 },
    school: { left: 74, bottom: 14, width: 14, height: 48 },
    schoolReturn: { left: 10, bottom: 14, width: 10, height: 44 },
  }
  const activeHotspot = routeHotspots[beat]
  const phoneStep = beat === 'schoolNotification' ? 'Достань телефон'
    : beat === 'drawPhone' || beat === 'locked' || beat === 'unlocking' || beat === 'scanning' ? 'Разблокируй телефон'
    : beat === 'unlocked' || beat === 'home' || beat === 'launch' ? phoneAppSteps[phoneApp]
    : beat === 'messenger' ? 'Открой городской чат'
    : undefined
  const homeStep = homeObjectiveSteps[beat]
  const invitationStep = invitationSteps[beat]
  const objectiveStep = workMorning ? workMorningSteps[beat]
    : homeStep ?? invitationStep ?? phoneStep ?? schoolObjectiveSteps[beat]
  const readingNotification = beat === 'leaveSchool' || beat === 'schoolNotification' || (afterSchool && phoneStep !== undefined)
  const goal = workMorning ? internshipMorningGoal : homeStep ? homeGoal
    : invitationStep ? (beat === 'schoolReply' ? invitationGoal : registrationGoal)
    : readingNotification ? senderGoal : schoolGoal
  const objective = objectiveStep ? <SceneObjective goal={goal} step={objectiveStep} />
    : beat === 'worry' || beat === 'leaveSchool' ? <SceneObjective goal={goal} /> : undefined

  if (lookingOutWindow) return <BathroomWindowView morning paused={blocked} onClose={() => setLookingOutWindow(false)} />

  return (
    <main className="dinner-scene morning-scene" data-beat={beat} data-blocked={blocked} data-dressed={dressed}
      data-location={location} data-afternoon={afternoonOutdoors}
      style={{
        '--morning-background': `url("${backgrounds[location]}")`,
        '--return-backpack-left': `${returnBag.minX}%`,
        '--return-backpack-depth': `${returnBag.minY}%`,
        '--return-backpack-width': `${returnBag.maxX - returnBag.minX}%`,
        '--school-door-duration': `${schoolDoorDuration}ms`,
        '--toothbrushing-duration': `${toothbrushingDuration}ms`,
        '--outfit-cover-duration': `${outfitChangeTiming.cover}ms`,
        '--outfit-reveal-duration': `${outfitChangeTiming.reveal}ms`,
      } as CSSProperties}
      data-breathing-paused={blocked} data-crossed={crossed} aria-label={workMorning ? 'Утро перед стажировкой' : afterSchool || afternoonOutdoors || returnedClothes ? 'После школы' : 'Ноябрьское утро'}>
      <div className="dinner-scene__stage">
        <div className="dinner-scene__room" data-bedroom-dawn={inBedroom}>
          <HallwayViewport active={location === 'hallway'} x={actorX ?? morningRoutes.hallwayToBathroom.start} showHeroCoat={!dressed}>
            <img className="dinner-scene__background" src={backgrounds[location]} alt="" draggable={false} />
            {location === 'street' && (
              <>
                <div className="morning-scene__beacon" aria-hidden="true" />
                <div className="morning-scene__signal" data-green={green} role="img"
                  aria-label={green ? 'Зелёный сигнал светофора' : 'Красный сигнал светофора'} />
              </>
            )}
            {inBedroom && <BedroomDawn running={beat === 'overnight'} paused={blocked} onFinish={wakeAtDawn} />}
            {(beat === 'overnight' || beat === 'bedroom' || beat === 'getUp') && <SleepingHero phase={beat === 'getUp' ? 'waking' : 'asleep'} />}
            {inBedroom && <RoomLighting config={dawnBedroomLighting} deskLampOn={false} bedsideLampOn={false} lampOffPatch={deskLampOff} />}
            {location === 'school' && <SchoolDaylight phase={beat === 'schoolLessons' ? 'lessons'
              : beat === 'leaveSchool' ? 'exit' : beat === 'school' || beat === 'enterSchool' ? 'morning' : 'afternoon'} paused={blocked}
              background={school} onFinish={finishLessons} />}
            {beat !== 'overnight' && beat !== 'bedroom' && beat !== 'schoolLessons' && <div className="dinner-scene__guest morning-scene__hero"
              data-facing={sprite.mirrored ? 'left' : 'front'} data-heading={facing}
              data-outfit={dressed ? 'street' : 'home'}
              style={stairs ? { left: `${stairs.x}%`, bottom: `${stairs.bottom}%`, scale: String(stairs.scale) }
                : crossingProgress !== undefined ? {
                  left: `${morningRoutes.approach.end}%`,
                  bottom: `${3.5 + 14.5 * crossingProgress}%`,
                  width: `calc(var(--standing-hero-width) * ${1 - .35 * crossingProgress})`,
                } : actorX !== undefined ? (
                walk.usesRoomDepth ? {
                  left: `${actorX}%`,
                  bottom: `${3.5 + walk.y}%`,
                  width: `calc(var(--standing-hero-width) * ${1 - walk.y * 0.18 / 23})`,
                } : {
                  left: `${actorX}%`,
                  translate: walk.y ? `0 ${-walk.y * 2}%` : undefined,
                }
              ) : undefined}
              data-breathing={moving || inBedroom || beat === 'exit' || beat === 'dress' || beat === 'dressReady' || beat === 'brush' ? undefined : 'hero'}>
              <img className="morning-scene__sprite" src={sprite.src} alt={heroName} draggable={false} />
              {dressed && <div className="morning-costume" aria-hidden="true">
                <img src={sprite.src} alt="" draggable={false} />
              </div>}
              {beat === 'schoolNotification' && <div className="morning-school__notification">
                <span className="morning-school__vibration">завибрировал телефон</span>
                <button type="button" className="morning-story-button" aria-label="Достать телефон" aria-keyshortcuts="E"
                  disabled={blocked} onClick={() => advanceInteraction('drawPhone')}>Достать телефон <kbd>E</kbd></button>
              </div>}
              {dressed && <Backpack placement="worn" facing={facing} />}
              {outside && facing !== 'up' && <span className="morning-scene__breath" aria-hidden="true" />}
            </div>}
            {stairProgress !== undefined && stairProgress > stairFoot && <div className="morning-scene__stair-rail" aria-hidden="true">
              <img className="dinner-scene__background morning-scene__handrail-lower" src={stairwell} alt="" draggable={false} />
              {stairProgress > stairTurn && <>
                <img className="dinner-scene__background morning-scene__handrail-upper" src={stairwell} alt="" draggable={false} />
                <img className="dinner-scene__background morning-scene__balusters" src={stairwell} alt="" draggable={false} />
              </>}
            </div>}
            {(location === 'bathroom' || location === 'stairwell') && <MorningIndoorLight room={location} paused={blocked} />}
            {(dadInHallway || workDadInHallway) && <img className="dinner-scene__guest morning-return__dad" src={standingFamilySprites.dad}
              style={{ left: `${workDadInHallway ? apartmentDoors.entrance - 7 : apartmentDoors.bedroom + 1}%` }} data-facing={workDadInHallway ? 'right' : 'left'} alt="Папа" draggable={false} />}
            {returnedClothes && <Backpack placement="ground" facing="down" className="morning-return__backpack" />}
            <MorningRoutineEffects brushing={beat === 'brush'}
              reflection={location === 'bathroom' ? {
                x: actorX ?? morningRoutes.bathroom.start,
                facing,
                moving: moving && !blocked,
                breathing: !moving && beat !== 'brush',
              } : undefined}
              inCourtyard={location === 'courtyard'} />
            {activeHotspot && <InteractiveHotspot {...activeHotspot} active={Boolean(action)} paused={blocked} />}
            {atBathroomWindow && <button type="button" className="prologue-room__trigger"
              style={{ left: '87%', bottom: '52%' }} aria-keyshortcuts="E" disabled={blocked}
              onClick={() => setLookingOutWindow(true)}><span>Посмотреть в окно</span><kbd aria-hidden="true">E</kbd></button>}
          </HallwayViewport>
        </div>
      </div>
      {!phone && objective}
      {(beat === 'leaveBedroom' || beat === 'hallwayToBathroom' || beat === 'enterBathroom' || beat === 'bathroom'
        || beat === 'leaveBathroom' || beat === 'hallway' || beat === 'hallwayWork' || beat === 'exit' || beat === 'stairUpper'
        || beat === 'streetDoor' || beat === 'courtyard' || beat === 'school' || beat === 'dress' || beat === 'dressReady' || beat === 'undress' || beat === 'undressReady') &&
        <div key={beat} className="morning-scene__fade" aria-hidden="true" />}
      {((action && beat !== 'schoolNotification') || (isWalkBeat(beat) && !autoWalk && !walk.arrived)) && (
        <section className="morning-scene__guide" aria-label="Что делать дальше">
          {action && (
            <button type="button" className="morning-story-button" disabled={blocked}
              aria-label={action.label} aria-keyshortcuts="E" onClick={() => advanceInteraction(action.next)}>{action.label} <kbd>E</kbd></button>
          )}
          {isWalkBeat(beat) && !walk.arrived && <kbd>{walk.shortcut}</kbd>}
        </section>
      )}
      {phone && <MorningPhone screen={phone.screen} objective={objective} app={phoneApp} afterSchool={afterSchool} time={afterSchool ? '14:30' : '07:35'} blocked={blocked} onNext={() => {
        const next = beat === 'home' ? homeAppDestinations[phoneApp] : phone.next
        setBeat(beat === 'messenger' && afterSchool ? 'schoolReply' : next)
      }}
        photo={photo} onCapture={(frame) => {
          setPhoto(frame)
          setBeat('photo')
        }}
        onBack={back ? () => setBeat(back) : undefined} />}
      {beat === 'workDad' && <VNDialogBox thought={{
        speaker: 'Папа', text: 'Готов? Поехали', blocked,
        onNext: () => finishWorkMorning(),
      }} />}
      {beat === 'dadConversation' && dadLine && <VNDialogBox key={dadLineIndex} thought={{
        ...dadLine,
        blocked,
        onNext: () => {
          if (dadLineIndex === homeConversation.length - 1) startCenterVisit()
          else setDadLineIndex((index) => index + 1)
        },
      }} />}
      {thought && useThoughtBox &&
        <VNDialogBox key={beat} thought={{ text: thought.text, blocked, onNext: () => setBeat(thought.next) }} />}
      {thought && !useThoughtBox && (
        <section className="morning-scene__thought" aria-label="Мысли героя"
          {...clickToContinue(blocked ? undefined : () => setBeat(thought.next))}>
          <p tabIndex={0} aria-live="polite"><RevealingLine key={beat} text={thought.text} blocked={blocked} /></p>
          <button type="button" className="morning-story-button" disabled={blocked}
            aria-label={thought.label} aria-keyshortcuts={beat === 'camera' ? 'E' : undefined}
            onClick={() => setBeat(thought.next)}>{thought.label === 'Продолжить' ? <span aria-hidden="true">⌄</span> : thought.label}
            {beat === 'camera' && <> <kbd>E</kbd></>}
          </button>
        </section>
      )}
    </main>
  )
}

