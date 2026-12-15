export type Incident = 'A' | 'B'

export const districts = [
  { name: 'Северный', users: 900, services: 'Интернет' },
  { name: 'Восточный', users: 800, services: 'Интернет' },
  { name: 'Речной', users: 700, services: 'Интернет и телефония' },
]

export const scopes = [
  'Сбой в одном районе',
  'Сбой затронул три района, остальная сеть доступна',
  'Сбой затронул всю сеть',
]

export const routes = {
  A: { available: true, forecast: 78, coverage: ['Северный', 'Восточный', 'Речной'] },
  B: { available: true, forecast: 62, coverage: ['Северный', 'Восточный'] },
}
export const limit = 85

export function observations(incident: Incident, scope: string) {
  const route = routes[incident]
  return {
    node: '09:42 · Потеря связи с центральным узлом ЦУ-01',
    neighbors: 'Соседние узлы отвечают. Остальные районы работают.',
    control: 'Канал удалённого управления ЦУ-01 недоступен.',
    power: incident === 'B' ? 'Перед потерей телеметрии зафиксирован сигнал аварии питания' : 'Текущих данных о питании нет.',
    archive: 'Прежний маршрут: Северный → ЦУ-01 → ЦУ-03',
    route: 'Резерв ЦУ-02 и ЦУ-03 · ' + route.coverage.join(', ') + '. Прогноз ' + route.forecast + '%.',
    initial: 'Без связи 2 400 пользователей. Северный и Восточный — интернет, Речной — интернет и телефония.',
    result: incident === 'A'
      ? 'Все сервисы восстановлены. Без связи 0 пользователей. Резерв 78%.'
      : 'Северный и Восточный восстановлены. Речной — отсутствуют интернет и телефония у 700 пользователей. Резерв 62%.',
    scope,
  }
}

export type Fact = keyof ReturnType<typeof observations>

export function reportErrors(selected: Fact[], scope: string, switched: boolean) {
  const errors: Partial<Record<Fact, string>> = {}
  if (!selected.includes('scope')) errors.scope = 'Выберите оценку масштаба.'
  else if (scope !== scopes[1]) errors.scope = 'Сверьте отключённые районы с доступностью соседних узлов.'
  if (!selected.includes('node')) errors.node = 'Укажите узел и время начала аварии.'
  if (!selected.includes('control')) errors.control = 'Выберите сведения о канале управления.'
  if (!selected.includes('power')) errors.power = 'Добавьте последний сигнал питания.'
  if (selected.includes('archive')) errors.archive = 'Уберите архивный маршрут из заявки. Архивный маршрут не описывает текущее состояние сети.'
  if (switched) {
    if (selected.includes('initial')) errors.initial = 'Замер устарел. Уберите данные до переключения.'
    if (!selected.includes('result')) errors.result = 'Запустите проверку после переключения и добавьте её результат.'
  } else if (!selected.includes('initial')) {
    errors.initial = 'Добавьте замер по всем трём районам из схемы сети.'
  }
  return errors
}
