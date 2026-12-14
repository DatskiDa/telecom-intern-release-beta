import { useEffect, useId, useRef } from 'react'
import { useGameStore } from '../store/gameStore'
import { FullscreenButton } from './FullscreenButton'
import './TitleSettings.css'

export function TitleSettings({ onClose }: { onClose: () => void }) {
  const panel = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const { muted, sfxVolume } = useGameStore((state) => state.audioSettings)
  const setSfxVolume = useGameStore((state) => state.setSfxVolume)
  const toggleMute = useGameStore((state) => state.toggleMute)

  useEffect(() => {
    const dialog = panel.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return <dialog className="title-settings" ref={panel} aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onClose() }}>
    <header>
      <h2 id={titleId}>Настройки</h2>
      <button type="button" autoFocus onClick={onClose}>Назад</button>
    </header>
    <fieldset>
      <legend>Звук</legend>
      <button type="button" aria-pressed={muted} onClick={toggleMute}>
        {muted ? 'Включить звук' : 'Выключить звук'}
      </button>
      <label><span>Эффекты</span><span>{Math.round(sfxVolume * 100)}%</span>
        <input type="range" min={0} max={1} step={.01} value={sfxVolume}
          onChange={(event) => setSfxVolume(event.target.valueAsNumber)} />
      </label>
    </fieldset>
    <fieldset>
      <legend>Экран</legend>
      <FullscreenButton />
    </fieldset>
    <fieldset>
      <legend>Управление</legend>
      <dl>
        <dt>Ходьба</dt><dd><kbd>A</kbd> <kbd>D</kbd> или <kbd>←</kbd> <kbd>→</kbd></dd>
        <dt>В глубину комнаты</dt><dd><kbd>W</kbd> <kbd>S</kbd> или <kbd>↑</kbd> <kbd>↓</kbd></dd>
        <dt>Взаимодействие</dt><dd><kbd>E</kbd></dd>
        <dt>Пауза</dt><dd><kbd>Esc</kbd></dd>
      </dl>
    </fieldset>
  </dialog>
}
