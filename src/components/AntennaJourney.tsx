import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import andrey from '../assets/case-02/andrey.png'
import road from '../assets/center/road.webp'
import { MondayLobby } from './MondayLobby'
import { TuesdayLoungeFrame } from './TuesdayLounge'
import { heroName } from '../data/heroIdentity'
import { homeHeroSprites } from '../data/heroSprites'
import { paintDistrict } from './AntennaDistrict'
import { AntennaJourneyVan } from './AntennaJourneyVan'
import { VNDialogBox } from './VNDialogBox'
import './AntennaJourney.css'
import './MorningIntro.css'

type Phase = 'before' | 'after'
export type JourneyStep = 'greeting' | 'reply' | 'invite' | 'officeOut' | 'lounge1' | 'lounge2' | 'lounge3' | 'lounge4' | 'loungeOut' | 'drive' | 'mastReveal' | 'mast1' | 'mast2' | 'mast3' | 'finish' | 'after1' | 'after2' | 'afterFinish'

const lines: Partial<Record<JourneyStep, { speaker: string; text: string }>> = {
  greeting: { speaker: 'Андрей', text: 'Добрый день, коллега! Поздравляю, ты пришёл вовремя и ещё ничего не сломал!' },
  reply: { speaker: heroName, text: 'Уже достижение?' },
  invite: { speaker: 'Андрей', text: 'У нас сегодня выезд. Давай сначала покажу, что случилось.' },
  lounge1: { speaker: 'Андрей', text: 'Из нескольких кварталов жалуются на связь. Местами даже у окна звонок обрывается.' },
  lounge2: { speaker: heroName, text: 'И как понять, где искать проблему?' },
  lounge3: { speaker: 'Андрей', text: 'Мы уже проверили район. Одна антенна смотрит чуть в сторону. Смотри, вот какую часть квартала она должна покрывать.' },
  lounge4: { speaker: 'Андрей', text: 'На месте сравним покрытие с этой границей. Поехали.' },
  mast1: { speaker: 'Андрей', text: 'Олег, ты подожди здесь. Наверх поднимусь я.' },
  mast2: { speaker: heroName, text: 'А как ты поймёшь, что всё получилось?' },
  mast3: { speaker: 'Андрей', text: 'На приборе видно, куда доходит сигнал. Потом покажу тебе карту. Ну, я полез.' },
  after1: { speaker: heroName, text: 'Ну что там было?' },
  after2: { speaker: 'Андрей', text: 'Антенна смотрела мимо части домов. Я поправил её и проверил покрытие. Теперь весь нужный участок в пределах контура.' },
}

const beforeOrder: JourneyStep[] = ['invite', 'officeOut', 'lounge1', 'lounge2', 'lounge3', 'lounge4', 'loungeOut', 'drive', 'mast1', 'mast2', 'mast3', 'finish']
const beforeOrderWithGreeting: JourneyStep[] = ['greeting', 'reply', ...beforeOrder]
const afterOrder: JourneyStep[] = ['after1', 'after2', 'afterFinish']

export default function AntennaJourney({ phase, paused, onDone, route, showGreeting = false }: {
  route?: { order: JourneyStep[]; lines: typeof lines; mastImage?: string }
  phase: Phase; paused: boolean; onDone: () => void; showGreeting?: boolean
}) {
  const before = showGreeting ? beforeOrderWithGreeting : beforeOrder
  const order = route?.order ?? (phase === 'before' ? before : afterOrder)
  const [step, setStep] = useState<JourneyStep>(order[0] ?? (phase === 'before' ? 'invite' : 'after1'))
  const next = useCallback(() => {
    setStep((current) => {
      const index = order.indexOf(current)
      const nextStep = order[index + 1]
      if (!nextStep) return current
      return nextStep
    })
  }, [order])

  const advanceAfterFade = () => {
    if (paused) return
    if (step === 'drive' && order[order.length - 1] === 'drive') return onDone()
    if (step === 'drive' || step === 'officeOut' || step === 'loungeOut') next()
    else if (step === 'finish' || step === 'afterFinish') onDone()
  }

  const isLounge = step === 'lounge1' || step === 'lounge2' || step === 'lounge3' || step === 'lounge4' || step === 'loungeOut'
  const isDrive = step === 'drive'
  const isMast = step.startsWith('mast') || step === 'finish' || step === 'after1' || step === 'after2' || step === 'afterFinish'
  const line = (route?.lines ?? lines)[step]
  const isEndingFade = step === 'loungeOut' || step === 'finish' || step === 'afterFinish'
  const reveal = (step === 'lounge1' && route?.order[0] !== 'lounge1')
    || step === 'mastReveal' || isDrive
    || (!route && (step === 'mast1' || step === 'after1'))
  if (step === 'greeting' || step === 'reply' || step === 'invite' || step === 'officeOut') {
    const officeLine = step === 'officeOut' ? lines.invite! : line!
    const lobbyStep = step === 'greeting' ? 'mondayGreeting' : step === 'reply' ? 'mondayTaskTeaser' : 'mondayInviteToDesk'
    return <>
      <MondayLobby step={lobbyStep} invitation={officeLine.text} speaker={officeLine.speaker}
        paused={paused || step === 'officeOut'} next={next} />
      {step === 'officeOut' && <div className="antenna-journey__fade antenna-journey__fade--out" onAnimationEnd={advanceAfterFade} aria-hidden="true" />}
    </>
  }

  return <main className="antenna-journey internship-ending--office" data-paused={paused} data-phase={phase} aria-label="Поездка на объект">
    <div className={`antenna-journey__scene${isLounge ? ' is-lounge tuesday-lounge' : ''}${isDrive ? ' is-drive' : ''}${isMast ? ' is-mast' : ''}`}>
      {isLounge && <TuesdayLoungeFrame />}
      {isDrive && <>
        <div className="antenna-journey__road" style={{ backgroundImage: `url("${road}")` }} />
        <AntennaJourneyVan />
        <div className="antenna-journey__fade antenna-journey__drive-timing" aria-hidden="true" onAnimationEnd={advanceAfterFade} />
        <div className="center-visit__travel-dots" aria-hidden="true"><span>...</span></div>
      </>}
      {isMast && route?.mastImage && (
        <img src={route.mastImage} alt="Олег и Андрей у ноутбука рядом с вышкой" draggable={false}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      )}
      {isMast && !route?.mastImage && <>
        <GroundView />
        <div className="antenna-journey__mast-tower" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <div className="antenna-journey__mast-fence" aria-hidden="true" />
        <div className="antenna-journey__equipment-cabinet" aria-hidden="true" />
        <img className="antenna-journey__andrey antenna-journey__mast-andrey" src={andrey} alt="Андрей" draggable={false} />
        <img className="antenna-journey__oleg antenna-journey__mast-oleg" src={homeHeroSprites.idle.left} alt={heroName} draggable={false} />
      </>}
      {line && <VNDialogBox key={step} thought={{ speaker: line.speaker, text: line.text, label: isLounge ? 'Разговор в лаунж-зоне' : isMast ? 'Разговор у мачты' : 'Разговор с Андреем', blocked: paused, onNext: next }} />}
      {reveal && <div key={`fade-${step}`} onAnimationEnd={step === 'mastReveal' ? next : undefined} className="antenna-journey__fade antenna-journey__fade--reveal" aria-hidden="true" />}
      {isEndingFade && <div className="antenna-journey__fade antenna-journey__fade--out" onAnimationEnd={advanceAfterFade} aria-hidden="true" />}
    </div>
  </main>
}

function GroundView() {
  const district = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ctx = district.current!.getContext('2d')!
    ctx.save()
    ctx.translate(0, -66)
    paintDistrict(ctx)
    ctx.restore()
    ctx.fillStyle = '#d1d6e0'
    ctx.fillRect(0, 170, 480, 100)
    ctx.fillStyle = '#929aad'
    ctx.fillRect(0, 178, 480, 92)
    for (let i=0; i<270; i++) {
      ctx.fillStyle = i%2 ? '#a8afbe' : '#797f97'
      ctx.fillRect(i*137%480, 180+i*43%90, i%8+1, 1)
    }
    ctx.fillStyle = '#5c657e'
    for (const x of [241,318]) {
      ctx.fillRect(x-18, 220, 36, 4)
      ctx.fillRect(x-12, 218, 26, 7)
    }
  }, [])
  return <canvas className="antenna-journey__district" ref={district} width="480" height="270" aria-hidden="true" />
}
