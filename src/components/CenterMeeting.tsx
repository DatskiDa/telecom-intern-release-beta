import { useEffect, useRef, useState } from 'react'
import { SundayEvening } from './SundayEvening'
import { isSundayStep } from '../data/sundayEvening'
import { MeetingForm } from './MeetingForm'
import auditorium from '../assets/center/presentation-room.jpg'
import { meetingLines, meetingSlides } from '../data/meeting'
import { centerVisitGoal } from '../data/centerVisit'
import type { MeetingStep } from '../types/engine'
import { useGameStore } from '../store/gameStore'
import { VNDialogBox } from './VNDialogBox'
import { SceneObjective } from './SceneObjective'
import { MeetingArt } from './MeetingArt'
import './CenterMeeting.css'

export { auditorium }

function MeetingSlide({ index }: { index: 0 | 1 | 2 }) {
  const slide = meetingSlides[index]

  return <section key={index} data-enter={index > 0} className="center-meeting__slide" aria-label="Слайд презентации">
    <header>Телеком-инженер <span>0{index + 1} / 03</span></header>
    <MeetingArt index={index} />
    <h1>{slide.title}</h1>
    {index === 0 && <div className="center-meeting__calendar" aria-label="Календарь с субботы по среду">
      <s className="center-meeting__calendar-weekend center-meeting__calendar-crossed" aria-label="Суббота зачёркнута">Сб</s>
      <span className="center-meeting__calendar-weekend">Вс</span><span>Пн</span><span>Вт</span><span>Ср</span>
    </div>}
    {slide.points.length > 0 && <ul>{slide.points.map((point) => <li key={point}>{point}</li>)}</ul>}
  </section>
}

export function CenterMeeting({ step }: { step: MeetingStep }) {
  const paused = useGameStore((state) => state.isPaused)
  const advance = useGameStore((state) => state.advanceMeeting)
  const timer = useRef<{ step: MeetingStep; remaining: number } | null>(null)
  const [zooming, setZooming] = useState(false)
  const [pullingBack, setPullingBack] = useState(false)

  useEffect(() => {
    if (step !== 'title' && step !== 'sundayTitle') return
    if (timer.current?.step !== step) timer.current = { step, remaining: step === 'title' ? 2500 : 3000 }
    if (paused) return
    const clock = timer.current
    const started = Date.now()
    const timeout = window.setTimeout(() => advance(step), clock.remaining)
    return () => {
      window.clearTimeout(timeout)
      clock.remaining = Math.max(0, clock.remaining - (Date.now() - started))
    }
  }, [step, paused, advance])

  if (step === 'title' || step === 'sundayTitle') {
    const title = step === 'title' ? 'Встреча начинается' : 'Вечер воскресенья'
    return <main className="morning-weekend" data-paused={paused} aria-label={title}><h1>{title}</h1></main>
  }

  if (isSundayStep(step)) return <SundayEvening step={step} paused={paused} advance={advance} />

  const line = typeof step === 'number' ? meetingLines[step] : undefined

  const inRoom = step === 'auditorium'
  const camera = step === 'form' ? (pullingBack ? 'pulling-back' : 'wide')
    : inRoom ? (zooming ? 'zooming' : 'wide') : 'close'

  const showForm = step === 'form' && !pullingBack

  return <main className="center-meeting" data-form={showForm} data-paused={paused} data-camera={camera} aria-label="Кабинет 104">
    <div className="center-meeting__camera" onAnimationEnd={(event) => {
      if (event.target !== event.currentTarget) return
      if (camera === 'zooming') advance('auditorium')
      if (camera === 'pulling-back') setPullingBack(false)
    }}>
      <img className="center-meeting__auditorium" src={auditorium} alt={inRoom ? 'Передняя часть аудитории' : ''} />
      <div className="center-meeting__projection">
        <MeetingSlide index={line?.slide ?? (step === 'form' ? 2 : 0)} />
      </div>
    </div>
    {inRoom && camera === 'wide' && <div className="morning-scene__guide">
      <button type="button" className="morning-story-button" disabled={paused} onClick={() => setZooming(true)}>К презентации</button>
    </div>}
    {(inRoom || line) && <SceneObjective goal={centerVisitGoal}
      step={inRoom ? 'Открой презентацию' : 'Послушай, как пройдёт стажировка'} />}
    {showForm && <MeetingForm paused={paused} />}
    {line && <VNDialogBox key={step} thought={{
      speaker: 'Ведущая', label: 'Презентация стажировки', text: line.text, blocked: paused, onNext: () => {
        if (paused) return
        if (step === meetingLines.length - 1) setPullingBack(true)
        advance(step)
      },
    }} />}
  </main>
}
