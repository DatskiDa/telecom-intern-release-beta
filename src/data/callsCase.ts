import type { CallsCommand, CenterVisit, MeetingAnswers } from '../types/engine'
import { branchCases } from './internshipStory'

export const callsRoutes = ['А', 'Б', 'В', 'Г', 'Д', 'Е'] as const
export const callsLines = {
  А: { load: 20, limit: 50 },
  Б: { load: 30, limit: 30 },
  В: null,
  Г: { load: 10, limit: 30 },
  Д: { load: 40, limit: 40 },
  Е: { load: 15, limit: 40 },
} as const
export const callsInitialQueue = 60

export const callsCommands: Record<CallsCommand, string> = {
  ПРОВЕРИТЬ: 'Сообщает, работает ли линия',
  НАГРУЗКА: 'Показывает, сколько уже занято',
  ПРЕДЕЛ: 'Показывает максимальную ёмкость',
  ДОБАВИТЬ: 'Переводит указанное количество из общей очереди на выбранную линию',
  УБРАТЬ: 'Возвращает в очередь часть нагрузки, которую ты сам добавил',
}
export const callsInstruction = {
  goal: 'Основная линия повреждена. Переведи оставшуюся нагрузку на исправные запасные пути. Выбирай линии на карте, проверяй их состояние и сравнивай нагрузку с пределом. Команда ПРОВЕРИТЬ показывает состояние линии. Команды НАГРУЗКА и ПРЕДЕЛ дают числа для расчёта свободной ёмкости. Когда распределишь всё, нажми «Проверить звонки».',
  controls: 'Нажми на линию, чтобы открыть терминал. Перетащи команду в нижнюю строку или нажми на неё. Если нужно, введи число. Нажми «Выполнить». Кнопка «Назад к карте» закроет терминал.',
}
export const callsBriefing = [
  'Полетела основная линия, районы жалуются. Нужно распределить нагрузку, пока её чинят!',
  'Не бойся ошибиться — проверим, что изменится. В нашей работе важно не только выбрать вариант, но и понять его последствия.',
  'На карте выбирай резервы, проверяй их состояние и сравнивай текущую нагрузку с пределом. Один путь не обязан принимать всё — суммируй свободную ёмкость.',
  'Когда распределишь всю очередь, нажми «Проверить звонки». А я пока налью кофе!',
] as const

export const callsDebrief = 'В сетевой работе решение опирается на диагностику и расчёты — ошибка в цифрах может перегрузить путь. Но ты справился отлично! Отличный напарник, увидимся завтра!'

export const callsTimings = {
  arrival: 550, office: 2000, dark: 1000, monitor: 500, zoom: 1000,
  success: 1500, pullback: 650, exit: 650,
} as const

export function isFirstBranch(answers: MeetingAnswers | undefined) {
  return answers?.work !== undefined && answers.interest !== undefined && answers.pace !== undefined
}

export function usesFirstBranchChronology(visit: CenterVisit | null | undefined) {
  return visit?.developerWorkCase === undefined && isFirstBranch(visit?.meetingAnswers)
}

export function workCase(answers: MeetingAnswers | undefined, day: 1 | 2 | 3) {
  if (!isFirstBranch(answers) || !answers) return undefined
  const branchIndex = (answers.work ?? 0) * 4 + (answers.interest ?? 0) * 2 + (answers.pace ?? 0)
  return branchCases[branchIndex]?.[day - 1]
}

export function currentWorkCase(visit: CenterVisit | null | undefined) {
  return visit?.developerWorkCase ?? workCase(visit?.meetingAnswers, visit?.workDay ?? 1)
}
