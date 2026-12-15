import { useEffect, useRef, useState } from 'react'
import andreySide from '../assets/case-02/andrey.png'
import andreyBack from '../assets/case-07/andrey-back.png'
import workplace from '../assets/case-07/laptop.webp'
import { homeHeroSprites } from '../data/heroSprites'
import {
  overloadBriefing, overloadCapacity, overloadChannels, overloadCritical, overloadDebrief, overloadEvents,
  overloadInitial, overloadIntro, overloadNames, overloadReview, overloadReserves, overloadSpike, overloadThreshold,
} from '../data/overloadCase'
import { isOverloaded, transferableLoad, transferOverload } from '../engine/overloadCase'
import type { OverloadChannel, OverloadLoads, OverloadPhase, OverloadReserve } from '../types/engine'
import { VNDialogBox } from './VNDialogBox'
import { SceneObjective } from './SceneObjective'
import './ChannelOverloadCase.css'

type Tab = 'monitor' | 'manage'
const historyLimit = 18
const historyInterval = 3000
const initialRiseStep = overloadCapacity.main * .05
const secondWatchDuration = 15000
const secondReserveTarget = overloadCapacity.b / 2
const officeTransitions = {
  'office-reveal': { duration: 550, next: 'office' },
  'mentor-fade': { duration: 350, next: 'solo' },
  solo: { duration: 1500, next: 'monitor-fade' },
  'monitor-fade': { duration: 350, next: 'watch' },
  'call-fade': { duration: 350, next: 'call-solo' },
  'call-solo': { duration: 1350, next: 'arrival-fade' },
  'arrival-fade': { duration: 350, next: 'briefing' },
} as const

function ChannelGraph({ channel, loads, history, large = false }: {
  channel: OverloadChannel; loads: OverloadLoads; history: readonly OverloadLoads[]; large?: boolean
}) {
  const capacity = overloadCapacity[channel]
  const overloaded = isOverloaded(channel, loads[channel])
  return <>
    <span className="overload-graph__title">
      {overloadNames[channel]}
      <strong data-alarm={overloaded}>{100 * loads[channel] / capacity}%</strong>
    </span>
    <span className="overload-graph__chart" aria-hidden="true">
      {large && <span className="overload-graph__axis-label">Нагрузка</span>}
      <span className="overload-graph__axis">
        {(large ? [0, 25, 50, 75, 100] : [0, 100]).map((tick) =>
          <span key={tick} className="overload-graph__tick" style={{ bottom: `${tick}%` }}>{tick}%</span>
        )}
      </span>
      <span className="overload-graph__plot">
        {history.map((sample, index) => <span key={index} className="overload-graph__bar"
          data-alarm={isOverloaded(channel, sample[channel])}
          style={{ height: `${100 * sample[channel] / capacity}%`, gridColumn: historyLimit - history.length + index + 1 }}
        />)}
        <span className="overload-graph__threshold" style={{ bottom: `${overloadThreshold}%` }} />
      </span>
    </span>
    <span className="overload-graph__status">{overloaded ? 'Перегрузка' : 'В норме'}</span>
  </>
}

export function ChannelOverloadCase({ paused, onFinish, revealOffice = false }: {
  paused: boolean
  onFinish: () => void
  revealOffice?: boolean
}) {
  const [phase, setPhase] = useState<OverloadPhase>(revealOffice ? 'office-reveal' : 'office')
  const [loads, setLoads] = useState<OverloadLoads>(overloadInitial)
  const [history, setHistory] = useState({ version: 0, samples: Array.from({ length: historyLimit }, () => overloadInitial) })
  const [watchElapsed, setWatchElapsed] = useState(0)
  const [secondWave, setSecondWave] = useState(false)
  const [order, setOrder] = useState(overloadChannels)
  const [tab, setTab] = useState<Tab>('monitor')
  const consoleDialog = useRef<HTMLDialogElement>(null)
  const [dialogContent, setDialogContent] = useState<'help' | 'events'>('help')
  const [line, setLine] = useState(0)
  const [reserve, setReserve] = useState<OverloadReserve | ''>('')
  const [amount, setAmount] = useState('')
  const [keypadOpen, setKeypadOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const clock = useRef({ key: '', left: 0 })
  const sampleClock = useRef({ version: -1, left: historyInterval })
  const loadsRef = useRef(loads)
  const opening = phase === 'office-reveal' || phase === 'mentor-fade' || phase === 'solo' || phase === 'monitor-fade'
  const calling = phase === 'call-fade' || phase === 'call-solo' || phase === 'arrival-fade'
  const transition = opening || calling ? officeTransitions[phase] : undefined
  const consoleBlocked = paused || phase === 'call-fade'
  const sideView = phase === 'office-reveal' || phase === 'office' || phase === 'mentor-fade'
  const withAndrey = sideView || phase === 'briefing' || phase === 'review' || phase === 'debrief' || phase === 'exit'
  const office = opening || withAndrey || phase === 'call-solo' || phase === 'arrival-fade'
  const editable = phase === 'manage' && !paused
  const canCallAndrey = (phase === 'watch' || phase === 'alarm') && isOverloaded('main', loads.main)
  const working = phase === 'manage' || phase === 'success'
  const sampling = phase !== 'office' && !opening && phase !== 'exit'
  const firstRise = phase === 'watch' || calling || phase === 'briefing' || phase === 'settling'
  const overloadedChannels = overloadChannels.filter((channel) => isOverloaded(channel, loads[channel]))
  const maxTransfer = transferableLoad(loads)
  const parsedAmount = /^\d+$/.test(amount) ? Number(amount) : 0
  const sliderValue = Math.min(parsedAmount, maxTransfer)
  const previewAmount = reserve && parsedAmount > 0 ? parsedAmount : 0
  const previewMain = Math.max(0, loads.main - previewAmount)
  const previewReserve = reserve ? loads[reserve] + previewAmount : 0
  const previewMainPct = Math.round((100 * previewMain) / overloadCapacity.main)
  const previewReservePct = reserve ? Math.round((100 * previewReserve) / overloadCapacity[reserve]) : 0
  const goal = 'Устрани перегрузку канала'
  const dialogueStep = phase === 'office' || phase === 'briefing' ? 'Выслушай Андрея'
    : phase === 'review' ? 'Выслушай замечания Андрея'
    : phase === 'debrief' ? 'Выслушай итог Андрея' : undefined
  const objectiveStep = canCallAndrey ? 'Позови Андрея'
    : phase === 'settling' ? 'Дождись пика нагрузки'
    : phase === 'manage' ? (tab === 'manage' ? 'Перенеси часть нагрузки на резерв' : 'Открой вкладку «Управление»')
    : 'Следи за графиками. Если что-то непонятно, открой инструкцию.'

  useEffect(() => {
    if (!transition && phase !== 'exit') return
    if (clock.current.key !== phase) {
      clock.current = { key: phase, left: transition?.duration ?? 500 }
    }
    if (paused) return
    const current = clock.current
    const start = performance.now()
    const timer = window.setTimeout(() => {
      if (transition) setPhase(transition.next)
      else onFinish()
    }, current.left)
    return () => {
      window.clearTimeout(timer)
      current.left = Math.max(0, current.left - (performance.now() - start))
    }
  }, [phase, transition, paused, onFinish])

  useEffect(() => {
    if (!sampling || paused) return
    if (sampleClock.current.version !== history.version) {
      sampleClock.current = { version: history.version, left: historyInterval }
    }
    const current = sampleClock.current
    const start = performance.now()
    const timer = window.setTimeout(() => {
      let sample = loadsRef.current
      if (firstRise && sample.main < overloadSpike.main) {
        sample = { ...sample, main: Math.min(overloadSpike.main, sample.main + initialRiseStep) }
        if (sample.main === overloadSpike.main) {
          if (phase === 'watch') setPhase('alarm')
          if (phase === 'settling') {
            setTab('manage')
            setPhase('manage')
          }
        }
      }
      if (phase === 'watch-again') {
        const elapsed = watchElapsed + historyInterval
        const stepsLeft = (secondWatchDuration - watchElapsed) / historyInterval
        const decrease = Math.ceil((sample.b - secondReserveTarget) / stepsLeft)
        sample = { ...sample, b: sample.b - decrease }
        setWatchElapsed(elapsed)
        if (elapsed === secondWatchDuration) {
          sample = { ...sample, main: overloadSpike.main }
          setSecondWave(true)
          setPhase('manage')
        }
      }
      loadsRef.current = sample
      setLoads(sample)
      setHistory((previous) => ({
        version: previous.version + 1,
        samples: [...previous.samples.slice(1 - historyLimit), sample],
      }))
    }, current.left)
    return () => {
      window.clearTimeout(timer)
      current.left = Math.max(0, current.left - (performance.now() - start))
    }
  }, [sampling, firstRise, phase, paused, history.version, watchElapsed])

  function changeAmount(value: string) {
    if (!editable || !/^\d*$/.test(value)) return
    setAmount(value)
    setError(null)
  }

  function stepAmount(delta: number) {
    if (!editable || !reserve) return
    setKeypadOpen(false)
    const next = Math.max(0, Math.min(maxTransfer, parsedAmount + delta))
    changeAmount(next === 0 ? '' : String(next))
  }

  function submit() {
    if (!editable) return
    setKeypadOpen(false)
    const result = transferOverload(phase, loads, reserve, amount)
    setError(result.error)
    if (result.error) return
    loadsRef.current = result.loads
    setLoads(result.loads)
    setAmount('')
    if (result.complete) setPhase('success')
  }

  function openConsoleDialog(button: HTMLButtonElement, content: 'help' | 'events') {
    setDialogContent(content)
    button.focus()
    consoleDialog.current?.showModal()
  }

  return <main className="overload-case" data-phase={phase} data-paused={paused} aria-label="Устранение перегрузки канала">
    {office ? <div className="restoration-office__frame overload-case__office">
      <img className="restoration-office__background" src={workplace} alt="Офис со столом и открытым ноутбуком" />
      <img className="restoration-office__hero" src={homeHeroSprites.seatedBack} alt="Стажёр за ноутбуком" />
      <img className="restoration-office__background restoration-office__chair" src={workplace} alt="" />
      {withAndrey && <img className={sideView ? 'restoration-office__andrey' : 'restoration-office__andrey overload-case__andrey'}
        src={sideView ? andreySide : andreyBack} alt="Андрей" />}
    </div> : <section className="overload-console" aria-label="Мониторинг каналов связи">
      <header className="overload-console__header">
        {phase !== 'success' && <SceneObjective goal={goal} step={objectiveStep} />}
        <nav aria-label="Вкладки программы">
          <button type="button" aria-pressed={tab === 'monitor'} disabled={consoleBlocked} onClick={() => { setTab('monitor'); setKeypadOpen(false) }}>Мониторинг</button>
          <button type="button" aria-pressed={tab === 'manage'} data-recommended={(phase === 'manage' && tab === 'monitor') || undefined} disabled={paused || !working} onClick={() => setTab('manage')}>Управление</button>
        </nav>
        <button type="button" aria-haspopup="dialog" disabled={consoleBlocked}
          onClick={(event) => openConsoleDialog(event.currentTarget, 'help')}>Инструкция</button>
        {tab === 'monitor' && <button type="button" aria-haspopup="dialog" disabled={consoleBlocked}
          onClick={(event) => openConsoleDialog(event.currentTarget, 'events')}>Таблица событий</button>}
      </header>
      <div className="overload-console__content">
        {tab === 'monitor' ? <>
          <div className="overload-graphs" aria-label="Графики нагрузки">
            <div className="overload-graph overload-graph--large">
              <ChannelGraph channel={order[0]!} loads={loads} history={history.samples} large />
            </div>
            {order.slice(1).map((channel, index) => <button type="button" className="overload-graph" key={channel}
              aria-label={`Увеличить график «${overloadNames[channel]}»`} disabled={consoleBlocked}
              onClick={() => setOrder((previous) => previous.map((id, slot) => slot === 0 ? channel : slot === index + 1 ? previous[0]! : id))}>
              <ChannelGraph channel={channel} loads={loads} history={history.samples} />
            </button>)}
          </div>
          <p className="overload-console__legend">Графики показывают, какая доля ёмкости каждого канала занята. Пунктир отмечает порог перегрузки {overloadThreshold}%.</p>
        </> : <>
          <p className="overload-console__legend">Выбери резерв и укажи, сколько единиц перенести с основного канала. После переноса нагрузка резерва должна остаться ниже {overloadThreshold}%.</p>
          <p className="overload-console__memo">Банки и 112 ({overloadCritical} ед.) остаются на основном канале — переносим только остальной трафик (доступно {maxTransfer} ед.).</p>
          <table className="overload-table">
            <thead><tr><th>Канал</th><th>Нагрузка, ед.</th><th>Ёмкость, ед.</th></tr></thead>
            <tbody>{overloadChannels.map((channel) => <tr key={channel}>
              <th scope="row">{overloadNames[channel]}</th>
              <td data-alarm={isOverloaded(channel, loads[channel])}>{loads[channel]}</td><td>{overloadCapacity[channel]}</td>
            </tr>)}</tbody>
          </table>
          <div className="overload-preview" aria-live="polite">
            <div className="overload-preview__item">
              <div className="overload-preview__head">
                <span>Основной {previewAmount > 0 ? '→ прогноз' : ''}</span>
                <strong data-alarm={isOverloaded('main', previewMain)}>{previewMain}/{overloadCapacity.main} ед. ({previewMainPct}%)</strong>
              </div>
              <div className="overload-preview__track" aria-hidden="true">
                <span className="overload-preview__fill" data-alarm={isOverloaded('main', previewMain)}
                  style={{ width: `${Math.min(100, previewMainPct)}%` }} />
                <span className="overload-preview__threshold" style={{ left: `${overloadThreshold}%` }} />
              </div>
            </div>
            <div className="overload-preview__item">
              {reserve ? <>
                <div className="overload-preview__head">
                  <span>{overloadNames[reserve]} {previewAmount > 0 ? '→ прогноз' : ''}</span>
                  <strong data-alarm={isOverloaded(reserve, previewReserve)}>{previewReserve}/{overloadCapacity[reserve]} ед. ({previewReservePct}%)</strong>
                </div>
                <div className="overload-preview__track" aria-hidden="true">
                  <span className="overload-preview__fill" data-alarm={isOverloaded(reserve, previewReserve)}
                    style={{ width: `${Math.min(100, previewReservePct)}%` }} />
                  <span className="overload-preview__threshold" style={{ left: `${overloadThreshold}%` }} />
                </div>
              </> : <p className="overload-preview__placeholder">Выбери резервный канал, чтобы увидеть прогноз его нагрузки до {overloadThreshold}%.</p>}
            </div>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); submit() }}>
            <fieldset disabled={!editable}>
              <div className="overload-console__field">
                <span>Резерв</span>
                <div role="group" aria-label="Резерв" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {overloadReserves.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={reserve === id}
                      onClick={() => { setReserve(id); setError(null) }}
                    >
                      {overloadNames[id]}
                    </button>
                  ))}
                </div>
              </div>
              <label>Количество, ед.<input inputMode="none" value={amount}
                onFocus={() => setKeypadOpen(true)} onClick={() => setKeypadOpen(true)}
                onChange={(event) => changeAmount(event.target.value)} /></label>
              <button type="button" aria-label="Открыть цифровую клавиатуру" aria-expanded={keypadOpen}
                onClick={() => setKeypadOpen(!keypadOpen)}>⌨</button>
              <button type="submit">Применить распределение</button>
              <div className="overload-slider">
                <button type="button" disabled={!editable || !reserve || parsedAmount <= 0}
                  onClick={() => stepAmount(-5)}>−5</button>
                <input type="range" className="overload-slider__range" min={0} max={maxTransfer} step={1}
                  value={sliderValue} disabled={!editable || !reserve || maxTransfer === 0}
                  aria-label="Ползунок объёма переноса"
                  onChange={(event) => {
                    setKeypadOpen(false)
                    const value = Number(event.target.value)
                    changeAmount(value === 0 ? '' : String(value))
                  }} />
                <button type="button" disabled={!editable || !reserve || parsedAmount >= maxTransfer}
                  onClick={() => stepAmount(5)}>+5</button>
                <span className="overload-slider__value">{sliderValue} / {maxTransfer} ед.</span>
              </div>
            </fieldset>
          </form>
        </>}
        {phase === 'settling' && <p className="overload-console__legend" role="status">Нагрузка ещё растёт. Управление откроется после пика.</p>}
        {phase === 'manage' && secondWave && <p className="overload-console__legend" role="status">Резерв Б разгрузился до 50%. Его снова можно использовать для переноса нагрузки.</p>}
        {phase === 'success' && <div className="overload-console__notice">
          <span role="status">Перегрузка устранена. Каналы работают ниже 90%. Приоритетные сервисы стабильны.</span>
          <button type="button" disabled={paused} onClick={() => setPhase(secondWave ? 'debrief' : 'review')}>{secondWave ? 'Завершить кейс' : 'Показать Андрею'}</button>
        </div>}
      </div>
      <dialog ref={consoleDialog} className="overload-console__dialog" aria-labelledby="overload-dialog-title"
        onKeyDown={(event) => { if (event.key === 'Escape') event.stopPropagation() }}>
        <header>
          <h2 id="overload-dialog-title">{dialogContent === 'help' ? 'Инструкция' : 'Таблица событий'}</h2>
          <button type="button" autoFocus onClick={() => consoleDialog.current?.close()}>Закрыть</button>
        </header>
        {dialogContent === 'help' ? <ol>
          <li>Следи за основным каналом. При первой перегрузке позови Андрея.</li>
          <li>В «Управлении» сравни нагрузку и ёмкость резервов. Выбери исправный резерв со свободным местом.</li>
          <li>Введи количество и примени перенос. Держи нагрузку каждого канала ниже {overloadThreshold}%.</li>
        </ol> : <table className="overload-table">
          <thead><tr><th>Время</th><th>Событие</th><th>Характер проблемы</th></tr></thead>
          <tbody>{overloadEvents.map(([time, event, kind]) => <tr key={time}><td>{time}</td><td>{event}</td><td>{kind}</td></tr>)}</tbody>
        </table>}
      </dialog>
      <footer className="overload-console__alerts" aria-label="Экстренно">
        <h2>Экстренно</h2>
        <div className="overload-console__notice">
          <div className="overload-console__messages" role="status">
            {overloadedChannels.map((channel) => <p key={channel} data-alarm="true">
              {overloadNames[channel]} · перегрузка {100 * loads[channel] / overloadCapacity[channel]}%.
            </p>)}
            {!overloadedChannels.length && !error && <p>Нет активных предупреждений.</p>}
          </div>
          {(canCallAndrey || phase === 'call-fade') && <button type="button" disabled={consoleBlocked}
            onClick={() => setPhase('call-fade')}>Позвать Андрея</button>}
        </div>
        {error && <p className="overload-console__error" role="alert">{error}</p>}
      </footer>
      {keypadOpen && tab === 'manage' && phase === 'manage' && <div
        className="restoration-keypad overload-console__keypad" role="group" aria-label="Цифровая клавиатура">
        <output aria-label="Введённое количество">{amount || '0'}</output>
        {'1234567890'.split('').map((digit) => <button key={digit} type="button" disabled={!editable}
          onClick={() => changeAmount(amount + digit)}>{digit}</button>)}
        <button type="button" disabled={!editable} onClick={() => changeAmount(amount.slice(0, -1))} aria-label="Удалить цифру">⌫</button>
        <button type="button" disabled={!editable} onClick={() => changeAmount('')}>Очистить</button>
        <button type="button" disabled={!editable} onClick={() => setKeypadOpen(false)}>Готово</button>
      </div>}
    </section>}
    {dialogueStep && <SceneObjective goal={goal} step={dialogueStep} />}
    {phase === 'office' && <VNDialogBox thought={{
      speaker: 'Андрей',
      label: 'Задание от Андрея',
      text: overloadIntro,
      blocked: paused,
      onNext: () => { if (!paused) setPhase('mentor-fade') },
    }} />}
    {(phase === 'briefing' || phase === 'review' || phase === 'debrief') && <VNDialogBox key={phase === 'briefing' ? line : phase} thought={{
      speaker: 'Андрей',
      label: phase === 'briefing' ? 'Объяснение Андрея' : phase === 'review' ? 'Проверка Андрея' : 'Итог Андрея',
      text: phase === 'briefing' ? overloadBriefing[line]! : phase === 'review' ? overloadReview : overloadDebrief,
      blocked: paused,
      onNext: () => {
        if (paused) return
        if (phase === 'review') {
          setTab('monitor')
          setOrder(overloadChannels)
          setReserve('')
          setWatchElapsed(0)
          setPhase('watch-again')
        } else if (phase === 'debrief') setPhase('exit')
        else if (line + 1 < overloadBriefing.length) setLine(line + 1)
        else if (loadsRef.current.main < overloadSpike.main) {
          setTab('monitor')
          setPhase('settling')
        } else { setTab('manage'); setPhase('manage') }
      },
    }} />}
    {(transition || phase === 'briefing' || phase === 'exit') && <div key={phase} className="overload-case__fade" aria-hidden="true" />}
  </main>
}
