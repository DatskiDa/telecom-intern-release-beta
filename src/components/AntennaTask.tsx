import { useCallback, useEffect, useRef, useState } from 'react'
import { antennaGeometry } from '../engine/antenna'
import { adjustPanel, released, turnBolt, type Axis, type Fasteners } from '../engine/antennaTask'
import { AntennaView } from './AntennaPreview'
import { AntennaWrench, Spanner } from './AntennaWrench'
import AntennaTablet from './AntennaTablet'

const instructions = [
  [
    'Подключись к антенне',
    'Потяни прибор ANT-01 из правого нижнего угла вверх. Нажми «Подключиться» и дождись синего сектора на карте.',
    'Чтобы вернуться к антенне, потяни верхний край прибора вниз или нажми «⌄». Связь сохранится. Кнопка «?» снова откроет инструкцию.',
  ],
  [
    'Сравни сигнал с целью',
    'Синий сектор показывает, куда доходит сигнал. Совмести его края со светлым контуром. Синий сектор не должен заходить внутрь красных кругов.',
    'Кнопка «>_» скрывает терминал и увеличивает карту. Нажми её ещё раз, чтобы прочитать сообщения. Затем сверни прибор.',
  ],
  [
    'Выбери болт',
    'Нажми на ключ слева внизу, затем на болт. Стрелки рядом с ним показывают, куда можно двигать белую панель.',
    'Нижний болт ↔ меняет направление сигнала. Верхний ↕ меняет наклон антенны и дальность сигнала.',
  ],
  [
    'Ослабь крепление',
    'Веди рукоятку вокруг болта против часовой стрелки. Нужны три полных оборота. За каждый заполняется одна жёлтая полоска. Ключ можно отпускать и перехватывать.',
    'Когда заполнятся все три полоски, коротко нажми на белое кольцо на конце рукоятки. Ключ вернётся в держатель.',
  ],
  [
    'Подвинь антенну',
    'Потяни белую панель мышью или пальцем. При повороте влево или вправо сектор смещается в ту же сторону. Потяни вверх, чтобы сигнал шёл дальше, вниз — ближе.',
    'Открой прибор и сравни границы. Пока болт ослаблен, можно свернуть прибор и снова подвинуть панель.',
  ],
  [
    'Затяни болт',
    'Сверни прибор. Снова выбери ключ и тот же болт. Сделай три оборота по часовой стрелке, пока все полоски не погаснут. Нажми на белое кольцо, чтобы снять ключ.',
    'Второй болт заблокирован, пока первый хотя бы немного ослаблен. Затяни первый до конца и повтори настройку для второго.',
  ],
  [
    'Проверь покрытие',
    'Затяни оба болта, сними ключ и нажми «Проверить». Если покрытие вне допуска, точнее совмести края сектора с контуром. Если сектор заходит в красный круг, сдвинь его или уменьши дальность.',
    'После исправлений повтори проверку. Когда появится «Связь настроена», нажми «Отключиться» и сверни прибор.',
  ],
] as const

export default function AntennaTask({ paused, complete, onFinish }: {
  paused: boolean
  complete: boolean
  onFinish: () => void
}) {
  const [pose, setPose] = useState({ yaw: 21, tilt: 4.8 })
  const [bolts, setBolts] = useState<Fasteners>({ yaw: 0, tilt: 0 })
  const [tool, setTool] = useState<Axis | 'held' | null>(null)
  const [page, setPage] = useState<number | null>(0)
  const [connected, setConnected] = useState(false)
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [focused, setFocused] = useState(false)
  const previous = useRef(bolts)
  const axis = tool === 'held' ? null : tool
  const { joint, bottomClamp } = antennaGeometry(pose)
  const points = { tilt: joint, yaw: bottomClamp }
  const [x,y] = axis ? points[axis] : [800,450]
  const blocked = paused || complete || page !== null
  const connect = useCallback(() => setConnected(true), [])

  useEffect(() => {
    if (!axis || paused) return
    const id = window.setTimeout(() => setFocused(true), 380)
    return () => window.clearTimeout(id)
  }, [axis, paused])
  useEffect(() => {
    if (!message || paused) return
    const id = window.setTimeout(() => setMessage(''), 2100)
    return () => window.clearTimeout(id)
  }, [message, paused])
  useEffect(() => {
    if (axis && previous.current[axis] !== bolts[axis]) {
      if (bolts[axis] === released) setMessage('Крепление ослаблено')
      else if (bolts[axis] === 0) setMessage('Крепление затянуто')
      else setMessage('')
    }
    previous.current = bolts
  }, [axis, bolts])

  function adjust(dx: number, dy: number) {
    if (blocked || tool || open) return
    if (!connected) return setMessage('Сначала подключи прибор')
    if (bolts.yaw !== released && bolts.tilt !== released) return setMessage('Сначала ослабь крепление')
    setPose(current => adjustPanel(current, bolts, dx, dy))
  }

  function select(key: Axis) {
    if (blocked || tool !== 'held') return
    if (bolts[key === 'tilt' ? 'yaw' : 'tilt']) return setMessage('Сначала полностью затяни другое крепление')
    setMessage('')
    setTool(key)
  }

  const instruction = page === null ? null : instructions[page]
  return <div className="ant-task">
    <div className="ant-camera" style={{
      transform: axis ? `scale(2.6) translate(${(800-x)/16}%, ${(450-y)/9}%)` : undefined,
    }}>
      <AntennaView pose={pose} bolts={bolts} onDrag={adjust} disabled={blocked || !!tool || open} hints={!axis && !complete} />
    </div>
    {!complete && !open && <>
      {!axis && <button className="ant-guide" onClick={() => setPage(0)} disabled={blocked} aria-label="Инструкция">?</button>}
      {!axis && <div className="ant-objective">
        Совмести синее покрытие со светлым контуром и не заходи в красные зоны
      </div>}
      {!axis && <button className="ant-holder" aria-label="Рожковый ключ" aria-pressed={tool === 'held'}
        disabled={blocked} onClick={() => {
          if (!connected) return setMessage('Сначала подключи прибор')
          setMessage('')
          setTool(tool ? null : 'held')
        }}>
        <svg viewBox="0 0 220 310" aria-hidden="true">
          <path d="M25 160H195V330H25Z" fill="#222e49" stroke="#101c32" strokeWidth="9" />
          <g className="ant-held"><Spanner /></g>
          <path d="M14 198H206L192 325H28Z" fill="#42516d" stroke="#15213a" strokeWidth="10" />
          <path d="M23 215H197M32 230H188" stroke="#91a2bc" strokeWidth="5" />
          <rect x="85" y="246" width="50" height="32" fill="#29324b" />
          <path d="M97 262H123" stroke="#f6bd66" strokeWidth="9" />
        </svg>
      </button>}
      {tool === 'held' && (['tilt','yaw'] as const).map(key =>
        <button key={key} className="ant-pick" aria-label={key === 'tilt' ? 'Болт наклона' : 'Болт поворота'}
          data-locked={!!bolts[key === 'tilt' ? 'yaw' : 'tilt']}
          style={{ left: points[key][0]/16 + '%', top: (points[key][1] - 50)/8 + '%' }} onClick={() => select(key)} />)}
      {axis && focused && <AntennaWrench amount={bolts[axis]} paused={blocked}
        onTurn={degrees => setBolts(current => turnBolt(current, axis, degrees))}
        onRemove={() => { setFocused(false); setTool(null) }} />}
      {(message || tool === 'held' || (!connected && !instruction)) && <div className="ant-toast" role="status">
        {message || (tool === 'held' ? 'Выбери крепление' : 'Потяни прибор вверх')}
      </div>}
    </>}
    <AntennaTablet pose={pose} locked={!bolts.tilt && !bolts.yaw} paused={blocked}
      hidden={!!tool || complete || !!instruction} onOpen={setOpen} onConnected={connect} onFinish={onFinish} />
    {instruction && page !== null && <div className="ant-modal">
      <section role="dialog" aria-label="Как настроить антенну">
        <small>АНТЕННА · {page+1} / {instructions.length}</small>
        <h2>{instruction[0]}</h2>
        <div className="ant-instructions" key={page}>
          <p>{instruction[1]}</p>
          <p>{instruction[2]}</p>
        </div>
        <footer>
          {page > 0 && <button onClick={() => setPage(page-1)}>Назад</button>}
          <button onClick={() => setPage(null)}>Закрыть</button>
          <button className="ant-primary" onClick={() => setPage(page === instructions.length-1 ? null : page+1)}>
            {page === instructions.length-1 ? 'Начать' : 'Далее'}
          </button>
        </footer>
      </section>
    </div>}
  </div>
}
