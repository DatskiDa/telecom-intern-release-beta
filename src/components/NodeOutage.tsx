import { OutageCity } from './OutageCity'
import andrey from '../assets/andrey-portrait.png'
import { useRef, useState, type ReactNode } from 'react'
import { districts, limit, observations, reportErrors, routes, scopes } from '../data/nodeOutage'
import type { Fact, Incident } from '../data/nodeOutage'
import './NodeOutage.css'

type Tab = 'Схема сети' | 'Журнал событий' | 'Резервный маршрут'
type Props = { incident: Incident; paused: boolean; onFinish: () => void; storyMode?: boolean }
type EventRow = { title: string; fact: Fact; observation?: boolean }

function include(list: Fact[], id: Fact) {
  return list.includes(id) ? list : [id, ...list]
}

function LoadGauge({ used, max }: { used: number; max: number }) {
  const excess = used - max
  return <>
    <span className="node-gauge" aria-hidden="true" data-full={excess === 0} data-over={excess > 0}>
      <span style={{ width: Math.min(100, 100 * used / max) + '%' }} />
    </span>
    <small>{excess > 0 ? 'Перегрузка +' + excess : used + ' / ' + max} ед.</small>
  </>
}

function MentorDialogue({ message, children }: { message: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return <div className="outage-advice">
    <button className="outage-portrait" aria-label={open ? 'Свернуть подсказку Андрея' : 'Показать подсказку Андрея'}
      aria-expanded={open} onClick={() => setOpen(!open)}>
      <img src={andrey} alt="" />
    </button>
    {open && <div role="dialog" aria-label="Подсказка Андрея" className="outage-speech">
      <b>Андрей</b>
      <p aria-live="polite">{message}</p>
      {children}
      <button onClick={() => setOpen(false)} aria-label="Закрыть подсказку">×</button>
    </div>}
  </div>
}

export function NodeOutage({ incident, paused, onFinish, storyMode = false }: Props) {
  const [screen, setScreen] = useState<'desktop' | 'monitor' | 'report' | 'sent'>('desktop')
  const [located, setLocated] = useState(false)
  const [planning, setPlanning] = useState(false)
  const [source, setSource] = useState(0)
  const [linkHistory, setLinkHistory] = useState<number[][]>([[0, 0, 0]])
  const links = linkHistory[linkHistory.length - 1]!
  const [degraded, setDegraded] = useState(false)
  const [replay, setReplay] = useState(0)
  const dialogue = useRef<HTMLElement>(null)
  const [feedback, setFeedback] = useState('')
  const [drawer, setDrawer] = useState<'diagnostics' | null>(null)
  const [tab, setTab] = useState<Tab>('Схема сети')
  const [detail, setDetail] = useState('')
  const [found, setFound] = useState<Fact[]>([])
  const [returnToDraft, setReturnToDraft] = useState(false)
  const [selected, setSelected] = useState<Fact[]>([])
  const [scope, setScope] = useState('')
  const [switched, setSwitched] = useState(false)
  const [card, setCard] = useState<Fact>('node')
  const [drag, setDrag] = useState<{ x: number; y: number; startX: number; startY: number }>()
  const dropped = useRef(false)
  const [checking, setChecking] = useState(false)
  const [log, setLog] = useState<EventRow[]>([])
  const facts = observations(incident, scope)
  const route = routes[incident]
  const blocked = !route.available ? 'Маршрут недоступен' : route.forecast > limit ? 'Прогноз превышает предел' : ''
  const areas = districts.map(area => ({
    ...area, restored: switched && route.coverage.includes(area.name),
  }))
  const demand = [32, 30, 16]
  const capacity = (node: number) => node === 2 ? (degraded ? 32 : 64) : 46
  const load = (node: number) => links.reduce((sum, link, i) => sum + (link === node ? demand[i]! : 0), 0)
  const overloaded = [2, 3].find(node => load(node) > capacity(node))
  const missing = areas.find((area, i) => route.coverage.includes(area.name) && !links[i])
  const affected = areas.reduce((sum, area) => sum + (area.restored ? 0 : area.users), 0)
  const measure = switched ? 'result' : 'initial'
  const complete = incident === 'A' && found.includes('result') && scope === scopes[1]
  const errors = reportErrors(selected, scope, switched)
  const events: EventRow[] = [
    ...log,
    { title: '09:42 · Потеря связи', fact: 'node' },
    { title: '09:42 · Управление недоступно', fact: 'control' },
    { title: incident === 'B' ? '09:41 · Сигнал аварии питания' : '09:41 · Пропала телеметрия', fact: 'power' },
  ]

  function inspect(id: Fact, description = facts[id]) {
    setFound(previous => include(previous, id))
    setDetail(description)
  }

  function openTab(next: Tab) {
    setDrawer(next === 'Схема сети' ? null : 'diagnostics')
    setFeedback('')
    setTab(next)
    setChecking(false)
    setDetail('')
    if (next === 'Журнал событий') {
      setFound(previous => events.reduce((list, event) =>
        event.observation ? list : include(list, event.fact), previous))
    }
    if (next === 'Резервный маршрут') inspect('route')

  }

  function clearSelection(id: Fact) {
    setSelected(previous => previous.filter(item => item !== id))
  }

  function record(title: string, fact: Fact, observation = false) {
    setLog(previous => [{ title: '№ ' + (previous.length + 1) + ' · ' + title, fact, observation }, ...previous])
  }

  function toggleSelection(id: Fact) {
    setSelected(previous => previous.includes(id) ? previous.filter(item => item !== id) : include(previous, id))
  }

  if (screen === 'desktop') {
    const openMonitor = () => setScreen('monitor')
    return <main className="outage" data-paused={paused}>
      <fieldset className="outage-desktop" disabled={paused} aria-label="Рабочий стол инженера">
        <button className="desk-shortcut" onClick={openMonitor}>
          <span className="desk-icon" aria-hidden="true"><i /><i /><i /><i /></span>
          Сетевой монитор
        </button>
        <button className="desk-alert" onClick={openMonitor}>
          <span><b>Авария в сети</b><time>09:42</time></span>
          <strong>Три района потеряли связь</strong>
          <small>Открыть сетевой монитор →</small>
        </button>
        <div className="desk-bar">
          <div className="desk-launchers">
            <details>
              <summary>Пуск</summary>
              <div>
                <button onClick={openMonitor}>Сетевой монитор</button>
                {!storyMode && <button onClick={onFinish}>В главное меню</button>}
              </div>
            </details>
            <button onClick={openMonitor} aria-label="Открыть сетевой монитор"><span className="desk-task-icon" aria-hidden="true">▥</span></button>
          </div>
          <time dateTime="09:42">09:42</time>
        </div>
      </fieldset>
    </main>
  }

  function inspectMap(id: Fact, description: string) {
    openTab('Схема сети')
    setCard(id)
    if (id === 'node') setFound(previous => include(previous, 'control'))
    inspect(id, description)
    setDrawer('diagnostics')
  }

  function selectNode(node: number) {
    if (!located) {
      if (node !== 1) {
        setFeedback('ЦУ-0' + node + ' отвечает. Проследи, куда сходятся линии отключённых районов.')
        return
      }
      setLocated(true)
      setFound(previous => include(include(previous, 'initial'), 'neighbors'))
      inspectMap('node', facts.node + '. Все три района зависят от этого узла.')
    } else if (planning) {
      setSource(node === 1 ? 0 : node)
      setFeedback(node === 1 ? 'Через аварийный узел трафик не пройдёт.' : 'Выбери район для ЦУ-0' + node + '. Повторное нажатие снимет линию.')
    } else if (node === 1) inspectMap('node', facts.node)
    else inspectMap('neighbors', 'ЦУ-0' + node + ' отвечает. ' + facts.neighbors)
  }

  function connect(index: number, from = source) {
    if (!route.coverage.includes(areas[index]!.name)) {
      setFeedback('В Речной нет резервной линии. Здесь понадобится бригада.')
      return
    }
    if (!from) {
      setFeedback('Сначала выбери один из двух работающих узлов.')
      return
    }
    setLinkHistory(history => {
      const current = history[history.length - 1]!
      return [...history, current.map((link, i) => i === index ? (link === from ? 0 : from) : link)]
    })
    if (!degraded) {
      setDegraded(true)
      record('ЦУ-02 потерял половину ёмкости', 'route')
      setFeedback('Авария на второй линии ЦУ-02! Осталось 32 единицы. Перераспредели нагрузку между узлами.')
    } else setFeedback('Чтобы перенести район, выбери другой узел и нажми на район.')
  }

  const map = <div className="outage-map">
    <OutageCity links={planning || switched ? links : [0, 0, 0]} live={switched} />
    {drag && <svg className="outage-wire" aria-hidden="true">
      <line x1={drag.startX} y1={drag.startY} x2={drag.x} y2={drag.y} stroke="#ffe290" strokeWidth="4" />
    </svg>}
    {[2, 1, 3].map(node => <button key={node} disabled={screen === 'sent'}
      className={located && node === 1 || overloaded === node ? 'down' : ''}
      data-guide={!located || (planning && !source && node !== 1)}
      title={planning && node !== 1 ? 'Нагрузка / предел. Свободно ' + Math.max(0, capacity(node) - load(node)) + ' ед.' : undefined}
      data-source={planning && node !== 1}
      onPointerDown={event => {
        dropped.current = false
        if (!planning || node === 1 || event.button !== 0 || !event.isPrimary) return
        event.currentTarget.setPointerCapture(event.pointerId)
        const bounds = event.currentTarget.parentElement!.getBoundingClientRect()
        const x = event.clientX - bounds.left
        const y = event.clientY - bounds.top
        setSource(node)
        setDrag({ x, y, startX: x, startY: y })
      }}
      onPointerMove={event => {
        if (!drag || !event.currentTarget.hasPointerCapture(event.pointerId)) return
        const bounds = event.currentTarget.parentElement!.getBoundingClientRect()
        setDrag({ ...drag, x: event.clientX - bounds.left, y: event.clientY - bounds.top })
      }}
      onLostPointerCapture={() => setDrag(undefined)}
      onPointerUp={event => {
        if (!drag || paused || !event.isPrimary) return
        setDrag(undefined)
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-district]')
        if (target) {
          dropped.current = true
          connect(Number(target.dataset.district), node)
        }
      }}
      aria-pressed={planning && source === node} onClick={event => {
        if (!dropped.current || !event.detail) selectNode(node)
        dropped.current = false
      }}>
      ЦУ-0{node}
      {node !== 1 && (planning || switched)
        ? <LoadGauge used={load(node)} max={capacity(node)} />
        : <small>{!located ? 'Проверить' : node === 1 ? 'Нет связи' : 'Работает'}</small>}
    </button>)}
    {areas.map((area, index) => <button disabled={screen === 'sent'} key={area.name} data-district={index}
      title={planning ? (route.coverage.includes(area.name) ? 'Для подключения нужно ' + demand[index] + ' ед. ёмкости узла' : 'У района нет резервной линии') : area.users + ' пользователей'}
      data-target={planning && source !== 0 && route.coverage.includes(area.name)} className={area.restored ? '' : 'down'}
      onClick={() => !located ? setFeedback(area.name + ' потерял связь. Проследи линию вверх до общего узла.') : planning ? connect(index) : inspectMap(switched ? 'route' : 'initial', area.name + ' · ' + area.users + ' пользователей. ' +
        area.services + (area.restored ? ' через резерв.' : ' недоступны.') +
        (route.coverage.includes(area.name) ? ' Есть резерв.' : ' Вне покрытия резерва.'))}>
      {area.name}{planning && <small>{route.coverage.includes(area.name) ? demand[index] + ' ед.' : 'Вне покрытия'} {links[index] ? '→ ЦУ-0' + links[index] : ''}</small>}<small>{area.restored ? 'Через резерв' : 'Нет связи'}</small><small>{area.services}</small>
    </button>)}
  </div>

  function checkResult() {
    openTab('Схема сети')
    setDrawer('diagnostics')
    setChecking(true)
    record('Проверка результата', measure)
    inspect(measure)
  }

  const asking = located && scope !== scopes[1] && !planning
  const checked = switched && found.includes('result')
  const ready = !missing && !overloaded && !blocked
  const needsVisit = incident === 'B' && checked
  const collected = !!scope && Object.keys(reportErrors(found.filter(id => id !== 'archive' && !(switched && id === 'initial')), scope, switched)).length === 0

  function guidance(): [string, string] {
    if (!located) return ['Найди аварийный узел', 'Проследи красные линии снизу вверх. Нажми на узел, где они сходятся.']
    if (asking) return ['Ответь Андрею', scope ? 'Посчитай отключённые районы. Соседние узлы работают. Где пропала связь?' : 'Где пропала связь в 09:42?']
    if (planning) {
      if (overloaded) return ['Разгрузи ЦУ-0' + overloaded, 'Выбери другой узел и нажми на один из подключённых районов. Так ты перенесёшь нагрузку.']
      if (ready) return ['Включи резерв', 'Все доступные районы подключены по плану. Включи резерв, чтобы вернуть связь.']
      if (source) return ['Выбери подсвеченный район', 'Число у района показывает, сколько места ему нужно. Повторное нажатие снимает линию.']
      return ['Соедини узлы с районами', 'Протяни линию от рабочего узла к району или нажми на них по очереди. Первое число — нагрузка, второе — предел.']
    }
    if (!switched && incident === 'B' && collected) return ['Выбери резерв или выезд', 'Все данные для выезда собраны. Можно передать заявку из найденных сведений или сначала включить резерв.']
    if (!switched && incident === 'B' && found.includes('power')) {
      return ['Выбери резерв или выезд', 'Можно вернуть связь части районов через резерв или сразу вызвать бригаду. Для выезда открой заявку и сделай замер.']
    }
    if (!switched) return ['Открой «Резерв»', 'У каждого узла свой предел нагрузки. Посмотри, какие районы можно подключить.']
    if (!checked) return ['Запусти замер', 'Проверим, все ли районы снова на связи? Нажми «Замер».']
    if (complete) return ['Связь восстановлена', 'Все районы снова в сети. Сам ЦУ-01 ещё недоступен.']
    return ['Составь заявку для бригады', 'Речной остался без связи. Открой заявку и выбери актуальные сведения.']
  }

  const [goal, explanation] = guidance()
  const advice = feedback && !(planning && (overloaded || ready)) ? feedback : explanation
  const milestones = [
    { label: 'Найти узел', done: located },
    { label: 'Оценить масштаб', done: scope === scopes[1] },
    { label: 'Включить резерв', done: switched },
    { label: 'Проверить связь', done: checked },
  ]
  if (needsVisit) milestones.push({ label: 'Собрать сведения', done: collected }, { label: 'Передать заявку', done: screen === 'sent' })

  function repeatHint() {
    setFeedback('')
    setReplay(previous => previous + 1)
    requestAnimationFrame(() => dialogue.current?.scrollIntoView({ block: 'nearest' }))
  }

  function returnFromSource() {
    openTab('Схема сети')
    if (returnToDraft) {
      setReturnToDraft(false)
      setScreen('report')
    }
  }

  function findForDraft(id: Fact) {
    setScreen('monitor')
    setReturnToDraft(true)
    if (id === 'power') {
      openTab('Журнал событий')
    } else if (id === 'initial' || id === 'result') {
      checkResult()
    } else {
      inspectMap('node', facts.node)
    }
  }

  const diagnostics = <section>
    {checking ? <>
      <h2>Замер · без связи {affected}</h2>
      {areas.map(area => <p key={area.name}>{area.name} · {area.services} · {area.restored ? 'работает' : 'нет связи'}</p>)}
      <p>ЦУ-01 недоступен · {switched ? 'Резерв ' + route.forecast + '%' : 'Резерв в ожидании'}</p>
    </> : tab === 'Схема сети' ? <>
      {card === 'node' ? <>
        <h2>ЦУ-01 · 09:42</h2>
        <dl><dt>Связь</dt><dd>Нет ответа</dd><dt>Питание</dt><dd>Нет данных</dd>
          <dt>Управление</dt><dd>Недоступно</dd></dl>
      </> : <><p>{detail}</p></>}
      {!returnToDraft && <button className="primary" onClick={() => openTab('Схема сети')}>{asking ? 'Ответить Андрею' : 'На карту'}</button>}
    </> : tab === 'Журнал событий' ? <>
      <h2>Журнал событий</h2>
      {events.map(event => <div key={event.title}>
        <button className="outage-event" aria-expanded={detail === event.title} onClick={() => {
          setDetail(detail === event.title ? '' : event.title)
        }}>{event.title} ›</button>
        {detail === event.title && <div><p>{facts[event.fact]}</p></div>}
      </div>)}
      <details><summary>Архив схемы</summary>
        <button onClick={() => inspect('archive')}>Показать прежний маршрут</button>
        {detail === facts.archive && <p>{detail}</p>}
      </details>
      <button onClick={() => {
        record('Наблюдение без изменений', measure, true)
        setDetail('')
      }}>Повторить наблюдение</button>
    </> : <>
      <h2>Резервный маршрут</h2>
      <dl><dt title="Ожидаемая загрузка после подключения доступных районов">Прогноз загрузки</dt><dd>{route.forecast}% из {limit}%</dd>
        {areas.map(area => <div key={area.name}><dt>{area.name}</dt><dd>{route.coverage.includes(area.name) ? 'Доступен' : 'Нет линии'}</dd></div>)}
      </dl>
      <button className="primary" disabled={switched || !!blocked} onClick={() => {
        openTab('Схема сети')
        setPlanning(true)
      }}>{switched ? 'Резерв включён' : 'Проложить линии'}</button>{blocked}
    </>}
  </section>

  const sections: { title: string; ids: Fact[]; required: Fact[] }[] = [
    { title: 'Масштаб аварии', ids: ['scope'], required: ['scope'] },
    { title: 'Узел и время', ids: ['node'], required: ['node'] },
    { title: 'Основание для выезда', ids: ['power', 'control'], required: ['power', 'control'] },
    { title: 'Результат проверки', ids: ['result', 'initial'], required: [measure] },
    { title: 'Дополнительно', ids: ['route', 'neighbors', 'archive'], required: [] },
  ]
  const mandatory = sections.filter(group => group.required.length > 0)
  const filled = mandatory.filter(group => group.ids.every(id => !errors[id])).length
  const report = <section>
    <h2>{screen === 'sent' ? 'Передано выездному инженеру' : 'Заявка на выезд'}</h2>
    {screen === 'sent' ? <>
      {map}
      {!switched && <p>Резерв мог вернуть связь 1 700 пользователям на время ожидания бригады.</p>}
      {selected.map(id => <p key={id}>{facts[id]}</p>)}
    </> : <>
      <p role="status">Заполнено обязательных полей · {filled} из {mandatory.length}</p>
      {sections.map(({ title, ids, required }) => {
        const available = ids.filter(id => found.includes(id))
        const missingFacts = required.filter(id => !found.includes(id))
        const valid = required.every(id => selected.includes(id)) && !ids.some(id => errors[id])
        if (!required.length && !available.length) return null
        return <div key={title} className="report-slot" data-valid={valid && !!required.length}>
          <strong>{valid && required.length > 0 && '✓ '}{title}</strong>
          {available.map(id => <label key={id}>
            <input type="checkbox" checked={selected.includes(id)} onChange={() => toggleSelection(id)} />
            <span>{facts[id]}{selected.includes(id) && errors[id] && <small className="problem">{errors[id]}</small>}</span>
          </label>)}
          {missingFacts.length > 0 && <button onClick={() => findForDraft(missingFacts[0]!)}>
            {missingFacts.includes('power') ? 'Открыть журнал' : missingFacts.some(id => id === 'initial' || id === 'result') ? 'Сделать замер' : 'Открыть карточку узла'}
          </button>}
          {!missingFacts.length && required.length > 0 && !valid && !available.some(id => selected.includes(id) && errors[id]) &&
            <small>{required.length === 2 ? 'Отметь оба наблюдения' : 'Выбери сведения'}</small>}
        </div>
      })}
      <nav>
        <button onClick={() => { openTab('Схема сети'); setScreen('monitor') }}>На карту</button>
        <button className="primary" disabled={incident === 'A' || Object.keys(errors).length > 0}
          onClick={() => setScreen('sent')}>Отправить заявку</button>
      </nav>
    </>}
  </section>

  return <main className="outage" data-paused={paused}>
    <fieldset disabled={paused}>
      <header>
        <strong>Сетевой монитор</strong>
        <span>С 09:42 · Без связи {affected.toLocaleString('ru-RU')} · {
          screen === 'sent' ? 'Передано бригаде' : complete ? 'Восстановлено' : switched ? 'На резерве' : 'Авария'}</span>
        {(!storyMode || complete || screen === 'sent') &&
          <button onClick={onFinish}>{storyMode ? 'Продолжить сюжет' : 'В главное меню'}</button>}
      </header>
      {screen !== 'monitor' ? report : <>

        <div className="outage-guide">
          <strong role="status">{goal}</strong>
          <details key={goal}>
            <summary>Задачи · {milestones.filter(item => item.done).length}/{milestones.length}</summary>
            <div>{milestones.map(item => <span key={item.label} data-done={item.done}>{item.done ? '✓' : '○'} {item.label}</span>)}</div>
          </details>
          <button onClick={repeatHint}>Подсказка Андрея</button>
        </div>
        {located && !planning && <nav className="outage-tools">
          <button onClick={() => openTab('Журнал событий')}>Журнал</button>
          {incident === 'B' && !asking && <button className={needsVisit ? 'primary' : ''} onClick={() => {
            openTab('Схема сети')
            setReturnToDraft(false)
            setScreen('report')
          }}>Составить заявку</button>}

          {!asking && <button className={!switched ? 'primary' : ''}
            onClick={() => openTab('Резервный маршрут')}>Резерв</button>}
          {!asking && <button className={switched && !checked ? 'primary' : ''} onClick={checkResult}>Замер</button>}
        </nav>}
        {planning && <nav className="outage-plan">
          {source !== 0 && <span>Выбран ЦУ-0{source}</span>}
          <strong>{overloaded ? 'Перегрузка ЦУ-0' + overloaded + ' на ' + (load(overloaded) - capacity(overloaded)) + ' ед.'
            : missing ? 'Осталось подключить · ' + missing.name : 'Маршрут готов'}</strong>
          <button disabled={linkHistory.length === 1} onClick={() => {
            setLinkHistory(history => history.length > 1 ? history.slice(0, -1) : history)
            setFeedback('Последнее изменение отменено.')
          }}>↶ Отменить последний шаг</button>
          <button onClick={() => { setPlanning(false); setFeedback(''); setSource(0) }}>Вернуться без включения</button>
          <button className="primary" disabled={!!missing || !!overloaded || !!blocked} onClick={() => {
            setSwitched(true)
            setPlanning(false)
            setFeedback('')
            record('Резерв включён', 'route')
          }}>Включить резерв</button>
        </nav>}
        <div className="outage-work">
        <div className="outage-board">
        {map}
        <footer ref={dialogue}>
          <MentorDialogue key={advice + replay} message={advice}>
            {asking && <nav>{['Один район', 'Несколько районов', 'Вся сеть'].map((label, i) =>
              <button key={label} aria-pressed={scope === scopes[i]} onClick={() => {
                clearSelection('scope')
                setFeedback('')
                setScope(scopes[i]!)
                setFound(previous => include(previous, 'scope'))
              }}>{label}</button>)}</nav>}
          </MentorDialogue>
        </footer>
        </div>
        {drawer && <div className="outage-shade" onClick={event => {
          if (event.target === event.currentTarget) returnFromSource()
        }}>
        <div key={drawer + tab + checking} role="dialog" aria-label={tab} className="outage-drawer">
          <nav>
            <button onClick={returnFromSource}>{returnToDraft ? '← К черновику' : '← К карте'}</button>

          </nav>
          {diagnostics}
        </div></div>}
        </div>
      </>}
    </fieldset>
  </main>
}
