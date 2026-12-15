import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { antennaPreview } from '../data/antennaPreview'
import { advanceMonday, type MondayStep } from '../engine/antennaTask'
import { gameStore, useGameStore } from '../store/gameStore'
import { PauseMenu } from './PauseMenu'
import { MobileControls } from './MobileControls'
import { MorningIntro } from './MorningIntro'
import { SundayEvening } from './SundayEvening'
import { paintDistrict } from './AntennaDistrict'
import AntennaTask from './AntennaTask'
import AntennaJourney from './AntennaJourney'
import '../App.css'
import './AntennaMonday.css'

const first = antennaPreview === 'antenna-task' ? 'task'
  : antennaPreview === 'antenna-office' ? 'mondayGreeting' : 'mondayWake'

export function DistrictBackdrop() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    paintDistrict(canvas.current!.getContext('2d')!)
  }, [])
  return <canvas className="ant-district-backdrop" ref={canvas} width="480" height="270" aria-hidden="true" />
}

function pause() {
  gameStore.setState({ isPaused: !gameStore.getState().isPaused })
}

export default function AntennaMonday({ onFinish }: { onFinish?: () => void }) {
  const [step, setStep] = useState<MondayStep>(onFinish ? 'before' : first)
  const paused = useGameStore(state => state.isPaused)
  const visit = useGameStore(state => state.centerVisit)
  const next = useCallback(() => {
    const stopped = gameStore.getState().isPaused
    if (step === 'after' && onFinish) {
      if (!stopped) onFinish()
      return
    }
    setStep(current => advanceMonday(current, step, stopped))
  }, [onFinish, step])

  useEffect(() => {
    gameStore.setState({ mode: 'chapter_end', dialogNodeId: null, checkpoint: 'prologue_01_done' })
    const key = (e: KeyboardEvent) => {
      if (!onFinish && e.key === 'Escape' && !e.repeat && !gameStore.getState().isPaused) {
        e.preventDefault()
        pause()
      }
    }
    const hide = () => { if (document.hidden) gameStore.setState({ isPaused: true }) }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [onFinish])

  useEffect(() => {
    if (step !== 'mondayUp' || paused) return
    if (visit?.meetingStep === 'mondayReady') next()
    else if (!visit) gameStore.setState({
      centerVisit: { stage: 'meeting', knowsOffice: true, receptionLine: null, workDay: 1, meetingStep: 'mondayUp' },
    })
  }, [step, visit, paused, next])

  return <div className="game-shell ant-monday" data-embedded={!!onFinish} data-step={step} data-paused={paused}>
    {(step === 'task' || step === 'descentFade' || step === 'before' || step === 'after') && <DistrictBackdrop />}
    {step === 'done' ? <div className="ant-modal"><section>
      <small>ВЕТКА 5 · ПОНЕДЕЛЬНИК</small>
      <h2>Выезд завершён</h2>
      <p>Олег подошёл к папе. Здесь заканчивается тестовый маршрут первого кейса.</p>
      <a href="./">В главное меню</a>
    </section></div> : step === 'task' || step === 'descentFade' || step === 'before' || step === 'after'
      ? <div className="ant-stage">
        {step === 'before' || step === 'after'
          ? <AntennaJourney key={step} phase={step} paused={paused} onDone={next} showGreeting={!!onFinish} />
          : <AntennaTask paused={paused} complete={step === 'descentFade'} onFinish={next} />}
        {step === 'task' && first !== 'task' && <div className="antenna-journey__fade antenna-journey__fade--reveal" aria-hidden="true" />}
        {step === 'descentFade' && <div className="antenna-journey__fade antenna-journey__fade--out" aria-hidden="true" onAnimationEnd={next} />}
      </div>
      : step === 'mondayUp'
        ? visit?.meetingStep === 'mondayUp' && <MorningIntro />
        : <SundayEvening step={step} paused={paused} advance={next} />}
    {!onFinish && <MobileControls />}
    {!paused && step !== 'done' && <button className="ant-pause" aria-label="Пауза" onClick={pause}>Ⅱ</button>}
    {paused && !onFinish && <PauseMenu slotsEnabled={false} onExit={() => window.location.assign('./')} />}
  </div>
}
