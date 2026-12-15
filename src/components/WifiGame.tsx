import { useEffect, useRef, useState } from 'react'
import { apartment, network, type Point } from '../engine/homeWifi'
import { feedback, guide } from '../data/wifiStory'
import WifiPlan, { type Reading } from './WifiPlan'

const speed = (n: number) => n + ' Мбит/с'
const cap = (n: number | null | undefined) => (n ? speed(n) : 'Без лимита')
const center = (i: number): Point => {
  const [x, y, r, b] = apartment.rooms[i]!.box
  return [(x + r) / 2, (y + b) / 2]
}
const locationOf = ([x, y]: Point) =>
  apartment.rooms.findIndex((r) =>
    [r.box, r.extension].some((b) => b && x >= b[0]! && x <= b[2]! && y >= b[1]! && y <= b[3]!),
  )
type Panel = 'plan' | 'router' | 'room' | 'device' | 'choose' | 'move' | 'admin' | 'journal' | 'success'
export default function WifiGame({
  paused,
  ready,
  finish,
}: {
  paused: boolean
  ready: boolean
  finish: () => void
}) {
  const [router, place] = useState(apartment.router),
    [limits, save] = useState<(number | null)[]>(apartment.devices.map(() => null))
  const [panel, show] = useState<Panel>('plan'),
    [index, select] = useState(0),
    [edit, setEdit] = useState(-1),
    [draft, setDraft] = useState(100)
  const [step, teach] = useState(0),
    [log, write] = useState<string[]>([]),
    [complaints, report] = useState<number[]>([])
  const [reading, display] = useState<Reading | null>(null),
    [job, start] = useState<'check' | 'wifi' | 'cable' | null>(null)
  const elapsed = useRef(0),
    remaining = useRef(0)
  const net = network(router, limits)
  const tutorial = ready && step >= 0
  const view = tutorial
    ? step === 2
      ? 'device'
      : step === 3
        ? 'router'
        : step === 4
          ? 'admin'
          : 'plan'
    : panel
  const i = tutorial ? 2 : index,
    d = apartment.devices[i]!,
    row = tutorial ? 0 : edit
  const blocked = paused || tutorial || !!job
  function record(text: string) {
    const sec = Math.floor(elapsed.current / 1000)
    const time = [Math.floor(sec / 60), sec % 60].map((n) => String(n).padStart(2, '0')).join(':')
    write((old) => [time + ' · ' + text, ...old])
  }
  function change(text: string) {
    record(text)
    report([])
  }
  function open(p: Panel, n = 0) {
    display(null)
    select(n)
    show(p)
  }
  function choose(n: number) {
    if (panel === 'move' || blocked) return
    const overlap = apartment.devices.findIndex(
      ({ at: [x, y] }) => Math.hypot(router[0] - x, router[1] - y) < 82,
    )
    if (overlap >= 0 && (n === 5 || n === overlap)) open('choose', overlap)
    else if (n === 5) open('router')
    else open('device', n)
  }
  function commit(value: number | null) {
    if (limits[edit] !== value) {
      save(limits.map((l, j) => (j === edit ? value : l)))
      change(apartment.devices[edit]!.name + ' · ' + (value ? 'Лимит ' + speed(value) : 'Ограничение снято'))
    }
    setEdit(-1)
  }
  function run(kind: NonNullable<typeof job>) {
    if (blocked) return
    remaining.current = 3000
    show('plan')
    start(kind)
    display(kind === 'check' ? null : { at: kind === 'wifi' ? center(index) : router, text: '' })
  }
  useEffect(() => {
    if (paused) return
    let last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now(),
        delta = now - last
      last = now
      elapsed.current += delta
      if (!job || remaining.current <= 0) return
      remaining.current -= delta
      if (remaining.current > 0) return
      start(null)
      if (job === 'check') {
        report(net.complaints)
        if (!net.complaints.length) show('success')
      } else {
        const wireless = job === 'wifi',
          at = wireless ? center(index) : router
        const { speed: rate, quality } = net.probe(wireless ? at : undefined)
        const text = (quality === null ? '' : quality + '% · ') + speed(rate)
        display({ at, text })
        record(
          apartment.rooms[wireless ? index : locationOf(router)]!.name +
            ' · ' +
            (wireless ? 'Wi-Fi' : 'Кабель') +
            ' · ' +
            text,
        )
      }
    }, 40)
    return () => clearInterval(timer)
  }, [paused, job, router, limits, index])
  const modal = !['room', 'plan', 'move', 'router'].includes(view)
  const close = () => open('plan')
  const dismiss = <button onClick={close}>Закрыть</button>
  return (
    <>
      <div
        className="wf"
        data-guide={tutorial ? step : -1}
        ref={(el) => {
          if (el) el.inert = blocked
        }}
      >
        <WifiPlan
          router={router}
          moving={panel === 'move' && !blocked}
          move={(p) => {
            if (p && (p[0] !== router[0] || p[1] !== router[1])) {
              place(p)
              change('Перенос роутера · ' + apartment.rooms[locationOf(p)]!.name)
            }
            close()
          }}
          select={choose}
          selected={view === 'room' ? index : tutorial && step === 1 ? 2 : -1}
          room={(n) => {
            if (panel !== 'move' && !blocked) open('room', n)
          }}
          highlight={tutorial && step === 2 ? 2 : tutorial && (step === 1 || step === 3) ? 5 : -1}
          complaints={view === 'plan' && !tutorial && !job && !reading ? complaints : []}
          reading={tutorial ? null : reading}
        />
        <aside
          ref={(el) => {
            if (el) el.inert = modal
          }}
        >
          <strong>
            Домашний
            <br />
            Wi-Fi
          </strong>
          {view === 'room' ? (
            <>
              <b>{apartment.rooms[index]!.name}</b>
              <button className="primary" onClick={() => run('wifi')}>
                Измерить здесь
              </button>
              {dismiss}
            </>
          ) : view === 'move' ? (
            <>
              <b>Перетащи роутер</b>
              <button onClick={close}>Отмена</button>
            </>
          ) : view === 'router' ? (
            <>
              <b>Роутер</b>
              <button onClick={() => run('cable')}>Измерить по кабелю</button>
              <button className="primary" onClick={() => open('move')}>
                Переместить
              </button>
              <button onClick={() => open('admin')}>Настройки</button>
              {dismiss}
            </>
          ) : (
            <>
              <button onClick={() => open('journal')}>Журнал</button>
              <button onClick={() => teach(0)}>Инструкция</button>
              <button className="primary" onClick={() => run('check')}>
                Проверить
              </button>
            </>
          )}
        </aside>
        {modal && (
          <div className="wf-shade">
            <article className={'wf-' + view}>
              {view === 'choose' && (
                <>
                  <button onClick={() => open('router')}>Роутер</button>
                  <button onClick={() => open('device', index)}>{d.name}</button>
                  {dismiss}
                </>
              )}
              {view === 'device' && (
                <>
                  <strong>
                    {d.name} · {apartment.rooms[d.room]!.name}
                  </strong>
                  {['Задача', 'Требуется', 'Получает', 'Сигнал', 'Ограничение'].map((label, j) => (
                    <div className="wf-field" key={label}>
                      {label}
                      <b>
                        {
                          [d.task, speed(d.need), speed(net.rates[i]!), net.signals[i] + '%', cap(limits[i])][
                            j
                          ]
                        }
                      </b>
                    </div>
                  ))}
                  <b className={net.complaints.includes(i) ? 'bad' : 'good'}>
                    {feedback[i]![net.complaints.includes(i) ? 1 : 2]}
                  </b>
                  {dismiss}
                </>
              )}
              {view === 'journal' && (
                <>
                  <strong>Журнал</strong>
                  {dismiss}
                  {log.length
                    ? log.map((l, j) => (
                        <div key={j} className="wf-field">
                          {l}
                        </div>
                      ))
                    : 'Здесь появятся результаты замеров и изменения сети'}
                </>
              )}
              {view === 'admin' && (
                <>
                  <div className="wf-field">
                    <strong>Настройки роутера</strong>
                    {dismiss}
                  </div>
                  <b>
                    Тариф {speed(apartment.tariff)} · Нагрузка {speed(net.load)}
                  </b>
                  <progress max={apartment.tariff} value={net.load} />
                  <div className="wf-row">
                    <b>Устройство</b>
                    <b>Задача</b>
                    <b>Получает</b>
                    <b>Лимит</b>
                  </div>
                  {apartment.devices.map((item, j) => (
                    <button
                      key={j}
                      className="wf-row"
                      aria-pressed={row === j}
                      onClick={() => {
                        setEdit(j)
                        setDraft(limits[j] ?? 100)
                      }}
                    >
                      <b>{item.name}</b>
                      <span>{item.task}</span>
                      <span>{speed(net.rates[j]!)}</span>
                      <span>{cap(limits[j])}</span>
                    </button>
                  ))}
                  {row >= 0 && (
                    <div className="wf-editor">
                      <label>
                        {apartment.devices[row]!.name} · {speed(tutorial ? (limits[0] ?? 100) : draft)}
                        <input
                          aria-label="Лимит"
                          type="range"
                          min="1"
                          max="100"
                          step="1"
                          value={tutorial ? (limits[0] ?? 100) : draft}
                          onChange={(e) => setDraft(+e.target.value)}
                        />
                      </label>
                      <button className="primary" onClick={() => commit(draft)}>
                        Применить
                      </button>
                      <button onClick={() => commit(null)}>Снять ограничение</button>
                      <button onClick={() => setEdit(-1)}>Отмена</button>
                    </div>
                  )}
                </>
              )}
              {view === 'success' && (
                <>
                  <strong className="good">✓</strong>
                  <strong>Всех всё устраивает</strong>
                  <button className="primary" onClick={finish}>
                    Продолжить
                  </button>
                </>
              )}
            </article>
          </div>
        )}
        {job === 'check' && (
          <div className="wf-shade">
            <article>
              Ожидаем обратную связь от семьи<span className="wf-dots">…</span>
            </article>
          </div>
        )}
      </div>
      {tutorial && (
        <div className="wf-guide" data-step={step}>
          <b>Андрей · {step + 1} из 6</b>
          <div>{guide[step]}</div>
          <footer>
            {step > 0 && <button onClick={() => teach(step - 1)}>Назад</button>}
            {step < 5 && <button onClick={() => teach(-1)}>Пропустить</button>}
            <button className="primary" onClick={() => teach(step === 5 ? -1 : step + 1)}>
              {step === 5 ? 'Понятно' : 'Дальше'}
            </button>
          </footer>
        </div>
      )}
    </>
  )
}
