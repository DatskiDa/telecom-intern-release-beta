import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import street from '../assets/prologue-morning.webp'
import dinnerBackground from '../assets/dining-room-bare-window.webp'
import { familySprites } from '../data/familySprites'
import { homeHeroSprites } from '../data/heroSprites'
import type { GameProgress } from '../types/engine'
import { roomHeaders } from '../data/prologueLabels'
import { audioManager } from '../engine/audioManager'
import { eventBus } from '../engine/eventBus'
import { isCompletedVisit } from '../engine/internshipEnding'
import { latestSaveSlotId, saveSlotIds } from '../engine/saveSystem'
import { useGameStore } from '../store/gameStore'
import { useTitleWeather } from '../hooks/useTitleWeather'
import { enterFullscreen } from './FullscreenButton'
import { TitleSettings } from './TitleSettings'
import { developerSceneGroups } from '../data/developerScenes'
import type { DeveloperScene } from '../data/developerScenes'
import './TitleScreen.css'

const LAUNCH_DURATION_MS = 600
const snow = [
  [5, 17, 4], [15, 21, 9], [28, 19, 14], [39, 16, 8], [51, 18, 3],
  [63, 21, 15], [74, 17, 11], [86, 19, 5], [95, 22, 16],
] as const

function saveLocation(progress: GameProgress) {
  if (progress.mode === 'chapter_end' && progress.centerVisit) {
    if (isCompletedVisit(progress.centerVisit)) return 'Стажировка пройдена'
    return { weekend: 'На выходных', drive: 'Поездка в центр', parking: 'Парковка у центра', hall: 'Коридор центра', meeting: 'Кабинет 104' }[progress.centerVisit.stage]
  }
  if (progress.mode === 'chapter_end' && progress.checkpoint === 'returned_home') return 'Возвращение домой · У входа в квартиру'
  if (progress.mode === 'chapter_end') return 'Часть 2 · Утро у вышки'
  if (progress.mode === 'fade_out') return 'Часть 1 · Перед сном'
  if (progress.mode === 'vn_dialog') return 'Часть 1 · Семейный ужин'
  return `Часть 1 · ${roomHeaders[progress.roomId]}`
}

const saveDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })

export function TitleScreen({
  onResumeInternship,
  onDeveloperScene,
  onUnlockDeveloper,
  animatedTransition = false,
}: {
  onResumeInternship?: (() => void) | undefined
  onDeveloperScene?: ((scene: DeveloperScene) => void) | undefined
  onUnlockDeveloper?: (() => void) | undefined
  animatedTransition?: boolean
} = {}) {
  const slots = useGameStore((state) => state.saveSlots)
  const weather = useTitleWeather()
  const [launching, setLaunching] = useState(false)
  const launchTimer = useRef<number | null>(null)
  const launchRaf = useRef<number | null>(null)
  const fadeOwner = useRef(Symbol('title launch music fade'))

  useEffect(() => {
    eventBus.emit('AMBIENT_CHANGED', { scene: 'none' })
    eventBus.emit('MUSIC_MOOD_CHANGED', { mood: 'title' })
    const preloadUrls = [dinnerBackground, homeHeroSprites.seatedBack, ...Object.values(familySprites)]
    for (const url of preloadUrls) {
      const img = new Image()
      img.src = url
    }
    const owner = fadeOwner.current
    return () => {
      if (launchTimer.current !== null) window.clearTimeout(launchTimer.current)
      if (launchRaf.current !== null) cancelAnimationFrame(launchRaf.current)
      audioManager.releaseTemporaryMusicGain(owner)
    }
  }, [])

  const startNewGame = useGameStore((state) => state.startNewGame)
  const loadGameSlot = useGameStore((state) => state.loadGameSlot)
  const deleteGameSlot = useGameStore((state) => state.deleteGameSlot)
  const towerPresses = useRef(0)
  const [sceneKey, setSceneKey] = useState('0:0')
  const [panel, setPanel] = useState<'slots' | 'settings' | 'developer' | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const developerOpen = panel === 'developer'
  const developerId = useId()
  const slotsOpen = panel === 'slots'
  const controls = useRef<HTMLDivElement>(null)
  const slotsId = useId()
  const latest = latestSaveSlotId(slots)
  const latestSlot = latest && slots[latest]

  function play(action: () => void) {
    if (launching) return
    void enterFullscreen()
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (!animatedTransition || reduced) {
      action()
      return
    }
    setLaunching(true)
    const start = performance.now()
    const owner = fadeOwner.current
    audioManager.setTemporaryMusicGain(owner, 1)
    const tickMusic = (now: number) => {
      const progress = Math.min(1, (now - start) / LAUNCH_DURATION_MS)
      audioManager.setTemporaryMusicGain(owner, Math.max(0, 1 - progress))
      if (progress < 1) launchRaf.current = requestAnimationFrame(tickMusic)
    }
    launchRaf.current = requestAnimationFrame(tickMusic)
    launchTimer.current = window.setTimeout(() => {
      if (launchRaf.current !== null) cancelAnimationFrame(launchRaf.current)
      audioManager.releaseTemporaryMusicGain(owner)
      action()
    }, LAUNCH_DURATION_MS)
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (launching) return
    if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    const buttons = Array.from(controls.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
    const visibleButtons = buttons.filter((button) => !button.closest('[hidden]'))
    if (!visibleButtons.length) return
    const current = visibleButtons.findIndex((button) => button === document.activeElement)
    const offset = event.key === 'ArrowDown' ? 1 : -1
    const next = current === -1
      ? (offset === 1 ? 0 : visibleButtons.length - 1)
      : (current + offset + visibleButtons.length) % visibleButtons.length
    event.preventDefault()
    visibleButtons[next]?.focus()
  }

  return (
    <main className="title-screen" data-light={weather.daylight ? 'day' : 'night'}
      data-cloudy={weather.cloudy} data-precipitation={weather.precipitation} data-launching={launching}>
      <div className="title-screen__backdrop">
        <div className="title-screen__art">
          <img src={street} alt="" draggable={false} />
          {onUnlockDeveloper && <button type="button" className="title-screen__tower"
            aria-label="Телевышка" disabled={launching}
            onClick={() => {
              towerPresses.current += 1
              if (towerPresses.current === 5) {
                onUnlockDeveloper()
                setPanel('developer')
              }
            }} />}
          <span className="title-screen__beacon" aria-hidden="true" />
          <span className="title-screen__signal" />
          {weather.precipitation !== 'none' && snow.map(([x, duration, delay]) => <span key={x} className="title-screen__snowflake"
            style={{ left: `${x}%`, animationDuration: `${weather.precipitation === 'rain' ? duration / 12 : duration}s`, animationDelay: `-${delay}s` }} />)}
        </div>
      </div>
      <section className="title-screen__panel" aria-labelledby="game-title">
        <header className="title-screen__heading">
          <h1 id="game-title" aria-label="За пределами вышки">
            <span>ЗА ПРЕДЕЛАМИ</span>
            <span>ВЫШКИ</span>
          </h1>
        </header>
        <div className="title-screen__controls" ref={controls} onKeyDown={navigate}>
          {onResumeInternship && <button className="title-screen__primary" autoFocus disabled={launching}
            aria-label="Продолжить стажировку" aria-describedby="title-internship-resume" onClick={() => play(onResumeInternship)}>
            Продолжить стажировку
            <span id="title-internship-resume" className="title-screen__resume">Часть 4 · Итог первого дня</span>
          </button>}
          {latest && latestSlot && <button className={onResumeInternship ? undefined : 'title-screen__primary'}
            autoFocus={!onResumeInternship} disabled={launching} aria-label="Продолжить" aria-describedby="title-game-resume"
            onClick={() => play(() => loadGameSlot(latest))}>
            Продолжить
            <span id="title-game-resume" className="title-screen__resume">{saveLocation(latestSlot.progress)}</span>
          </button>}
          <button className={!latest && !onResumeInternship ? 'title-screen__primary' : undefined}
            autoFocus={!latest && !onResumeInternship} disabled={launching} onClick={() => play(startNewGame)}>Новая игра</button>
          <button aria-expanded={slotsOpen} aria-controls={slotsId} disabled={launching} onClick={() => setPanel(slotsOpen ? null : 'slots')}>
            Загрузить игру
          </button>
          <ul id={slotsId} className="title-screen__slots" aria-label="Слоты сохранений" hidden={!slotsOpen}>
            {slotsOpen && saveSlotIds.map((id, index) => {
              const slot = slots[id]
              return (
                <li key={id} className="title-screen__slot-row">
                  <button disabled={!slot || launching} onClick={slot ? () => play(() => loadGameSlot(id)) : undefined}>
                    <strong>Слот {index + 1}</strong>
                    {slot ? (
                      <>
                        <time dateTime={new Date(slot.savedAt).toISOString()}>{saveDate.format(slot.savedAt)}</time>
                        <span>{saveLocation(slot.progress)}</span>
                      </>
                    ) : <span>Пустой слот</span>}
                  </button>
                  {slot && (
                    <div className="title-screen__slot-actions">
                      {confirmDeleteId === id && (
                        <button type="button" className="title-screen__slot-confirm" disabled={launching}
                          aria-label={`Подтвердить удаление слота ${index + 1}`} title="Подтвердить удаление"
                          onClick={() => {
                            deleteGameSlot(id)
                            setConfirmDeleteId(null)
                          }}>
                          ✓
                        </button>
                      )}
                      <button type="button" className="title-screen__slot-delete" disabled={launching}
                        aria-label={confirmDeleteId === id ? `Отменить удаление слота ${index + 1}` : `Удалить слот ${index + 1}`}
                        title={confirmDeleteId === id ? 'Отмена' : 'Удалить сохранение'}
                        onClick={() => setConfirmDeleteId(confirmDeleteId === id ? null : id)}>
                        ✕
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <div className="title-screen__utilities">
            <button aria-haspopup="dialog" disabled={launching} onClick={() => setPanel('settings')}>
              Настройки
            </button>
            {onDeveloperScene && <button type="button" aria-label="Выбор сцены для разработчика"
              aria-expanded={developerOpen} aria-controls={developerId} disabled={launching}
              onClick={() => setPanel(developerOpen ? null : 'developer')}>Выбор сцены</button>}
          </div>
          {onDeveloperScene &&
            <form id={developerId} className="title-screen__developer" hidden={!developerOpen} onSubmit={(event) => {
              event.preventDefault()
              if (sceneKey === 'antenna-office') {
                onDeveloperScene({ kind: 'meeting', step: 'workTask', workCase: 1 })
                return
              }
              if (sceneKey === 'home-wifi') {
                onDeveloperScene({ kind: 'meeting', step: 'workTask', workCase: 3 })
                return
              }
              if (sceneKey === 'station-tuesday') {
                onDeveloperScene({ kind: 'meeting', step: 'workTask', workCase: 9 })
                return
              }
              if (sceneKey.startsWith('antenna-')) {
                window.location.assign('?dev=1&preview=' + sceneKey)
                return
              }
              const [group, index] = sceneKey.split(':').map(Number)
              const scene = developerSceneGroups[group ?? -1]?.scenes[index ?? -1]
              if (scene) onDeveloperScene(scene.target)
            }}>
              <label htmlFor="developer-scene">Сцена</label>
              <select id="developer-scene" value={sceneKey} onChange={(event) => setSceneKey(event.target.value)}>
                {developerSceneGroups.map((group, groupIndex) => <optgroup key={group.label} label={group.label}>
                  {group.label === 'Тестовые запуски кейсов'
                    ? [
                        <option key="case-1" value="antenna-office">Кейс 1 · Настройка антенны</option>,
                        ...group.scenes.slice(0, 1).map((scene, index) => <option key={scene.label} value={`${groupIndex}:${index}`}>{scene.label}</option>),
                        <option key="case-3" value="home-wifi">Кейс 3 · Настройка домашнего Wi-Fi</option>,
                        ...group.scenes.slice(1, 7).map((scene, index) => <option key={scene.label} value={`${groupIndex}:${index + 1}`}>{scene.label}</option>),
                        <option key="case-9" value="station-tuesday">Кейс 9 · Запуск базовой станции</option>,
                        ...group.scenes.slice(7).map((scene, index) => <option key={scene.label} value={`${groupIndex}:${index + 7}`}>{scene.label}</option>),
                      ]
                    : group.scenes.map((scene, index) => <option key={scene.label} value={`${groupIndex}:${index}`}>{scene.label}</option>)}
                </optgroup>)}
                <optgroup label="Ветка 5 · Изолированный запуск">
                  <option value="antenna-monday">Кейс 1 · С утра понедельника</option>
                  <option value="antenna-task">Кейс 1 · Сразу к антенне</option>
                </optgroup>
              </select>
              <button type="submit">Открыть сцену</button>
            </form>
          }
        </div>
      </section>
      <div className="title-screen__curtain" aria-hidden="true" />
      {panel === 'settings' && <TitleSettings onClose={() => setPanel(null)} />}
    </main>
  )
}
