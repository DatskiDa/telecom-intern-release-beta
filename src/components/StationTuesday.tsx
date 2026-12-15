import { useEffect, useState } from 'react'
import { gameStore, useGameStore } from '../store/gameStore'
import { story } from '../data/stationStory'
import mastImage from '../assets/case-09/mast.jpg'
import { DistrictBackdrop } from './AntennaMonday'
import AntennaJourney, { type JourneyStep } from './AntennaJourney'
import { PauseMenu } from './PauseMenu'
import { MobileControls } from './MobileControls'
import { SundayEvening } from './SundayEvening'
import StationPanel from './StationPanel'
import './Station.css'

function route(order: JourneyStep[], offset: number) {
  return {
    order,
    mastImage,
    lines: Object.fromEntries(order.filter((k) => /\d$/.test(k)).map((k, i) => [k, story[offset + i]])),
  }
}
const before = route(
  ['lounge1', 'lounge2', 'lounge3', 'lounge4', 'loungeOut', 'drive', 'mastReveal', 'mast1', 'mast2', 'finish'],
  0,
)
const after = route(['mastReveal', 'after1', 'after2', 'mast3', 'afterFinish'], 11)
const handoff = route(['mastReveal', 'after1', 'afterFinish'], 14)
const pause = () => gameStore.setState({ isPaused: true })
export default function StationTuesday({ onFinish }: { onFinish?: () => void }) {
  const paused = useGameStore((s) => s.isPaused)
  const [step, set] = useState(0)
  const [success, save] = useState(false)
  const next = () => set(step + 1)
  useEffect(() => {
    gameStore.setState({ mode: 'chapter_end', dialogNodeId: null, checkpoint: 'prologue_01_done' })
    function key(e: KeyboardEvent) {
      if (e.repeat || gameStore.getState().isPaused) return
      if (!onFinish && e.key === 'Escape') {
        e.preventDefault()
        pause()
      }
      if (['Enter', 'Space'].includes(e.code) && e.target === document.body) {
        e.preventDefault()
        document.querySelector<HTMLButtonElement>('.morning-story-button')?.click()
      }
    }
    const hide = () => {
      if (document.hidden) pause()
    }
    window.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [onFinish])
  return (
    <div className="game-shell ant-monday station" data-embedded={!!onFinish} data-paused={paused}>
      {(step === 0 || step === 3) && (
        <img className="ant-district-backdrop" src={mastImage} alt="" draggable={false} />
      )}
      {(step === 1 || step === 2) && <DistrictBackdrop />}
      <div
        ref={(el) => {
          if (el) el.inert = paused
        }}
        className="station-content"
      >
        {step < 4 ? (
          <div className="ant-stage">
            {step === 0 || step === 3 ? (
              <AntennaJourney
                key={step}
                phase={step ? 'after' : 'before'}
                route={step ? (success ? after : handoff) : before}
                paused={paused}
                onDone={step === 3 && onFinish ? onFinish : next}
              />
            ) : (
              <>
                <StationPanel
                  paused={paused || step === 2}
                  finish={(ok) => {
                    save(ok)
                    next()
                  }}
                />
                <div
                  key={step}
                  className={
                    'antenna-journey__fade antenna-journey__fade--' + (step === 1 ? 'reveal' : 'out')
                  }
                  onAnimationEnd={() => {
                    if (step === 2) next()
                  }}
                />
              </>
            )}
          </div>
        ) : step < 6 ? (
          <SundayEvening
            step={step === 4 ? 'tuesdayAnswer' : 'tuesdayGoHome'}
            paused={paused}
            advance={next}
          />
        ) : (
          <div className="ant-stage">
            <div className="ant-modal">
              <section>
                <h2>Вторник завершён</h2>
                <a href="./">В главное меню</a>
              </section>
            </div>
          </div>
        )}
        {step < 6 && (
          <button className="ant-pause" aria-label="Пауза" onClick={pause}>
            Ⅱ
          </button>
        )}
      </div>
      {!onFinish && <MobileControls />}
      {paused && !onFinish && <PauseMenu slotsEnabled={false} onExit={() => location.assign('./')} />}
    </div>
  )
}
