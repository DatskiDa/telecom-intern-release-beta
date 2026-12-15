import { useState } from 'react'
import './MobileCallsCase.css'

const lines = [
  { id: 'main', label: 'Основная линия', x: 50, y: 19, broken: true, capacity: 0 },
  { id: 'a', label: 'Резерв А', x: 32, y: 40, broken: false, capacity: 40 },
  { id: 'b', label: 'Резерв Б', x: 68, y: 40, broken: false, capacity: 35 },
  { id: 'c', label: 'Резерв В', x: 34, y: 73, broken: false, capacity: 30 },
  { id: 'd', label: 'Резерв Г', x: 65, y: 73, broken: true, capacity: 0 },
] as const
type LineId = (typeof lines)[number]['id']

export function MobileCallsCase({ blocked, onFinish }: { blocked: boolean; onFinish: () => void }) {
  const [selected, setSelected] = useState<LineId>('main')
  const [loads, setLoads] = useState<Partial<Record<LineId, number>>>({})
  const [amount, setAmount] = useState('')
  const [examined, setExamined] = useState(false)
  const [notice, setNotice] = useState('')
  const remaining = 100 - Object.values(loads).reduce((sum, value) => sum + value, 0)
  const secondPhase = loads.a === 40
  const line = lines.find(({ id }) => id === selected)!
  const free = (id: LineId, capacity: number) => id === 'a' || secondPhase ? capacity - (loads[id] ?? 0) : 0
  const available = free(line.id, line.capacity)
  const transfer = Number(amount)
  const valid = examined && !blocked && !line.broken && Number.isInteger(transfer)
    && transfer > 0 && transfer <= available && transfer <= remaining

  return <section className="calls-case" aria-labelledby="calls-title">
    <header><p className="internship-label">Рабочий стол · Сетевой монитор</p>
      <h2 id="calls-title">Восстановление мобильных звонков</h2>
      <p aria-live="polite">Осталось восстановить: <strong>{remaining}</strong></p>
    </header>
    <div className="calls-case__map" role="group" aria-label="Схема линий связи">
      <span className="calls-case__node calls-case__node--source" aria-hidden="true">Узел</span>
      <span className="calls-case__node calls-case__node--district" aria-hidden="true">Районы</span>
      {lines.map((item) => <button key={item.id} type="button" disabled={blocked}
        aria-pressed={selected === item.id} data-status={item.broken ? 'broken' : free(item.id, item.capacity) ? 'free' : 'busy'}
        style={{ left: `${item.x}%`, top: `${item.y}%` }} onClick={() => {
          setSelected(item.id)
          setAmount('')
          if (item.id === 'main') setExamined(true)
        }}>{item.label}</button>)}
    </div>
    <aside className="calls-case__panel">
      <h3>{line.label}</h3>
      <p>{line.broken ? 'Неисправна' : `Исправна · свободная ёмкость: ${available} звонков`}</p>
      <p><strong>Андрей:</strong> {remaining === 0
        ? 'Решение опирается на диагностику и расчёты. Отличная работа, увидимся завтра!'
        : !examined ? 'Один участок сети вышел из строя. Районы жалуются. Открой основную линию и проверь, что с ней случилось.'
          : secondPhase ? 'Два резерва частично разгрузились. Раздели остаток, учитывая свободную ёмкость каждого.'
            : 'Основная линия повреждена. Найди работающий резерв и введи, сколько звонков на него перенести.'}</p>
      {remaining > 0 && <form onSubmit={(event) => {
        event.preventDefault()
        if (!valid) return
        setLoads({ ...loads, [selected]: (loads[selected] ?? 0) + transfer })
        setAmount('')
        setNotice(`Команда выполнена. Осталось восстановить: ${remaining - transfer}.`)
      }}>
        <label>Звонков для переноса
          <input type="number" min={1} max={Math.min(available, remaining)} step={1}
            disabled={blocked || !examined || !available} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </label>
        <button className="internship-primary" disabled={!valid}>Перенести нагрузку</button>
      </form>}
      <p role="status">{remaining === 0 ? 'Нагрузка распределена. Мобильные звонки восстановлены.' : notice}</p>
      {remaining === 0 && <button className="internship-primary" disabled={blocked} onClick={onFinish}>Завершить рабочий день</button>}
    </aside>
  </section>
}
