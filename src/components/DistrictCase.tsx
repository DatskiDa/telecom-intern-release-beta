import { useState } from 'react'
import { districtComplaints, districtSites } from '../data/internshipStory'

type Site = (typeof districtSites)[number]
const stages = ['problem', 'collect', 'compare', 'explain', 'feedback'] as const
type Stage = (typeof stages)[number]

const buildings = [
  { label: 'Западные дома', x: 20, y: 34, kind: 'houses' },
  { label: 'Восточные дома', x: 84, y: 23, kind: 'houses' },
  { label: 'Школа', x: 82, y: 67, kind: 'school' },
  { label: 'Действующая вышка', x: 22, y: 59, kind: 'tower' },
] as const

function DistrictMap({ heights, complaints, selected }: {
  heights: boolean
  complaints: boolean
  selected: Site | undefined
}) {
  return (
    <figure className="district-map">
      <figcaption><span>Карта учебного района</span><span aria-label="Север вверху">↑ С</span></figcaption>
      <div className="district-map__terrain">
        <span className="district-map__road" aria-hidden="true" />
        <span className="district-map__coverage" aria-hidden="true" />
        {heights && <span className="district-map__ridge">Возвышенность</span>}
        {selected && <span className="district-map__proposal" data-site={selected.id}
          style={{ left: `${selected.x}%`, top: `${selected.y}%` }} aria-hidden="true" />}
        {buildings.map((building) => <span key={building.label} className="district-map__landmark"
          data-kind={building.kind} style={{ left: `${building.x}%`, top: `${building.y}%` }}>
          <i aria-hidden="true" /><span>{building.label}</span>
        </span>)}
        {complaints && districtComplaints.map((point) => <span key={point.label} className="district-map__complaint"
          title={point.label} style={{ left: `${point.x}%`, top: `${point.y}%` }} aria-label={point.label}>!</span>)}
        {selected && <span className="district-map__selection" style={{ left: `${selected.x}%`, top: `${selected.y}%` }}>
          {selected.label.charAt(0)} <span className="vn-dialog__accessible-text">{selected.label.slice(4)}</span>
        </span>}
      </div>
      <ul className="district-map__legend">
        <li>Текущее покрытие</li>
        {complaints && <li data-key="complaints">Жалобы на связь</li>}
        {selected && <li data-key="proposal">Прогноз покрытия</li>}
      </ul>
    </figure>
  )
}

export function DistrictCase({ blocked, onFinish }: { blocked: boolean; onFinish: () => void }) {
  const [stage, setStage] = useState<Stage>('problem')
  const [showHint, setShowHint] = useState(false)
  const [heights, setHeights] = useState(false)
  const [complaints, setComplaints] = useState(false)
  const [site, setSite] = useState<Site>()
  const [note, setNote] = useState('')
  const step = stages.indexOf(stage) + 1

  function selectSite(option: Site) {
    if (site?.id !== option.id) setNote('')
    setSite(option)
  }

  return (
    <section className="district-case" aria-labelledby="district-title">
      <header className="district-case__heading">
        <div><p className="internship-label">Первый кейс · Работа с Витей</p><h2 id="district-title">Где поставить новую станцию?</h2></div>
        <div className="district-case__progress">
          <span>Шаг {step} из {stages.length}</span>
          <progress aria-label="Этап учебного кейса" max={stages.length} value={step} />
        </div>
      </header>
      <DistrictMap heights={heights} complaints={complaints} selected={site} />
      <section className="district-case__controls" aria-labelledby="district-step">
        {stage === 'problem' && <>
          <h3 id="district-step">Найти проблему</h3>
          <p>Какие места дальше от действующей вышки?</p>
          <button disabled={blocked} aria-pressed={showHint} onClick={() => setShowHint(true)}>Западные дома</button>
          <button disabled={blocked} onClick={() => setStage('collect')}>Школа и восточные дома</button>
          {showHint && <p className="district-case__callout" role="status">Западные дома рядом с вышкой. Посмотри на школу и дома на востоке.</p>}
        </>}
        {stage === 'collect' && <>
          <h3 id="district-step">Собрать данные</h3>
          <p>Открой два слоя карты и посмотри, что они показывают.</p>
          <button disabled={blocked} aria-pressed={heights} onClick={() => setHeights(!heights)}>Карта высот</button>
          {heights && <p>Между вышкой и восточными домами есть возвышенность.</p>}
          <button disabled={blocked} aria-pressed={complaints} onClick={() => setComplaints(!complaints)}>Жалобы жителей</button>
          {complaints && <ul className="district-case__list">{districtComplaints.map(({ label }) => <li key={label}>{label}</li>)}</ul>}
          <button className="internship-primary" disabled={blocked || !heights || !complaints} onClick={() => setStage('compare')}>Сравнить варианты</button>
        </>}
        {stage === 'compare' && <>
          <h3 id="district-step">Выбрать место</h3>
          <div className="district-case__sites">{districtSites.map((option) =>
            <button key={option.id} disabled={blocked} aria-pressed={site?.id === option.id} onClick={() => selectSite(option)}>
              <strong>{option.label}</strong>
              <span><b>{option.coverage}%</b> покрытие · помехи {option.interference} · <b>{option.cost}</b> ед. затрат</span>
            </button>)}</div>
          <p className="district-case__callout" aria-live="polite">{site?.effect ?? 'Выбери площадку, чтобы увидеть прогноз на карте.'}</p>
          <button className="internship-primary" disabled={blocked || !site} onClick={() => setStage('explain')}>Обосновать выбор</button>
        </>}
        {stage === 'explain' && <>
          <h3 id="district-step">Объяснить решение</h3>
          <p>{site?.label}</p>
          <label>Кому поможет станция и какой компромисс ты учёл?
            <textarea disabled={blocked} value={note} maxLength={500} rows={4} onChange={(event) => setNote(event.target.value)} />
          </label>
          <button className="internship-primary" disabled={blocked || !note.trim()} onClick={() => setStage('feedback')}>Показать записку Андрею</button>
        </>}
        {stage === 'feedback' && <>
          <h3 id="district-step">Обсудить с Андреем</h3>
          <p>{site?.effect}</p>
          <div className="district-case__callout"><strong>Андрей</strong>
            <p>Кто ещё окажется в зоне покрытия? Что изменится, если поставить станцию ближе к школе?</p>
          </div>
          <blockquote>{note}</blockquote>
          <button disabled={blocked} onClick={() => setStage('compare')}>Пересмотреть вариант</button>
          <button className="internship-primary" disabled={blocked} onClick={onFinish}>Завершить задание</button>
        </>}
      </section>
    </section>
  )
}
