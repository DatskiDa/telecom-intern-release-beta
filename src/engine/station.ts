import profile from '../data/stationData.json'
export const p = profile
const { map: m, load: l } = p
export const names = {
  coverage: 'Антенна',
  power: 'Питание',
  connection: 'Соединение',
  configuration: 'Конфигурация',
}
export type Node = keyof typeof names
export const nodes = Object.keys(names) as Node[]
export function inside([x = 0, y = 0]: number[], angle: number, busy: boolean) {
  const dx = x - m.station[0]!,
    dy = m.station[1]! - y
  return (
    Math.hypot(dx, dy) <= m.radius &&
    Math.abs((Math.atan2(dx, dy) * 180) / Math.PI - angle) <=
      (busy ? m.busyHalfWidthDegrees : m.halfWidthDegrees)
  )
}
export const missing = (angle: number, busy: boolean) =>
  m.streets.filter((s) => s.points.some((pt) => !inside(pt, angle, busy))).map((s) => s.name)
export const clock = (t: number) =>
  [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':')
export const initial = {
  status: { power: 1, connection: 0, configuration: 0, coverage: 0 },
  channel: p.initialChannel,
  angle: m.initialHeading,
  coveragePreview: false,
  time: 0,
  run: 0,
  users: 0,
  running: false,
  passed: false,
  incident: false,
  seen: false,
  explained: false,
  reaction: 0,
  pending: null as Node | null,
  end: 0,
  line: 0,
  log: [] as string[],
  hint: 'Андрей. Посмотри на состояние каждого узла и выбери проверку.',
  result: '' as '' | 'success' | 'transfer',
}
export type Station = typeof initial
export const ready = (s: Station) => nodes.every((k) => s.status[k] === 1)
export const transfer = (s: Station) =>
  !s.pending &&
  !s.running &&
  !s.passed &&
  (s.incident || Object.values(s.status).includes(-1))
export const stability = (s: Station) => (s.incident ? 74 : 100 - Math.round(s.users / 250))
export type Action =
  | { tick: number }
  | { check: Node }
  | { channel: string }
  | { angle: number }
  | 'start'
  | 'stop'
  | 'success'
  | 'transfer'
  | 'next'
export function update(old: Station, a: Action): Station {
  if (old.result) return old
  if (old.line) return a === 'next' ? { ...old, line: old.line % 2 ? 0 : old.line + 1 } : old
  const s = { ...old, status: { ...old.status } }
  const log = (msg: string) => {
    s.hint = msg
    s.log = [...s.log, clock(s.time) + '  ' + msg]
  }
  if (typeof a === 'object' && 'tick' in a) {
    s.time += a.tick
    if (s.pending && s.time >= s.end) {
      const k = s.pending
      s.pending = null
      const ok = s.channel === p.projectChannel
      const lost = missing(s.angle, false)
      const incomplete = k === 'coverage' && s.status.connection !== 1
      if (k === 'coverage') s.coveragePreview = incomplete
      if (k === 'connection' && ok) s.coveragePreview = false
      const pass = k === 'power' || (k === 'coverage' ? !lost.length : ok)
      const repeat = s.status[k] === -1
      s.status[k] = incomplete ? 0 : pass ? 1 : -1
      log(
        names[k] +
          ' · ' +
          (incomplete
            ? 'Для замера сигнала проверь узел «Соединение» и повтори проверку антенны.'
            : pass
              ? 'Проверено'
              : k === 'coverage'
                ? 'Нет покрытия: ' + lost.join(', ')
                : k === 'connection'
                  ? 'Соединение не установлено. Сверь канал с проектом.'
                  : 'Канал отличается от проекта.'),
      )
      if (repeat && !pass) s.hint = 'Этот вариант не решил проблему. Сравни результаты в журнале.'
      if (!s.explained && s.status.connection === 1 && s.status.configuration === 1) {
        s.explained = true
        s.line = 6
        if (!ready(s)) s.hint = 'Проверь базовое покрытие в карточке антенны.'
      }
    }
    if (s.running) {
      s.run += a.tick
      if (s.incident) {
        s.reaction += a.tick
        return s
      }
      const count = Math.min(l.target, l.start + Math.floor(s.run / l.stepSeconds) * l.step)
      if (s.users < l.incident && count >= l.incident) {
        const lost = missing(s.angle, true)
        if (lost.length) {
          s.users = l.incident
          s.incident = true
          if (!s.seen) s.line = 8
          s.seen = true
          log('Слабый сигнал · ' + lost.join(', ') + '. Останови тест перед настройкой антенны.')
          return s
        }
        log('Контроль при ' + l.incident + ' · связь стабильна')
      }
      s.users = count
      if (s.run >= ((l.target - l.start) / l.step) * l.stepSeconds + l.holdSeconds) {
        s.running = false
        s.passed = true
        log('Нагрузка проверена')
      }
    }
    return s
  }
  if (s.pending) return old
  if (a === 'stop' && s.running) {
    s.running = false
    log(
      'Тест остановлен · ' +
        s.users +
        ' пользователей' +
        (s.incident ? ' · реакция ' + s.reaction.toFixed(1) + ' с' : ''),
    )
    return s
  }
  if (s.running) return old
  if ((a === 'success' && s.passed && ready(s)) || (a === 'transfer' && transfer(s)))
    return { ...s, result: a }
  if (s.passed) return old
  if (a === 'start' && ready(s)) {
    s.running = true
    s.incident = false
    s.users = l.start
    s.run = s.reaction = 0
    log('Начат тест нагрузки')
  } else if (typeof a === 'object') {
    if ('check' in a) {
      s.pending = a.check
      s.end = s.time + p.diagnosticSeconds[a.check]
      log(names[a.check] + ' · диагностика')
    } else if ('channel' in a && p.channels.includes(a.channel) && s.channel !== a.channel) {
      log('Канал · ' + s.channel + ' → ' + a.channel)
      s.channel = a.channel
      s.status.connection = s.status.configuration = s.status.coverage = 0
      s.coveragePreview = false
      s.users = s.run = 0
    } else if (
      'angle' in a &&
      s.seen &&
      a.angle !== s.angle &&
      Number.isInteger(a.angle) &&
      Math.abs(a.angle) <= m.headingRange[1]!
    ) {
      log('Антенна · ' + s.angle + '° → ' + a.angle + '°. Проверь покрытие.')
      s.angle = a.angle
      s.status.coverage = 0
      s.coveragePreview = false
      s.users = s.run = 0
    } else return old
  } else return old
  return s
}
