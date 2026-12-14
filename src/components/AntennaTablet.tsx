import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { Orientation } from '../engine/antenna'
import { coverage, diagnose, sectorPath, target, zones } from '../engine/antennaCoverage'
import './AntennaTablet.css'

type Props = {
  pose: Orientation
  locked: boolean
  paused: boolean
  hidden: boolean
  onOpen: (open: boolean) => void
  onConnected: () => void
  onFinish: () => void
}

type Job = 'connect' | 'diagnose' | null

const checkLines = ['Проверка оборудования... 25%', 'Проверка покрытия... 50%', 'Проверка ограничений... 75%']
  .map(line => `> ${line}`)

const connectLines = [
  'Поиск оборудования...',
  'Обнаружено устройство ANT-01',
  'Установка соединения...',
  'Соединение установлено',
  'Получение данных покрытия...',
  'Мониторинг активен',
]

export default function AntennaTablet({ pose, locked, paused, hidden, onOpen, onConnected, onFinish }: Props) {
  const [open, setOpen] = useState(false)
  const [connected, setConnected] = useState(false)
  const [job, setJob] = useState<Job>(null)
  const [elapsed, setElapsed] = useState(0)
  const [terminal, setTerminal] = useState(false)
  const [lines, setLines] = useState<string[]>([])
  const [success, setSuccess] = useState(false)
  const [finishPending, setFinishPending] = useState(false)
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ id: number; y: number; moved: boolean } | null>(null)
  const finishCalled = useRef(false)
  const output = useRef<HTMLDivElement>(null)
  const result = connected ? coverage(pose) : null

  useEffect(() => {
    if (!job || paused) return
    const timer = window.setInterval(() => setElapsed(value => value + 100), 100)
    return () => window.clearInterval(timer)
  }, [job, paused])

  useEffect(() => {
    function cancelGesture() {
      drag.current = null
      setDragging(false)
    }
    function onVisibilityChange() {
      if (document.visibilityState !== 'visible') cancelGesture()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('blur', cancelGesture)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('blur', cancelGesture)
    }
  }, [])

  useEffect(() => {
    if (paused || hidden) {
      drag.current = null
      setDragging(false)
    }
  }, [paused, hidden])

  useEffect(() => {
    if (paused || hidden) return
    if (job === 'connect' && elapsed >= 3000) {
      setJob(null)
      setElapsed(0)
      setConnected(true)
      setLines(connectLines.map(line => `> ${line}`))
      setTerminal(true)
      onConnected()
    }
    if (job === 'diagnose' && elapsed >= 2000) {
      const outcome = diagnose(pose)
      setJob(null)
      setElapsed(0)
      if (outcome === 'ok') {
        setSuccess(true)
        setLines(previous => [...previous, ...checkLines, '> Диагностика завершена... 100%', '> Крепления зафиксированы', '> Покрытие соответствует заданию', '> Нарушений не обнаружено', '> СВЯЗЬ НАСТРОЕНА'])
      } else {
        setLines(previous => [...previous, ...checkLines, '> Диагностика завершена... 100%', ...(outcome === 'zone' ? ['> ОШИБКА: пересечение запрещённой зоны'] : ['> ОШИБКА: покрытие вне допуска'])])
      }
    }
  }, [job, elapsed, pose, onConnected, paused, hidden])

  useEffect(() => { if (!hidden) onOpen(open) }, [open, hidden, onOpen])

  function show() {
    if (hidden || paused || job) return
    setOpen(true)
  }

  function hide() {
    if (hidden || paused || job || !open || (success && !finishPending)) return
    setOpen(false)
    if (finishPending && !finishCalled.current) {
      finishCalled.current = true
      setFinishPending(false)
      onFinish()
    }
  }

  function pointerDown(event: PointerEvent<HTMLElement>) {
    if (event.currentTarget.tagName === 'HEADER' && (event.target as Element).closest('button')) return
    if (drag.current || hidden || paused || job || (success && !finishPending) || event.button !== 0) return
    drag.current = { id: event.pointerId, y: event.clientY, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }

  function pointerMove(event: PointerEvent<HTMLElement>) {
    const active = drag.current
    if (paused || hidden || !active || active.id !== event.pointerId) return
    const dy = event.clientY - active.y
    if (Math.abs(dy) > 16) active.moved = true
    if (dy < -36) show()
    if (dy > 36) hide()
  }

  function pointerUp(event: PointerEvent<HTMLElement>) {
    if (drag.current?.id !== event.pointerId) return
    drag.current = null
    setDragging(false)
  }

  function connect() {
    if (hidden || paused || job || connected) return
    setLines([])
    setTerminal(true)
    setElapsed(0)
    setJob('connect')
  }

  function startDiagnosis() {
    if (hidden || paused || job || success) return
    if (!locked) {
      setLines(previous => [...previous, '> Сначала закрепи антенну'])
      setTerminal(true)
      return
    }
    setLines(previous => [...previous, '> Запуск диагностики...'])
    setTerminal(true)
    setElapsed(0)
    setJob('diagnose')
  }

  function disconnect() {
    if (hidden || paused || !success || job || finishPending || finishCalled.current) return
    setConnected(false)
    setLines(previous => [...previous, '> Связь с ANT-01 отключена'])
    setFinishPending(true)
  }

  const progress = job === 'connect' ? Math.min(100, Math.round(elapsed / 30)) : Math.min(100, Math.round(elapsed / 20))
  const visibleLines = job === 'connect'
    ? connectLines.slice(0, 1 + Math.floor(elapsed / 500)).map(line => `> ${line}`)
    : job === 'diagnose'
    ? [...lines, ...checkLines.slice(0, Math.floor(elapsed / 500))]
    : lines

  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight
  }, [terminal, visibleLines.length, job, open])

  return (
    <div className={`antenna-tablet-root${hidden ? ' is-hidden' : ''}`} aria-hidden={hidden}>
      <button style={{ visibility: open || hidden ? 'hidden' : 'visible' }} className="antenna-tablet-peek" type="button" aria-label="Вытянуть прибор" onClick={show} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onLostPointerCapture={pointerUp}>
        <span className="antenna-tablet-peek-led" />
        <span>ANT-01</span><span className="antenna-tablet-peek-grip" />
      </button>
      <section aria-hidden={!open} className={`antenna-tablet${open ? ' is-open' : ''}${dragging ? ' is-dragging' : ''}`} aria-label="Нагрудный прибор">
        <header className="antenna-tablet-header" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onLostPointerCapture={pointerUp}>
          <div className="antenna-tablet-brand"><span className="antenna-tablet-mark">◈</span><span>СВЯЗЬ</span><small>ANT-01</small></div>
          <div className="antenna-tablet-status"><i className={connected ? 'online' : ''} />{connected ? 'МОНИТОРИНГ' : 'ОЖИДАНИЕ'}</div>
          <button type="button" disabled={!!job || (success && !finishPending)} className="antenna-tablet-fold" aria-label="Свернуть прибор" onClick={hide}>⌄</button>
        </header>
        <div className="antenna-tablet-content">
          <div className={`antenna-tablet-map-wrap${terminal ? ' terminal-open' : ''}`}>
            <div className="antenna-tablet-map-top"><span>КАРТА ПОКРЫТИЯ</span><span className="antenna-tablet-live">{connected ? '● АКТИВНО' : '○ НЕТ СВЯЗИ'}</span></div>
            <svg className="antenna-tablet-map" viewBox={terminal ? "0 0 1000 600" : "0 70 1000 500"} role="img" aria-label="Карта зоны покрытия">
              <defs>
                <pattern id="antenna-tablet-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#5db4e6" strokeOpacity=".17" strokeWidth="1" /></pattern>
                <pattern id="antenna-tablet-blocks" width="190" height="150" patternUnits="userSpaceOnUse"><path d="M15 22h68v39H15zM101 12h70v57h-70zM32 79h112v47H32z" fill="#d5ecf1" fillOpacity=".14" stroke="#a8d7e5" strokeOpacity=".28" strokeWidth="3" /></pattern>
              </defs>
              <rect width="1000" height="600" fill="#102a48" /><rect width="1000" height="600" fill="url(#antenna-tablet-blocks)" /><rect width="1000" height="600" fill="url(#antenna-tablet-grid)" />
              <path d="M0 467Q208 402 375 449T710 446T1000 412V600H0Z" fill="#193e59" opacity=".8" />
              {zones.map((zone, i) => <circle key={i} cx={zone.x} cy={zone.y} r={zone.r} className="antenna-tablet-zone" />)}
              {connected && result && <path d={sectorPath(result)} className="antenna-tablet-sector" />}
              <path d={sectorPath(target)} className="antenna-tablet-target" />
              <g className="antenna-tablet-station"><path d="M500 530v-32m-16 32h32m-25-18 9-14 9 14" /><circle cx="500" cy="530" r="20" /></g>
              <text x="522" y="555" className="antenna-tablet-label">ANT-01</text>

            </svg>
            {!connected && !finishPending && <div className="antenna-tablet-map-empty"><b>НЕТ ДАННЫХ ПОКРЫТИЯ</b></div>}
            <div className="antenna-tablet-map-legend"><span><i className="goal" />ЦЕЛЬ</span><span><i className="danger" />ЗАПРЕТНАЯ ЗОНА</span>{connected && <span><i className="signal" />СИГНАЛ</span>}</div>
          </div>
          {terminal && <aside className="antenna-tablet-terminal">
            <div className="antenna-tablet-terminal-head">
              <span>&gt;_ ТЕРМИНАЛ</span>
              <button type="button" aria-label="Закрыть терминал" disabled={paused || !!job}
                onClick={() => setTerminal(false)}>×</button>
            </div>
            <div ref={output} className="antenna-tablet-terminal-body" aria-live="polite">
              {visibleLines.map((line, i) => <p key={i}
                className={line.includes('ОШИБКА') ? 'error' : line.includes('СВЯЗЬ НАСТРОЕНА') ? 'good' : ''}>
                {line}
              </p>)}
              {job && <div className="antenna-tablet-progress"><span style={{ width: `${progress}%` }} /></div>}
            </div>
          </aside>}
        </div>
        <footer className="antenna-tablet-controls">
          {finishPending ? <button type="button" className="antenna-tablet-primary" onClick={hide}>Убрать прибор</button>
            : !connected ? <button className="antenna-tablet-primary" type="button" disabled={!!job} onClick={connect}>
              {job === 'connect' ? `ПОДКЛЮЧЕНИЕ ${progress}%` : 'ПОДКЛЮЧИТЬСЯ'}
            </button> : <>
              <button type="button" className="antenna-tablet-terminal-toggle" aria-label="Открыть или закрыть терминал"
                disabled={paused || !!job} onClick={() => setTerminal(value => !value)}>&gt;_</button>
              <button className="antenna-tablet-primary" type="button" disabled={!!job || success} onClick={startDiagnosis}>
                {job === 'diagnose' ? `ПРОВЕРКА ${progress}%` : 'ПРОВЕРИТЬ'}
              </button>
              <button className={`antenna-tablet-disconnect${success ? ' ready' : ''}`} type="button"
                disabled={!success || !!job} onClick={disconnect}>ОТКЛЮЧИТЬСЯ</button>
            </>}
        </footer>
      </section>
    </div>
  )
}
