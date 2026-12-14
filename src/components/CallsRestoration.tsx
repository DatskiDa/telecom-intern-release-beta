import { heroName } from '../data/heroIdentity'
import { VNDialogBox } from './VNDialogBox'
import { SceneObjective } from './SceneObjective'
import workplace from '../assets/case-02/workplace.webp'
import engineer from '../assets/case-02/andrey.png'
import monitor from '../assets/case-02/monitor.webp'
import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import { callsBriefing, callsCommands, callsDebrief, callsInitialQueue, callsInstruction, callsLines, callsRoutes, callsTimings } from '../data/callsCase'
import { homeHeroSprites } from '../data/heroSprites'
import { callsQueue, checkCalls, commandNeedsNumber, newCallsState, runCallsCommand } from '../engine/callsCase'
import type { CallsCommand, CallsRoute, CallsState } from '../types/engine'
import './CallsRestoration.css'

type Phase = 'arrival' | 'office' | 'briefing' | 'dark' | 'monitor' | 'zoom' | 'map' | 'success' | 'pullback' | 'debrief' | 'exit'
const nextPhase = { arrival: 'briefing', office: 'briefing', dark: 'monitor', monitor: 'zoom', zoom: 'map', success: 'pullback', pullback: 'debrief' } as const
const commands = Object.keys(callsCommands) as CallsCommand[]
const commandLabels: Record<CallsCommand, string> = {
  ПРОВЕРИТЬ: 'Проверить линию',
  НАГРУЗКА: 'Показать нагрузку',
  ПРЕДЕЛ: 'Показать предел',
  ДОБАВИТЬ: 'Перенести звонки',
  УБРАТЬ: 'Вернуть звонки в очередь',
}
const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
const stageRoutes = [...callsRoutes.slice(0, 3), 'main', ...callsRoutes.slice(3)] as const
function RouteMap({ state, selected, disabled, open }: {
  state: CallsState; selected: CallsRoute | null; disabled: boolean; open: (route: CallsRoute | 'main') => void
}) {
  return <svg className="restoration-map" viewBox="0 0 960 420" aria-label="Карта линий" role="group">
    {stageRoutes.map((route, index) => {
      const row = 48 + index * 54
      const inset = 210 - Math.abs(index - 3) * 20
      const primary = route === 'main'
      const active = !disabled
      const label = primary ? 'Основная линия · × повреждена' : `Резерв ${route}`
      let status: 'broken' | 'available' | 'full' | undefined = primary ? 'broken' : undefined
      let displayLabel = label
      if (!primary) {
        const info = state[route]
        const line = callsLines[route]
        if (info.checked && !line) {
          status = 'broken'
          displayLabel = `${label} · × неисправна`
        } else if (info.loadKnown && info.limitKnown && line) {
          const free = line.limit - (line.load + info.added)
          status = free > 0 ? 'available' : 'full'
          displayLabel = free > 0 ? `${label} · свободно ${free}` : `${label} · заполнена`
        } else if (info.checked && line) {
          displayLabel = `${label} · исправна`
        }
      }
      const port = 174 + index * 12
      const path = `M 94 ${port} H ${inset - 45} L ${inset} ${row} H ${960 - inset} L ${1005 - inset} ${port} H 866`
      return <g key={route} data-status={status} data-selected={selected === route}>
        <path className="restoration-map__line" d={path} />
        {active && <path className="restoration-map__hit" d={path} tabIndex={0} role="button" aria-label={label}
          onClick={() => open(route)} onKeyDown={(event) => {
            if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); open(route) }
          }} />}
        <text x="480" y={row - 10} textAnchor="middle" onClick={active ? () => open(route) : undefined}>{displayLabel}</text>
      </g>
    })}
    {[68, 892].map((x, index) => <g key={x} className="restoration-map__node">
      <rect x={x - 27} y="163" width="54" height="94" rx="8" />
      <text x={x} y="281" textAnchor="middle">{index === 0 ? 'Узел 1' : 'Узел 2'}</text>
    </g>)}
  </svg>
}

export function CallsRestoration({ paused, onFinish, monday = false }: { paused: boolean; onFinish: () => void; monday?: boolean }) {
  const [phase, setPhase] = useState<Phase>(monday ? 'arrival' : 'office')
  const [briefingIndex, setBriefingIndex] = useState(0)
  const [state, setState] = useState(newCallsState)
  const [mainInfo, setMainInfo] = useState(false)
  const [hint, setHint] = useState(false)
  const [instruction, setInstruction] = useState(true)
  const [selected, setSelected] = useState<CallsRoute | null>(null)
  const [command, setCommand] = useState<CallsCommand | ''>('')
  const [number, setNumber] = useState('')
  const [keypad, setKeypad] = useState(false)
  const clock = useRef<{ phase: Phase; remaining: number }>()
  const log = useRef<HTMLDivElement>(null)
  const numberInput = useRef<HTMLInputElement>(null)
  const useTouchKeypad = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const queue = callsQueue(state)
  const interactive = !paused && phase === 'map'
  const amount = Number(number)
  const canExecute = interactive && command !== '' &&
    (!commandNeedsNumber(command) || (Number.isSafeInteger(amount) && amount > 0))
  const journal = selected ? state[selected].journal : undefined

  useEffect(() => {
    if (phase === 'map' || phase === 'briefing' || phase === 'debrief') return
    if (clock.current?.phase !== phase) clock.current = { phase, remaining: callsTimings[phase] }
    if (paused) return
    const timer = clock.current
    const start = Date.now()
    const timeout = window.setTimeout(() => {
      if (phase === 'exit') onFinish()
      else setPhase(nextPhase[phase])
    }, timer.remaining)
    return () => {
      window.clearTimeout(timeout)
      timer.remaining = Math.max(0, timer.remaining - (Date.now() - start))
    }
  }, [paused, phase, onFinish])

  useEffect(() => {
    const element = log.current
    if (element) element.scrollTop = element.scrollHeight
  }, [journal])

  function clearInput() {
    setCommand('')
    setNumber('')
    setKeypad(false)
  }

  function selectCommand(value: CallsCommand) {
    setCommand(value)
    setNumber('')
    setKeypad(useTouchKeypad && commandNeedsNumber(value))
    if (!useTouchKeypad && commandNeedsNumber(value)) {
      window.setTimeout(() => numberInput.current?.focus(), 0)
    }
  }

  function execute() {
    if (!canExecute || !selected || !command) return
    setState((previous) => runCallsCommand(previous, selected, command, number))
    clearInput()
  }

  function verify() {
    if (!interactive) return
    const result = checkCalls(state)
    if (result.complete) setPhase('success')
  }

  const map = (enabled: boolean) => <RouteMap state={state} selected={selected} disabled={!enabled}
    open={(route) => { clearInput(); if (route === 'main') setMainInfo(true); else setSelected(route) }} />
  const showOffice = phase === 'arrival' || phase === 'office' || phase === 'briefing' || phase === 'dark'
    || phase === 'pullback' || phase === 'debrief' || phase === 'exit'
  const closeup = phase === 'monitor' || phase === 'zoom'
  const success = phase === 'success' || phase === 'pullback'
  const showObjective = phase === 'map' && !instruction && !selected && !mainInfo

  return <main className="restoration-case" data-phase={phase} data-paused={paused} data-monday-briefing={monday} aria-label="Восстановление мобильных звонков"
    onKeyDownCapture={(event) => {
      if (event.key === 'Enter' && keypad) {
        event.preventDefault()
        event.stopPropagation()
        if (interactive) setKeypad(false)
      } else if (interactive && keypad && !(event.target instanceof HTMLInputElement)) {
        if (digits.includes(event.key)) setNumber((value) => value + event.key)
        else if (event.key === 'Backspace') setNumber((value) => value.slice(0, -1))
        else return
        event.preventDefault()
      }
    }}>
    {showOffice && <div className="restoration-office"
      style={phase === 'pullback' ? { '--calls-pullback-duration': `${callsTimings.pullback}ms` } as CSSProperties : undefined}>
      <div className="restoration-office__frame">
        <img className="restoration-office__background" src={workplace} alt="" />
        <div className="restoration-office__screen">{map(false)}</div>
        <img className="restoration-office__hero" src={homeHeroSprites.seatedBack} alt={`${heroName} за компьютером`} />
        <img className="restoration-office__background restoration-office__chair" src={workplace} alt="" />
        <img className="restoration-office__andrey" src={engineer} alt="Андрей" draggable={false} />
      </div>
    </div>}
    {phase === 'briefing' && <VNDialogBox key={briefingIndex} thought={{
      speaker: 'Андрей', text: callsBriefing[briefingIndex]!, label: 'Объяснение Андрея', blocked: paused,
      onNext: () => {
        if (briefingIndex + 1 === callsBriefing.length) setPhase('dark')
        else setBriefingIndex(briefingIndex + 1)
      },
    }} />}
    {phase === 'debrief' && <VNDialogBox thought={{
      speaker: 'Андрей', text: callsDebrief, label: 'Итог Андрея', blocked: paused, onNext: () => setPhase('exit'),
    }} />}
    {(phase === 'zoom' || phase === 'map' || success) && <>
      {showObjective && <SceneObjective goal="Восстанови мобильные звонки" step={queue === 0 ? 'Проверь звонки'
        : 'Выбери резерв на карте. Если что-то непонятно, открой инструкцию.'} />}
      <header className="restoration-case__header">
        {!showObjective && <h1>Восстановление мобильных звонков</h1>}
        <div className="restoration-case__indicators">
          {success ? <strong className="restoration-case__success" role="status">Вся нагрузка распределена!</strong>
            : <><strong aria-live="polite">В очереди: {queue}</strong>
              <span>Восстановлено: {callsInitialQueue - queue} из {callsInitialQueue}</span>
              <button type="button" disabled={!interactive || instruction || selected !== null || mainInfo}
                onClick={() => setInstruction(true)}>Инструкция</button></>}
        </div>
      </header>
      <div className="restoration-case__map">{map(interactive && !instruction && !selected && !mainInfo)}</div>
      {phase === 'map' && <footer className="restoration-case__actions">
        <div className="restoration-case__updates">
          <p role="status">{queue === 0 ? 'Все звонки распределены. Проверь, восстановилась ли связь.'
            : 'Выбери резерв на карте и проверь его в терминале.'}</p>
          {hint && <p>Открой резерв. Выполни «Проверить линию», затем запроси нагрузку и предел.</p>}
        </div>
        <div className="restoration-case__buttons">
          <button type="button" className="restoration-case__hint" disabled={!interactive || instruction || !!selected || mainInfo}
            aria-expanded={hint} onClick={() => setHint(!hint)}>{hint ? 'Скрыть подсказку' : 'Подсказка Андрея'}</button>
          <button type="button" data-ready={queue === 0 || undefined}
            disabled={queue !== 0 || !interactive || instruction || !!selected || mainInfo}
            onClick={verify}>Проверить звонки</button>
        </div>
      </footer>}
    </>}
    {phase === 'map' && mainInfo && <div className="restoration-case__shade">
      <section className="restoration-panel" role="dialog" aria-modal="true" aria-label="Основная линия">
        <h2>Основная линия</h2>
        <p>Повреждена. Звонки нужно перевести на исправные резервы.</p>
        <button type="button" disabled={!interactive} onClick={() => setMainInfo(false)}>Назад к карте</button>
      </section>
    </div>}
    {closeup && <div className="restoration-closeup"><div className="restoration-closeup__monitor">
      <img src={monitor} alt="" />
      <div className="restoration-closeup__screen">{map(false)}</div>
    </div></div>}
    {phase === 'map' && instruction && <div className="restoration-case__shade">
      <section className="restoration-panel restoration-instructions" role="dialog" aria-modal="true" aria-labelledby="restoration-instructions-title">
        <h2 id="restoration-instructions-title">Инструкция</h2>
        <div className="restoration-instructions__body">
          <p>{callsInstruction.goal}</p>
          <h3>Как работать</h3>
          <ol className="restoration-steps">
            <li>Выбери резервную линию на карте, чтобы открыть терминал.</li>
            <li>Выполни «Проверить линию». Для исправного резерва запроси нагрузку и предел.</li>
            <li>Переведи звонки действием <strong>«Перенести звонки»</strong>, пока в очереди не станет 0, затем нажми «Проверить звонки».</li>
          </ol>
          <dl>{commands.map((item) => <div key={item}><dt>{item}</dt><dd>{callsCommands[item]}</dd></div>)}</dl>
        </div>
        <button type="button" disabled={!interactive} onClick={() => setInstruction(false)}>Понятно</button>
      </section>
    </div>}
    {phase === 'map' && selected && <div className="restoration-case__shade">
      <section className="restoration-panel restoration-terminal" role="dialog" aria-modal="true" aria-labelledby="restoration-terminal-title">
        <header>
          <div className="restoration-terminal__title">
            <h2 id="restoration-terminal-title">Резерв {selected}</h2>
            <span className="restoration-terminal__queue">В очереди: <strong>{queue}</strong></span>
          </div>
          <button type="button" disabled={!interactive} onClick={() => { clearInput(); setSelected(null) }}>Назад к карте</button>
        </header>
        <div className="restoration-terminal__body">
          <div className="restoration-terminal__log" ref={log} role="log" aria-label="Журнал команд">
            {!journal?.length && <p>Выбери команду справа и нажми «Выполнить».</p>}
            {journal?.map((entry, index) => <div key={index}><strong>› {entry.request}</strong><p data-error={entry.error}>{entry.response}</p></div>)}
          </div>
          <div className="restoration-terminal__commands">
            {commands.map((item) => <button key={item} type="button" disabled={!interactive || keypad}
              draggable={interactive && !keypad} onDragStart={(event) => {
                event.dataTransfer.setData('application/x-calls-command', item)
                event.dataTransfer.effectAllowed = 'copy'
              }} onClick={() => selectCommand(item)}><strong>{commandLabels[item]}</strong><span>{callsCommands[item]}</span></button>)}
          </div>
        </div>
        <div className="restoration-terminal__entry" onDragOver={(event) => {
          if (interactive && !keypad && event.dataTransfer.types.includes('application/x-calls-command')) event.preventDefault()
        }} onDrop={(event) => {
          event.preventDefault()
          const value = commands.find((item) => item === event.dataTransfer.getData('application/x-calls-command'))
          if (interactive && !keypad && value) selectCommand(value)
        }}>
          <output aria-label="Выбранная команда">{command ? commandLabels[command] : 'Выбери действие'}</output>
          {commandNeedsNumber(command) && <input ref={numberInput} aria-label="Количество звонков" placeholder="Количество" disabled={!interactive}
            value={number} inputMode={useTouchKeypad ? 'none' : 'numeric'} onFocus={() => { if (useTouchKeypad) setKeypad(true) }} onKeyDown={(event) => {
              if (event.key === 'Enter' && number) {
                event.preventDefault()
                execute()
              }
            }} onChange={(event) => {
              if (/^\d*$/.test(event.target.value)) setNumber(event.target.value)
            }} />}
          {commandNeedsNumber(command) && <button className="restoration-terminal__keyboard-toggle" type="button"
            aria-label="Открыть цифровую клавиатуру" disabled={!interactive} onClick={() => setKeypad(true)}>⌨</button>}
          <button type="button" disabled={!canExecute} onClick={execute}>Выполнить</button>
        </div>
        {keypad && <div className="restoration-keypad" role="group" aria-label="Цифровая клавиатура">
          {digits.map((digit) => <button key={digit} type="button" disabled={!interactive}
            onClick={() => setNumber((value) => value + digit)}>{digit}</button>)}
          <button type="button" disabled={!interactive} onClick={() => setNumber((value) => value.slice(0, -1))} aria-label="Удалить цифру">⌫</button>
          <button type="button" disabled={!interactive} onClick={() => setNumber('')}>Очистить</button>
          <button type="button" disabled={!interactive} onClick={() => setKeypad(false)}>Готово</button>
        </div>}
      </section>
    </div>}
    {(phase === 'arrival' || phase === 'office' || phase === 'dark' || phase === 'exit') &&
      <div className="restoration-case__fade" aria-hidden="true"
        style={phase === 'arrival' || phase === 'exit'
          ? { '--desk-transition-duration': `${callsTimings[phase]}ms` } as CSSProperties : undefined} />}
  </main>
}
