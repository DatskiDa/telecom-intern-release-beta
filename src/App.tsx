import { isSundayStep } from './data/sundayEvening'
import { useEffect, useState } from 'react'
import { DeveloperCaseSkip } from './components/SkipTransitionHint'
import { afterWorkTask } from './engine/internshipEnding'
import { PauseMenu } from './components/PauseMenu'
import { MobileControls } from './components/MobileControls'
import { TitleScreen } from './components/TitleScreen'
import { DinnerScene } from './components/DinnerScene'
import { InternshipIntro } from './components/InternshipIntro'
import { hasMobileCallsCheckpoint } from './engine/internshipSave'
import { MorningIntro } from './components/MorningIntro'
import { PrologueFade, PrologueRoom, SleepPrompt } from './components/PrologueRooms'
import { audioManager, initAudioManager } from './engine/audioManager'
import { eventBus } from './engine/eventBus'
import { useGameControls } from './hooks/useGameControls'
import { gameStore, useGameStore } from './store/gameStore'
import { developerPhoto } from './data/developerScenes'
import type { DeveloperScene } from './data/developerScenes'
import './App.css'

export function App() {
  useGameControls()
  const [developerScene, setDeveloperScene] = useState<DeveloperScene>()
  const [resumeDay, setResumeDay] = useState(false)
  const mode = useGameStore((state) => state.mode)
  const visit = useGameStore((state) => state.centerVisit)
  const sleepPrompt = useGameStore((state) => state.sleepPrompt)
  const isPaused = useGameStore((state) => state.isPaused)
  const isMoving = useGameStore((state) => state.isMoving)
  const roomId = useGameStore((state) => state.roomId)

  useEffect(() => {
    audioManager.applySettings(gameStore.getState().audioSettings)
    audioManager.setMusicEnabled(gameStore.getState().mode === 'title')
    const unsubscribeSettings = gameStore.subscribe((state, previous) => {
      if (state.audioSettings !== previous.audioSettings) audioManager.applySettings(state.audioSettings)
      if (state.mode !== previous.mode) audioManager.setMusicEnabled(state.mode === 'title')
    })
    const unsubscribeTrack = audioManager.subscribe(() => {
      const track = audioManager.getCurrentTrack()
      const { audioSettings } = gameStore.getState()
      if (track && track.index !== audioSettings.currentTrackIndex) {
        gameStore.setState({ audioSettings: { ...audioSettings, currentTrackIndex: track.index } })
      }
    })
    const onUiClick = (event: MouseEvent) => {
      const target = event.target
      if (target instanceof Element && target.closest('button:not(:disabled):not([data-no-click-sfx])')) {
        eventBus.emit('SFX_PLAY', { name: 'ui_click' })
      }
    }
    window.addEventListener('click', onUiClick, { capture: true })
    const dispose = initAudioManager()

    return () => {
      window.removeEventListener('click', onUiClick, { capture: true })
      unsubscribeTrack()
      unsubscribeSettings()
      dispose()
    }
  }, [])

  useEffect(() => {
    if (!isMoving || isPaused) return
    eventBus.emit('SFX_PLAY', { name: 'footstep' })
    const timer = window.setInterval(() => {
      eventBus.emit('SFX_PLAY', { name: 'footstep' })
    }, 340)
    return () => window.clearInterval(timer)
  }, [isMoving, isPaused])

  useEffect(() => {
    if (mode === 'title') {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'none' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'title' })
    } else if (mode === 'vn_dialog' || mode === 'explore') {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'home' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'none' })
    } else if (mode === 'fade_out') {
      eventBus.emit('AMBIENT_CHANGED', { scene: 'none' })
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'none' })
    } else {
      eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'none' })
    }
  }, [mode])

  useEffect(() => {
    if (mode === 'title') setDeveloperScene(undefined)
    if (mode !== 'chapter_end') setResumeDay(false)
  }, [mode])

  function openDeveloperScene(scene: DeveloperScene) {
    setDeveloperScene(scene)
    setResumeDay(false)
    gameStore.getState().startNewGame()
    if (scene.kind === 'dialog') {
      gameStore.setState({ mode: 'vn_dialog', roomId: scene.room, dialogNodeId: scene.node })
    } else if (scene.kind === 'room') {
      gameStore.setState({ mode: 'explore', roomId: scene.room, playerX: scene.x, playerY: 0, dialogNodeId: null })
    } else {
      gameStore.setState({ mode: 'chapter_end', checkpoint: 'prologue_01_done', dialogNodeId: null })
      if (scene.kind === 'center') gameStore.getState().startCenterVisit(scene.stage)
      if (scene.kind === 'meeting' || scene.kind === 'branch') {
        gameStore.getState().startCenterVisit('meeting')
        const { centerVisit } = gameStore.getState()
        if (!centerVisit) return
        if (scene.kind === 'branch') {
          gameStore.setState({ centerVisit: {
            ...centerVisit, meetingStep: 'mondayWake', meetingAnswers: scene.answers, workDay: 1,
          } })
          return
        }
        gameStore.setState({
          centerVisit: {
            ...centerVisit,
            ...((scene.step === 'workWalkToDad' || scene.step === 'workGoHome') && scene.day === 3 ? { farewellSeen: true as const } : {}),
            meetingStep: scene.step,
            developerWorkCase: scene.workCase,
            incident: scene.incident,
            workDay: scene.day ?? 1,
            ...(scene.step === 'sundayTitle' || isSundayStep(scene.step)
              ? { meetingAnswers: { work: 0, interest: 0, pace: 0 } }
              : {}),
          },
        })
      }
    }
  }

  const [developerEnabled, setDeveloperEnabled] = useState(() =>
    import.meta.env.DEV || new URLSearchParams(window.location.search).get('dev') === '1')

  function unlockDeveloperMode() {
    const url = new URL(window.location.href)
    url.searchParams.set('dev', '1')
    window.history.replaceState(window.history.state, '', url)
    setDeveloperEnabled(true)
  }
  const canSkipWorkCase = developerEnabled && mode === 'chapter_end' && !resumeDay && visit?.meetingStep === 'workTask'
  function skipWorkCase() {
    const state = gameStore.getState()
    if (!canSkipWorkCase || !visit || state.mode !== 'chapter_end' || state.centerVisit !== visit) return
    if (visit.developerWorkCase !== undefined) state.resetGame()
    else gameStore.setState({ centerVisit: afterWorkTask(visit), isPaused: false })
  }
  if (mode === 'title') return <TitleScreen animatedTransition onDeveloperScene={developerEnabled ? openDeveloperScene : undefined}
    onUnlockDeveloper={developerEnabled ? undefined : unlockDeveloperMode}
    onResumeInternship={hasMobileCallsCheckpoint() ? () => {
    setResumeDay(true)
    gameStore.setState({ mode: 'chapter_end', centerVisit: null })
  } : undefined} />

  const showDinner = roomId === 'dinner' && (mode === 'vn_dialog' || mode === 'explore')

  return (
    <div className="game-shell">
      {mode === 'chapter_end' ? (resumeDay ? <InternshipIntro resumeDay photo={undefined} blocked={isPaused} onFinish={() => {
        setResumeDay(false)
        gameStore.getState().returnToTitle()
      }} /> : developerScene?.kind === 'morning'
        ? <MorningIntro initialBeat={developerScene.beat} previewPhoto={developerPhoto} startAfterSchool={developerScene.afterSchool === true} />
        : <MorningIntro />) : showDinner ? <DinnerScene /> : <PrologueRoom />}
      {mode === 'fade_out' && <PrologueFade />}
      {sleepPrompt && <SleepPrompt />}
      {canSkipWorkCase && !isPaused && <DeveloperCaseSkip onSkip={skipWorkCase} />}
      {isPaused && <PauseMenu onSkipCase={canSkipWorkCase ? skipWorkCase : undefined} />}
      <MobileControls />
    </div>
  )
}
