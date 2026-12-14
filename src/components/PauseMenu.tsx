import { useEffect, useRef, useState } from 'react'
import { roomHeaders } from '../data/prologueLabels'
import { saveSlotIds } from '../engine/saveSystem'
import { useGameStore } from '../store/gameStore'
import './PauseMenu.css'

type Screen = 'menu' | 'save' | 'load' | 'exit'

const titles: Record<Screen, string> = {
  menu: 'Пауза', save: 'Сохранить игру', load: 'Загрузить игру', exit: 'В главное меню',
}

const formatDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })

export function PauseMenu({ onExit, onSkipCase, slotsEnabled = true }: {
  onExit?: () => void
  onSkipCase?: (() => void) | undefined
  slotsEnabled?: boolean
} = {}) {
  const panel = useRef<HTMLDialogElement>(null)
  const focusTarget = useRef<HTMLButtonElement>(null)
  const resume = useGameStore((state) => state.togglePause)
  const leaveWithoutSaving = useGameStore((state) => state.resetGame)
  const slots = useGameStore((state) => state.saveSlots)
  const save = useGameStore((state) => state.saveGameSlot)
  const load = useGameStore((state) => state.loadGameSlot)
  const deleteSlot = useGameStore((state) => state.deleteGameSlot)
  const { muted, sfxVolume } = useGameStore((state) => state.audioSettings)
  const toggleMute = useGameStore((state) => state.toggleMute)
  const setVolume = useGameStore((state) => state.setSfxVolume)
  const [screen, setScreen] = useState<Screen>('menu')
  const [notice, setNotice] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    const dialog = panel.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [])

  useEffect(() => {
    focusTarget.current?.focus()
  }, [screen])

  function show(next: Screen) {
    setNotice('')
    setScreen(next)
  }

  return (
    <dialog
      ref={panel}
      className="pause-menu"
      aria-labelledby="pause-menu-title"
      aria-describedby={screen === 'exit' ? 'pause-exit-warning' : undefined}
      onKeyDown={(event) => {
        if (screen === 'menu' || event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        if (!event.repeat) show('menu')
      }}
      onCancel={(event) => {
        event.preventDefault()
        if (screen === 'menu') resume()
        else show('menu')
      }}
    >
      <h2 id="pause-menu-title">{titles[screen]}</h2>

      {screen === 'menu' && (
        <div className="pause-menu__stack">
          <button ref={focusTarget} className="pause-menu__primary" onClick={resume}>Продолжить игру</button>
          {onSkipCase && <button className="pause-menu__skip-case" type="button" onClick={onSkipCase}>Пропустить кейс</button>}
          <div className="pause-menu__pair" title={slotsEnabled ? undefined : "Слоты недоступны в тестовом маршруте"}>
            <button disabled={!slotsEnabled} onClick={() => show('save')}>Сохранить игру</button>
            <button disabled={!slotsEnabled} onClick={() => show('load')}>Загрузить игру</button>
          </div>
          <div className="pause-menu__audio" role="group" aria-label="Звук">
            <button className="pause-menu__icon" aria-label={muted ? 'Включить звук' : 'Выключить звук'}
              aria-pressed={muted}
              title={muted ? 'Включить звук' : 'Выключить звук'} onClick={toggleMute}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fillOpacity="0.22" />
                {muted ? (
                  <>
                    <line x1="22" y1="9" x2="16" y2="15" />
                    <line x1="16" y1="9" x2="22" y2="15" />
                  </>
                ) : (
                  <>
                    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                    <path d="M18.8 5.8a9 9 0 0 1 0 12.4" />
                  </>
                )}
              </svg>
            </button>
            <input type="range" min="0" max="100" step="1" value={Math.round(sfxVolume * 100)}
              aria-label="Громкость эффектов" aria-valuetext={`${Math.round(sfxVolume * 100)}%`}
              onChange={(event) => setVolume(event.currentTarget.valueAsNumber / 100)} />
          </div>
          <button className="pause-menu__exit" onClick={() => show('exit')}>В главное меню</button>
        </div>
      )}

      {(screen === 'save' || screen === 'load') && (
        <>
          <ul className="pause-menu__slots">
            {saveSlotIds.map((id, index) => {
              const slot = slots[id]
              return (
                <li key={id} className="pause-menu__slot-row">
                  <button disabled={screen === 'load' && !slot} onClick={() => {
                    if (screen === 'load') load(id)
                    else {
                      save(id)
                      setNotice(`Игра сохранена в слот ${index + 1}`)
                    }
                  }}>
                    <strong>Слот {index + 1}</strong>
                    <span>{slot ? roomHeaders[slot.progress.roomId] : 'Пустой слот'}</span>
                    {slot && <time dateTime={new Date(slot.savedAt).toISOString()}>{formatDate.format(slot.savedAt)}</time>}
                  </button>
                  {slot && (
                    <div className="pause-menu__slot-actions">
                      {confirmDeleteId === id && (
                        <button type="button" className="pause-menu__slot-confirm"
                          aria-label={`Подтвердить удаление слота ${index + 1}`} title="Подтвердить удаление"
                          onClick={() => {
                            deleteSlot(id)
                            setConfirmDeleteId(null)
                            setNotice(`Слот ${index + 1} очищен`)
                          }}>
                          ✓
                        </button>
                      )}
                      <button type="button" className="pause-menu__slot-delete"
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
          {notice && <p className="pause-menu__notice" role="status">{notice}</p>}
          <button ref={focusTarget} className="pause-menu__back" onClick={() => show('menu')}>Назад</button>
        </>
      )}

      {screen === 'exit' && (
        <>
          <p id="pause-exit-warning" className="pause-menu__warning">Вы уверены? Несохранённый прогресс будет потерян.</p>
          <div className="pause-menu__pair">
            <button className="pause-menu__exit" onClick={onExit ?? leaveWithoutSaving}>Да</button>
            <button ref={focusTarget} onClick={() => show('menu')}>Отмена</button>
          </div>
        </>
      )}
    </dialog>
  )
}
