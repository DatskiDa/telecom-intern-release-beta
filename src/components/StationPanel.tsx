import { useEffect, useReducer, useState, useRef } from 'react'
import { guide, story } from '../data/stationStory'
import {
  initial,
  update,
  p,
  nodes,
  names,
  ready,
  transfer,
  clock,
  missing,
  stability,
  type Node,
} from '../engine/station'
import { StationMap } from './StationMap'
import { VNDialogBox } from './VNDialogBox'
const tabs = ['Карта', 'Схема станции', 'Конфигурация', 'Журнал']
const request =
  'Запусти станцию в новом районе. Проверь связь на Центральной, Молодёжной и Парковой. Жителей можно подключить только после успешного теста.'
function Status({ value }: { value: number }) {
  return (
    <span data-state={value}>{value === 1 ? '✓ Проверено' : value ? '! Ошибка' : '? Нужна проверка'}</span>
  )
}
export default function StationPanel({ paused, finish }: { paused: boolean; finish: (ok: boolean) => void }) {
  const [s, send] = useReducer(update, initial)
  const [tab, open] = useState(1),
    [node, select] = useState<Node | null>(null),
    [page, help] = useState(0),
    [modal, show] = useState('')
  const [angle, aim] = useState(s.angle),
    [channel, tune] = useState(s.channel)
  const frozen = paused || page >= 0 || !!s.line || !!s.result || modal.startsWith('Андрей')
  useEffect(() => {
    if (frozen) return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      if (!document.hidden) send({ tick: (now - last) / 1000 })
      last = now
    }, 100)
    return () => clearInterval(id)
  }, [frozen])
  useEffect(() => {
    if (s.passed || s.line === 8) show('')
  }, [s.passed, s.line])
  const journal = useRef<HTMLDivElement>(null),
    follow = useRef(true)
  useEffect(() => {
    const el = journal.current
    if (el && follow.current) el.scrollTop = el.scrollHeight
  }, [s.log, tab])
  const lock = s.running || !!s.pending,
    ok = s.result === 'success',
    over = s.time > p.timeTargetSeconds
  const timer = clock(s.time) + ' / ' + clock(p.timeTargetSeconds)
  const stats = (
    <>
      <p>
        Качество связи ·{' '}
        {s.passed ? '3 из 3 улиц · ' + stability(s) + '% · ' + s.users + ' пользователей' : 'Не подтверждено'}
      </p>
      <p>
        Время · {timer} · {over ? 'Норматив превышен' : 'В пределах норматива'}
      </p>
      <p>Безопасность · {s.passed ? 'Все проверки пройдены' : 'Запуск остановлен'}</p>
    </>
  )
  const go = (i: number) => {
    open(i)
    select(null)
    show('')
    aim(s.angle)
    tune(s.channel)
  }
  const adjust = node === 'coverage' && s.seen && !s.running
  const check = node && (
    <button
      className="primary"
      disabled={lock || (adjust && angle !== s.angle)}
      onClick={() => send({ check: node })}
    >
      Проверить · {p.diagnosticSeconds[node]} с
    </button>
  )
  function nodeStatus(key: Node) {
    if (s.pending === key) return <span data-state="pending">Идёт проверка…</span>
    if (key === 'coverage' && s.coveragePreview) {
      return <span data-state="preview">Прогноз готов<br />Нужно соединение</span>
    }
    return <Status value={s.status[key]} />
  }
  const list = (
    <>
      <b>Заявка · {nodes.filter((k) => s.status[k] === 1).length}/5</b>
      {nodes.map((k) => (
        <div key={k}>
          {k === 'coverage' ? 'Покрытие' : names[k]}
          <br />
          {nodeStatus(k)}
        </div>
      ))}
      <div>
        Нагрузка
        <br />
        <Status value={s.incident ? -1 : 0} />
      </div>
      {transfer(s) && <button onClick={() => show('Передать')}>Передать инженеру</button>}
    </>
  )
  const lost = missing(adjust ? angle : s.angle, adjust || s.users >= p.load.incident)
  const map = (
    <div className="bs-map">
      <StationMap
        angle={adjust ? angle : s.angle}
        busy={adjust || s.users >= p.load.incident}
        users={adjust ? p.load.incident : s.users}
      />
      <section>
        {adjust ? (
          <>
            <b>
              Прогноз при {p.load.incident} · {angle}°
            </b>
            <input
              aria-label="Направление антенны"
              type="range"
              min={p.map.headingRange[0]}
              max={p.map.headingRange[1]}
              step={p.map.headingStep}
              value={angle}
              disabled={lock}
              onChange={(e) => aim(+e.target.value)}
            />
            {lost.length ? '! ' + lost.join(', ') : '✓ Все улицы'}
            <button disabled={lock || angle === s.angle} onClick={() => send({ angle })}>
              Применить
            </button>
            <button onClick={() => go(1)}>Отмена</button>
            {check}
          </>
        ) : (
          <>
            <b>{s.users} пользователей</b>
            <progress value={s.users} max={p.load.target} />
            Нагрузка {Math.round((s.users / p.load.target) * 100)}%<br />
            Стабильность {s.users ? stability(s) + '%' : 'нет данных'}
            <br />
            Прогон {clock(s.run)}
            {lost.length > 0 && <strong>! {lost.join(', ')}</strong>}
            {!ready(s) && (
              <small>
                Проверь узлы ·{' '}
                {nodes
                  .filter((k) => s.status[k] !== 1 && !(k === 'coverage' && s.coveragePreview))
                  .map((k) => names[k])
                  .join(', ')}
              </small>
            )}
            <button
              className="primary"
              disabled={!ready(s) || !!s.pending}
              onClick={(e) => {
                if (e.detail <= 1) send(s.running ? 'stop' : 'start')
              }}
            >
              {s.running ? 'Остановить тест' : 'Запустить тест'}
            </button>
            {s.seen && !s.running && (
              <button
                onClick={() => {
                  go(1)
                  select('coverage')
                }}
              >
                Направление антенны
              </button>
            )}
          </>
        )}
      </section>
    </div>
  )
  const dialog = s.line
    ? story[s.line]
    : modal.startsWith('Андрей')
      ? { speaker: 'Андрей', text: modal.slice(7) }
      : null
  const overlay = page >= 0 || !!modal || !!dialog
  return (
    <main className="bs">
      {s.result ? (
        <article>
          <h2>{ok ? 'Станция успешно запущена' : 'Станция не запущена'}</h2>
          {stats}
          <button className="primary" onClick={() => finish(ok)}>
            Завершить кейс
          </button>
        </article>
      ) : (
        <>
          <div
            className="bs-app"
            ref={(el) => {
              if (el) el.inert = overlay
            }}
          >
            <header>
              <b>
                {p.stationId} · {p.network}
              </b>{' '}
              Тестовый режим <span>{timer}</span>
              <button
                onClick={() =>
                  help(s.passed ? 5 : s.incident ? 4 : ready(s) ? 3 : tab === 2 ? 2 : node ? 1 : 0)
                }
              >
                ?
              </button>
            </header>
            {s.passed ? (
              <article>
                {stats}
                <b>Андрей. {story[10]!.text}</b>
                <button className="primary" onClick={() => send('success')}>
                  Запустить станцию для всех пользователей
                </button>
                <button
                  onClick={() =>
                    show('Андрей Все необходимые проверки уже пройдены. Посмотри на результаты ещё раз.')
                  }
                >
                  Продолжить тестирование
                </button>
                <button
                  onClick={() =>
                    show(
                      'Андрей В итоговых результатах нет неустранённой проблемы. Посмотри на показатели и выбери действие ещё раз.',
                    )
                  }
                >
                  Передать проблему старшему инженеру
                </button>
              </article>
            ) : (
              <>
                <nav>
                  {tabs.map((t, i) => (
                    <button key={t} aria-pressed={tab === i} onClick={() => go(i)}>
                      {t}
                    </button>
                  ))}
                  <button className="compact" onClick={() => show('Заявка')}>
                    Заявка {nodes.filter((k) => s.status[k] === 1).length}/5
                  </button>
                </nav>
                <div className="bs-work">
                  <div className="bs-view">
                    {tab === 0 || adjust ? (
                      map
                    ) : tab === 3 ? (
                      <div
                        className="bs-log"
                        ref={journal}
                        onScroll={(e) => {
                          const el = e.currentTarget
                          follow.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 4
                        }}
                      >
                        {s.log.length ? s.log.map((msg, i) => <p key={i}>{msg}</p>) : 'Проверок пока нет.'}
                      </div>
                    ) : tab === 2 ? (
                      <section>
                        <b>Текущий канал · {s.channel}</b>
                        <div role="group" aria-label="Новый канал" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {p.channels.map((c) => (
                            <button
                              key={c}
                              type="button"
                              disabled={lock}
                              aria-pressed={channel === c}
                              className={channel === c ? 'primary' : undefined}
                              onClick={() => tune(c)}
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                        <button
                          disabled={lock || channel === s.channel}
                          className="primary"
                          onClick={() => send({ channel })}
                        >
                          Применить
                        </button>
                        <button onClick={() => go(1)}>Отмена · К схеме</button>
                      </section>
                    ) : node ? (
                      <section>
                        <b>
                          {node === 'coverage'
                            ? 'Направление антенны · ' + s.angle + '°'
                            : names[node] + ' · ' + (node === 'power' ? 'В норме' : s.channel)}
                        </b>
                        {node === 'coverage' ? (
                          <div className="bs-coverage" aria-live="polite">
                            {s.pending === 'coverage' ? 'Проверяем покрытие…' : s.coveragePreview ? (
                              <>
                                <b>По расчёту в зоне покрытия {p.map.streets.length - lost.length} из {p.map.streets.length} улиц</b>
                                <div>Чтобы измерить сигнал, сначала установи соединение со станцией.</div>
                              </>
                            ) : s.status.coverage === 1 ? (
                              <span data-state="1">✓ Сигнал есть на всех трёх улицах</span>
                            ) : (
                              'Проверь, доходит ли сигнал до Центральной, Молодёжной и Парковой.'
                            )}
                          </div>
                        ) : nodeStatus(node)}
                        {check}
                        {node === 'coverage' && s.coveragePreview && (
                          <button onClick={() => select('connection')}>К соединению</button>
                        )}
                        {node === 'configuration' && <button onClick={() => go(2)}>Выбрать канал</button>}
                        <button onClick={() => go(1)}>К схеме</button>
                      </section>
                    ) : (
                      <div className="bs-grid">
                        <b>
                          Станция
                          <br />
                          {p.stationId}
                        </b>
                        {nodes.map((k) => (
                          <button key={k} onClick={() => select(k)}>
                            {names[k]}
                            <br />
                            {nodeStatus(k)}
                          </button>
                        ))}
                        <button onClick={() => show('Проект')}>Проектная документация</button>
                      </div>
                    )}
                  </div>
                  <aside>{list}</aside>
                </div>
                <footer>
                  {over && <strong>Норматив превышен · </strong>}
                  {s.pending
                    ? names[s.pending] + ' · осталось ' + Math.ceil(s.end - s.time) + ' с'
                    : s.running && tab !== 0
                      ? 'Сначала останови тест на карте. ' + (s.incident ? s.hint : '')
                      : s.hint}
                </footer>
              </>
            )}
          </div>
          {dialog ? (
            <VNDialogBox
              key={dialog.text}
              thought={{
                ...dialog,
                label: 'У станции',
                blocked: paused,
                onNext: () => (s.line ? send('next') : show('')),
              }}
            />
          ) : (
            overlay && (
              <article>
                {page >= 0 ? (
                  <>
                    <b>
                      {page + 1} / {guide.length} · {guide[page]![0]}
                    </b>
                    {!page && <p>{request}</p>}
                    <p>{guide[page]![1]}</p>
                    <div>
                      {s.time > 0 && page < guide.length - 1 && (
                        <button onClick={() => help(-1)}>Закрыть</button>
                      )}{' '}
                      {!!page && <button onClick={() => help(page - 1)}>Назад</button>}{' '}
                      <button
                        className="primary"
                        onClick={() => help(page === guide.length - 1 ? -1 : page + 1)}
                      >
                        {page === guide.length - 1 ? (s.time > 0 ? 'Закрыть' : 'Начать') : 'Дальше'}
                      </button>
                    </div>
                  </>
                ) : modal === 'Проект' ? (
                  <>
                    <b>
                      Проект · {p.stationId} · {p.network}
                    </b>
                    <p>
                      Район {p.district} · {p.map.streets.map((x) => x.name).join(', ')}
                    </p>
                    Проектный канал · {p.projectChannel}
                    <button onClick={() => show('')}>К схеме</button>
                  </>
                ) : modal === 'Заявка' ? (
                  <>
                    {list}
                    <button onClick={() => show('')}>Назад</button>
                  </>
                ) : (
                  <>
                    <b>Передать задачу старшему инженеру?</b>
                    <p>Станция останется выключенной. Жителей пока не подключаем.</p>
                    <button onClick={() => show('')}>Отмена</button>
                    <button onClick={() => send('transfer')}>Подтвердить передачу</button>
                  </>
                )}
              </article>
            )
          )}
        </>
      )}
    </main>
  )
}
