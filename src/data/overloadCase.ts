import type { OverloadChannel, OverloadLoads, OverloadReserve } from '../types/engine'

export const overloadReserves: readonly OverloadReserve[] = ['a', 'b', 'c']
export const overloadChannels: readonly OverloadChannel[] = ['main', ...overloadReserves]
export const overloadNames: Record<OverloadChannel, string> = {
  main: 'Основной', a: 'Резерв А', b: 'Резерв Б', c: 'Резерв В',
}
export const overloadCapacity: OverloadLoads = { main: 100, a: 50, b: 50, c: 100 }
export const overloadInitial: OverloadLoads = { main: 60, a: 10, b: 40, c: 85 }
export const overloadSpike: OverloadLoads = { ...overloadInitial, main: 100 }
export const overloadCritical = 60
export const overloadThreshold = 90

export const overloadEvents = [
  ['18:00–20:00', 'Вечерний пик использования', 'Обычный пик'],
  ['19:40–19:55', 'Городская онлайн-трансляция', 'Временный всплеск'],
  ['Весь день', 'Неисправность соседнего узла', 'Постоянная проблема'],
] as const

export const overloadIntro = 'Олег, очень важно — следи за графиком! Скоро вечерний пик, нагрузка вырастет. Компании теряют клиентов каждую минуту сбоев — иначе не будет у нас ни клиентов, ни пряников к чаю! Если основной канал перегрузится, сразу зови меня.'

export const overloadBriefing = [
  'Основной канал перегружен. Нужно перенести часть его нагрузки на резервные каналы.',
  'На вкладке «Мониторинг» четыре канала. Нажми на малый график, чтобы его увеличить. В таблице событий есть сведения о нагрузке.',
  'На вкладке «Управление» указаны ёмкость и нагрузка каналов. Рассчитай перенос так, чтобы каждый канал оказался ниже 90%.',
  'Выбери резерв, введи количество и примени распределение. Если резерв достигнет 90%, программа отклонит запрос. Тогда можно исправить число или выбрать другой канал.',
  'Связь банков и экстренных служб остаётся на основном канале. Переносим только доступную мультимедийную нагрузку. Теперь попробуй сам.',
] as const

export const overloadReview = 'Молодец, каналы снова в норме. На резерве Б часть трафика скоро уйдёт. Следи за нагрузкой дальше.'

export const overloadDebrief = 'Молодчик, я в тебя верил! Основной канал разгружен, резервы работают без перегрузки. Даже жаль, что ты не приедешь завтра — буду ждать тебя уже не в качестве стажёра!'
