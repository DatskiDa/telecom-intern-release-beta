import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import office from '../assets/case-05/office.webp'
import monitors from '../assets/case-05/monitors.webp'
import { homeHeroSprites } from '../data/heroSprites'
import { fiberArchive, fiberBriefing, fiberDiagnosis, fiberMapHelp, fiberCommands, fiberCommandDescriptions, fiberDock, fiberMap, fiberReplies, fiberRoute } from '../data/fiberCase'
import { SceneObjective } from './SceneObjective'
import { canDispatchFiber, dispatchFiber, fiberHint, fiberMissHint, newFiberState, pathAlongFiber, pointAlongFiber, projectOntoFiber, retryFiber, runFiberCommand } from '../engine/fiberCase'
import type { FiberCommand, FiberPoint, FiberState } from '../types/engine'
import { VNDialogBox } from './VNDialogBox'
import './FiberBreakCase.css'

const houses = [[530, 380], [950, 380], [1370, 380], [530, 930], [950, 930], [1370, 930]] as const
const coordinates = (points: FiberPoint[]) => points.map(({ x, y }) => `${x},${y}`).join(' ')

const visibleCable = coordinates([{ x: -40, y: fiberRoute[0]!.y }, ...fiberRoute, { x: -40, y: fiberRoute.at(-1)!.y }])

function FiberMap({ state, blocked, scanDistance, onScan }: {
  state: FiberState
  blocked: boolean
  scanDistance: number | null
  onScan: (distance: number) => void
}) {
  const dragging = useRef<number | null>(null)

  function locateAndScan(event: PointerEvent<SVGSVGElement>) {
    const svg = event.currentTarget
    const matrix = svg.getScreenCTM()
    if (!matrix) return
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    const { distance } = projectOntoFiber(fiberRoute, { x, y })
    onScan(distance)
  }

  const activeDistance = scanDistance
  const tracedPath = activeDistance !== null ? pathAlongFiber(fiberRoute, activeDistance) : []
  const marker = activeDistance !== null ? pointAlongFiber(fiberRoute, activeDistance) : (state.marker ?? fiberDock)
  const kmLabel = activeDistance !== null
    ? `${activeDistance.toLocaleString('ru-RU')} м (${(activeDistance / 1000).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} км)`
    : null

  return <svg className="fiber-map" viewBox={`0 0 ${fiberMap.width} ${fiberMap.height}`} aria-label="Карта кабеля"
    onPointerDown={(event) => {
      if (blocked || !event.isPrimary || event.button !== 0) return
      event.preventDefault()
      dragging.current = event.pointerId
      event.currentTarget.setPointerCapture(event.pointerId)
      locateAndScan(event)
    }}
    onDragStart={(event) => event.preventDefault()}
    onPointerMove={(event) => {
      if (blocked || dragging.current !== event.pointerId) return
      locateAndScan(event)
    }}
    onPointerUp={(event) => {
      if (dragging.current !== event.pointerId) return
      dragging.current = null
    }}
    onPointerCancel={(event) => {
      if (dragging.current === event.pointerId) dragging.current = null
    }}>
    <defs>
      <pattern id="fiber-grid" width="100" height="100" patternUnits="userSpaceOnUse">
        <path d="M 100 0 H 0 V 100" fill="none" stroke="#26465e" strokeWidth="4" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="#102b40" />
    <rect width="100%" height="100%" fill="url(#fiber-grid)" />
    <path d="M 0 760 H 1870 M 1870 255 V 1250 M 450 250 V 1250" stroke="#23465c" strokeWidth="75" fill="none" />
    {houses.map(([x, y], index) => <g key={x + ':' + y} transform={`translate(${x} ${y})`}>
      <path d="M 0 0 H 315 V 220 H 0 Z M 155 0 V 220 M 0 0 L 155 110 L 0 220 M 315 0 L 155 110 L 315 220"
        fill="#17384f" stroke={index >= 3 ? '#f5ae7e' : '#79a7bf'} strokeWidth="8" />
    </g>)}
    <text x="1107" y="1220" textAnchor="middle">3 дома без интернета</text>
    <polyline points={visibleCable} fill="none" stroke="#071d2b" strokeWidth="36" strokeLinejoin="round" />
    <polyline points={visibleCable} fill="none" stroke="#67d5f7" strokeWidth="16" strokeLinejoin="round" />
    <rect x="1067" y="147" width="66" height="66" rx="8" fill="#b9efff" />
    <text x="1100" y="105" textAnchor="middle">точка отсчёта (0 км)</text>
    <path d="M 1170 180 H 1280 M 1248 152 L 1280 180 L 1248 208" fill="none"
      stroke="#e1faff" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
    {activeDistance === null && <>
      <circle cx={fiberDock.x} cy={fiberDock.y} r={fiberDock.radius} fill="#17283c" stroke="#e99696" strokeDasharray="18 10" strokeWidth="8" />
      <text x={fiberDock.x} y="344" textAnchor="middle">Кликни по кабелю</text>
    </>}
    {tracedPath.length >= 2 && <>
      <polyline points={coordinates(tracedPath)} fill="none" stroke="#ffd86b" strokeOpacity="0.32" strokeWidth="40" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={coordinates(tracedPath)} fill="none" stroke="#ffdf91" strokeWidth="16" strokeLinejoin="round" strokeLinecap="round" />
    </>}
    {kmLabel && <g transform={`translate(${Math.max(280, Math.min(fiberMap.width - 280, marker.x))} ${Math.max(105, marker.y - 82)})`}>
      <rect x="-255" y="-44" width="510" height="64" rx="14" fill="#0d1e2e" fillOpacity="0.92" stroke="#ffdf91" strokeWidth="5" />
      <text className="fiber-map__length" textAnchor="middle" y="4">{kmLabel}</text>
    </g>}
    <g data-fiber-marker="" className="fiber-map__marker" transform={`translate(${marker.x} ${marker.y})`}>
      <circle r="56" fill="transparent" stroke="transparent" strokeWidth="32" vectorEffect="non-scaling-stroke" />
      <circle r="52" fill="#cf3f51" stroke="#ffe0de" strokeWidth="10" />
      <circle r="15" fill="#ffe0de" />
    </g>
  </svg>
}

type Monitor = 'desk' | 'map' | 'console'

export function FiberOfficeCast() {
  return <>
    <img className="fiber-desk__background" src={office} alt="Андрей за двумя мониторами" draggable={false} />
    <img className="fiber-desk__hero" src={homeHeroSprites.idle.up} alt="Олег" draggable={false} />
  </>
}

export function FiberBreakCase({ paused, onFinish }: { paused: boolean; onFinish: () => void }) {
  const [state, update] = useState(newFiberState)
  const [monitor, setMonitor] = useState<Monitor>('desk')
  const [opening, setOpening] = useState<'office' | 'briefing' | 'darken' | 'reveal' | null>('office')
  const intro = opening === 'office' || opening === 'briefing' || opening === 'darken'
  const [briefingIndex, setBriefingIndex] = useState(0)
  const [helpOpen, setHelpOpen] = useState(false)
  const [fade, setFade] = useState(false)
  const [command, setCommand] = useState<FiberCommand | null>(null)
  const [scanDistance, setScanDistance] = useState<number | null>(null)

  function handleScan(distance: number) {
    const clamped = Math.max(0, Math.min(fiberArchive, Math.round(distance / 50) * 50))
    setScanDistance(clamped)
    const pt = pointAlongFiber(fiberRoute, clamped)
    update((previous) => ({ ...previous, points: pathAlongFiber(fiberRoute, clamped), marker: pt }))
  }
  const clock = useRef<{ phase: string; left: number } | null>(null)
  const log = useRef<HTMLDivElement>(null)
  const blocked = paused || opening !== null || helpOpen || state.result !== null
  const phase = opening ?? (state.result === 'success' ? fade ? 'fade' : 'success' : null)

  useEffect(() => {
    if (!phase || phase === 'briefing') return
    if (clock.current?.phase !== phase) clock.current = { phase, left: phase === 'darken' ? 250 : phase === 'fade' || phase === 'reveal' ? 500 : 1500 }
    if (paused) return
    const current = clock.current
    const start = performance.now()
    const timer = window.setTimeout(() => {
      if (phase === 'office') setOpening('briefing')
      else if (phase === 'darken') setOpening('reveal')
      else if (phase === 'reveal') setOpening(null)
      else if (phase === 'success') setFade(true)
      else onFinish()
    }, current.left)
    return () => {
      window.clearTimeout(timer)
      current.left = Math.max(0, current.left - (performance.now() - start))
    }
  }, [phase, paused, onFinish])

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [state.journal, monitor])

  function open(next: Monitor) {
    if (blocked) return
    setCommand(null)
    setMonitor(next)
  }

  const goal = 'Найди обрыв оптоволокна'
  const overview = opening === null && monitor === 'desk'
  const measured = state.archive && state.diagnosis
  const mapStep = canDispatchFiber(state) ? 'Отметка выбрана — нажми «Вызвать бригаду»'
    : measured ? 'Веди по кабелю (или двигай ползунок снизу) до 2,6 км, чтобы поставить фишку бригады.'
    : 'Сначала получи оба замера в SSH-консоли.'
  const consoleStep = measured ? 'Вернись к карте и отмерь расстояние вдоль кабеля'
    : state.connected ? fiberHint(state) : 'Подключись к измерительному узлу'

  const nextCommand: FiberCommand | null = !state.connected
    ? 'ПОДКЛЮЧИТЬСЯ'
    : !state.archive
      ? 'АРХИВНЫЙ ЗАМЕР'
      : !state.diagnosis
        ? 'ДИАГНОСТИКА'
        : null

  return <main className="fiber-case" data-overview={overview} data-paused={paused} aria-label="Поиск повреждения оптоволокна">
    {opening === 'briefing' && <SceneObjective goal={goal} step="Выслушай Андрея" />}
    {overview && <SceneObjective goal={goal}
      step={measured ? 'Открой карту и найди место обрыва' : 'Открой SSH-консоль, чтобы получить замеры'} />}
    {monitor === 'desk' ? <div className="fiber-desk" data-wide={intro}>
      {intro && <FiberOfficeCast />}
      <img className="fiber-desk__background" src={monitors} alt="" style={{ visibility: intro ? 'hidden' : 'visible' }} />
      {!intro && <div className="fiber-desk__monitors">
        <button disabled={blocked} data-recommended={measured || undefined} onClick={() => open('map')}>
          <svg viewBox="0 0 2500 1580" aria-hidden="true"><polyline points={visibleCable} /></svg>
          Карта
        </button>
        <button disabled={blocked} data-recommended={!measured || undefined} onClick={() => open('console')}>
          <span aria-hidden="true">› _</span>SSH
        </button>
      </div>}
    </div> : <section className="fiber-monitor" data-monitor={monitor} key={monitor} aria-label={monitor === 'map' ? 'Монитор карты' : 'Монитор консоли'}>
      <header>
        {monitor === 'console' && !state.result && <SceneObjective goal={goal} step={consoleStep} />}
        <button disabled={blocked} onClick={() => open('desk')}>Назад</button>
        <h1>{monitor === 'map' ? 'Карта' : 'SSH-консоль'}</h1>
        {monitor === 'map' && <div className="fiber-map__tools">
          {measured && (
            <span className="fiber-map__memo" aria-label="Данные из консоли">
              Линия: {(fiberArchive / 1000).toLocaleString('ru-RU')} км · Обрыв: {(fiberDiagnosis / 1000).toLocaleString('ru-RU')} км
            </span>
          )}
          <span>Попытки: {state.attempts}</span>
          <button type="button" disabled={blocked} aria-haspopup="dialog" onClick={() => setHelpOpen(true)}>Инструкция</button>
        </div>}
      </header>
      {monitor === 'map' ? <>
        <div className="fiber-map__layout">
          {!helpOpen && !state.result && <SceneObjective goal={goal} step={mapStep} />}
          <FiberMap state={state} blocked={blocked} scanDistance={scanDistance} onScan={handleScan} />
        </div>
        <footer className="fiber-map__footer">
          <label className="fiber-map__slider">
            <span>Сканер: <strong>{scanDistance !== null ? `${(scanDistance / 1000).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} км` : '0,0 км'}</strong></span>
            <input type="range" min={0} max={fiberArchive} step={50} value={scanDistance ?? 0} disabled={blocked}
              onChange={(event) => handleScan(event.currentTarget.valueAsNumber)} aria-label="Положение сканера вдоль кабеля" />
          </label>
          <button disabled={blocked || !canDispatchFiber(state)} data-recommended={canDispatchFiber(state) || undefined}
            onClick={() => update(dispatchFiber)}>Вызвать бригаду</button>
        </footer>
      </> : <>
        <div className="fiber-console">
          <div className="fiber-console__log" role="log" aria-label="Журнал измерений" ref={log} tabIndex={0}>
            {!state.journal.length && <p>Команды ещё не выполнялись</p>}
            {state.journal.map((entry, index) => <div key={index}>
              <strong>› {entry.command}</strong>
              <p data-error={entry.response === fiberReplies.offline}>{entry.response}</p>
            </div>)}
          </div>
          <div className="fiber-console__commands">
            {fiberCommands.map((item) => <button key={item} disabled={blocked} draggable={!blocked}
              data-recommended={nextCommand === item || undefined}
              onDragStart={(event) => event.dataTransfer.setData('application/x-fiber-command', item)}
              onClick={() => setCommand(item)}><strong>{item}</strong><span>{fiberCommandDescriptions[item]}</span></button>)}
          </div>
        </div>
        <footer className="fiber-console__entry"
          onDragOver={(event) => {
            if (!blocked && event.dataTransfer.types.includes('application/x-fiber-command')) event.preventDefault()
          }}
          onDrop={(event) => {
            event.preventDefault()
            const item = fiberCommands.find((value) => value === event.dataTransfer.getData('application/x-fiber-command'))
            if (!blocked && item) setCommand(item)
          }}>
          <output aria-label="Выбранная команда">{command ? `› ${command}` : 'Строка команды'}</output>
          <button disabled={blocked || !command} onClick={() => {
            if (!command || blocked) return
            update((previous) => runFiberCommand(previous, command))
            setCommand(null)
          }}>Выполнить</button>
        </footer>
      </>}
    </section>}
    {helpOpen && <div className="fiber-case__shade">
      <section className="fiber-result fiber-map-help" role="dialog" aria-modal="true" aria-labelledby="fiber-map-help">
        <h2 id="fiber-map-help">Как пользоваться картой</h2>
        <dl>{fiberMapHelp.map(({ title, text }) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
        <button type="button" autoFocus disabled={paused} onClick={() => setHelpOpen(false)}>Понятно</button>
      </section>
    </div>}
    {state.result && <div className="fiber-case__shade">
      <section className="fiber-result" role="dialog" aria-modal="true" aria-label="Связь с бригадой">
        <p>{state.result === 'success' ? fiberReplies.success : fiberReplies.miss}</p>
        {state.result === 'miss' && fiberMissHint(state.marker) && <p className="fiber-result__hint">{fiberMissHint(state.marker)}</p>}
        {state.result === 'exhausted' && <strong>{fiberReplies.exhausted}</strong>}
        {state.result === 'miss' && <button disabled={paused}
          onClick={() => update((previous) => ({ ...previous, result: null }))}>Продолжить поиск</button>}
        {state.result === 'exhausted' && <button disabled={paused} onClick={() => { setScanDistance(null); update(retryFiber) }}>Повторить</button>}
      </section>
    </div>}
    {opening === 'briefing' && <VNDialogBox key={briefingIndex} thought={{
      speaker: 'Андрей', text: fiberBriefing[briefingIndex]!, label: 'Объяснение Андрея', blocked: paused,
      onNext: () => {
        if (briefingIndex + 1 === fiberBriefing.length) setOpening('darken')
        else setBriefingIndex(briefingIndex + 1)
      },
    }} />}
    {((opening && opening !== 'briefing') || fade) && <div key={phase} className="fiber-case__fade" data-phase={phase} aria-hidden="true" />}
  </main>
}
