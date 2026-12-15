import { useEffect, useState, useRef } from 'react'
import { gameStore, useGameStore } from '../store/gameStore'
import { lines } from '../data/wifiStory'
import AntennaJourney, { type JourneyStep } from './AntennaJourney'
import { PauseMenu } from './PauseMenu'
import { MobileControls } from './MobileControls'
import { VNDialogBox } from './VNDialogBox'
import WifiGame from './WifiGame'
import { Blueprint } from './WifiPlan'
import '../App.css'
import './AntennaMonday.css'
import './Station.css'
import './HomeWifi.css'

const route = {
  order: ['lounge1', 'lounge2', 'lounge3', 'lounge4', 'loungeOut', 'drive'] as JourneyStep[],
  lines: { lounge1: lines[0], lounge2: lines[1], lounge3: lines[2], lounge4: lines[3] },
}
const pause = () => gameStore.setState({ isPaused: true })
const finish = () => location.assign('./')
export default function HomeWifi({ onFinish }: { onFinish?: () => void }) {
  const paused = useGameStore((s) => s.isPaused)
  const [step, set] = useState(0)
  const lastPress = useRef(-Infinity)
  const next = () => set(step + 1)
  useEffect(() => {
    gameStore.setState({ mode: 'chapter_end', dialogNodeId: null, checkpoint: 'prologue_01_done' })
    function key(e: KeyboardEvent) {
      if (e.repeat || gameStore.getState().isPaused) return
      if (!onFinish && e.key === 'Escape') {
        e.preventDefault()
        pause()
      }
      if (['Space', 'Enter'].includes(e.code) && e.target === document.body) {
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
    <div className="game-shell ant-monday station wifi" data-embedded={!!onFinish} data-paused={paused}>
      {step > 0 && (
        <div className="ant-district-backdrop">
          <Blueprint />
        </div>
      )}
      <div
        className="station-content"
        ref={(el) => {
          if (el) el.inert = paused
        }}
      >
        <div
          className="ant-stage"
          onClickCapture={(event) => {
            const dialog = (event.target as Element).closest('.morning-scene__thought')
            if (!dialog) return
            const now = performance.now()
            if (now - lastPress.current < 160) {
              event.stopPropagation()
              return
            }
            lastPress.current = now
            const letters = dialog
              .querySelector('.vn-dialog__reveal')
              ?.getAnimations({ subtree: true })
              .filter((animation) => animation.playState === 'running')
            if (letters?.length) {
              event.stopPropagation()
              letters.forEach((animation) => animation.finish())
            }
          }}
        >
          {!step ? (
            <AntennaJourney phase="before" route={route} paused={paused} onDone={next} />
          ) : (
            <>
              <WifiGame paused={paused || step !== 4} ready={step >= 4} finish={next} />
              {(step === 2 || step === 3) && (
                <VNDialogBox
                  key={step}
                  thought={{
                    ...lines[step === 2 ? 4 : 5],
                    label: 'В квартире',
                    blocked: paused,
                    onNext: next,
                  }}
                />
              )}
              {(step === 1 || step === 5) && (
                <div
                  className={
                    'antenna-journey__fade antenna-journey__fade--' + (step === 1 ? 'reveal' : 'out')
                  }
                  onAnimationEnd={step === 1 ? next : (onFinish ?? finish)}
                />
              )}
            </>
          )}
        </div>
        {step !== 5 && (
          <button className="ant-pause" aria-label="Пауза" onClick={pause}>
            Ⅱ
          </button>
        )}
      </div>
      {!onFinish && <MobileControls />}
      {paused && !onFinish && <PauseMenu slotsEnabled={false} onExit={finish} />}
    </div>
  )
}
