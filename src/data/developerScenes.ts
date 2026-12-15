import { branchCases, firstBranchCases } from './internshipStory'
import type { MorningBeat } from '../components/MorningIntro'
import type { CenterVisit, MeetingAnswers, MeetingStep, RoomId } from '../types/engine'

type SceneTarget =
  | { kind: 'dialog'; node: string; room: RoomId }
  | { kind: 'room'; room: RoomId; x: number }
  | { kind: 'morning'; beat: MorningBeat; afterSchool?: true }
  | { kind: 'center'; stage: CenterVisit['stage'] }
  | { kind: 'branch'; answers: Required<MeetingAnswers> }
  | { kind: 'meeting'; step: MeetingStep; day?: 1 | 2 | 3; incident?: 'A' | 'B'; workCase?: CenterVisit['developerWorkCase'] }

const workdays = [1, 2, 3] as const
const workdayNames = { 1: 'Понедельник', 2: 'Вторник', 3: 'Среда' } as const
const workCaseLabels = {
  2: 'Кейс 2 · Восстановление мобильных звонков',
  5: 'Кейс 5 · Поиск повреждения оптоволокна',
  7: 'Кейс 7 · Устранение перегрузки канала',
} as const

const mondayScenes = [
  ['Пробуждение', 'mondayWake'],
  ['Сборы', 'mondayUp'],
  ['Поездка в офис', 'mondayReady'],
  ['Главный офис утром', 'mondayOfficeArrival'],
  ['Подход к Андрею', 'mondayLobby'],
  ['Встреча с Андреем', 'mondayGreeting'],
] as const

const workdayScenes = {
  1: mondayScenes,
  2: [
    ['24 часа спустя', 'tuesdayTitle'],
    ['Подход к папе у офиса', 'tuesdayWalkToDad'],
    ['Вопрос папы у офиса', 'tuesdayQuestion'],
    ['Разговор с Андреем в лаундж-зоне', 'tuesdayLoungeReveal'],
  ],
  3: [
    ['Вечер среды', 'wednesdayTitle'],
    ['Разговор за ужином', 'wednesdayQuestion'],
  ],
} as const

export const developerSceneGroups: ReadonlyArray<{
  label: string
  scenes: ReadonlyArray<{ label: string; target: SceneTarget }>
}> = [
  {
    label: 'Часть 1 · Семейный ужин',
    scenes: [
      { label: 'Начало ужина', target: { kind: 'dialog', node: 'dinner-1', room: 'dinner' } },
      { label: 'Выбор ответа за столом', target: { kind: 'dialog', node: 'dinner-12', room: 'dinner' } },
      { label: 'После ужина', target: { kind: 'room', room: 'dinner', x: 60 } },
      { label: 'Коридор', target: { kind: 'room', room: 'hallway', x: 50 } },
      { label: 'Спальня', target: { kind: 'room', room: 'bedroom', x: 12 } },
    ],
  },
  {
    label: 'Часть 2 · Утро у вышки',
    scenes: [
      { label: 'Перемотка ночи', target: { kind: 'morning', beat: 'overnight' } },
      { label: 'Пробуждение после перемотки', target: { kind: 'morning', beat: 'bedroom' } },
      { label: 'Выход из спальни', target: { kind: 'morning', beat: 'bedroomWalk' } },
      { label: 'Ванная', target: { kind: 'morning', beat: 'bathroom' } },
      { label: 'Чистка зубов', target: { kind: 'morning', beat: 'brush' } },
      { label: 'Куртка и рюкзак', target: { kind: 'morning', beat: 'hallway' } },
      { label: 'Лестница', target: { kind: 'morning', beat: 'stairUpper' } },
      { label: 'Двор', target: { kind: 'morning', beat: 'courtyard' } },
      { label: 'Светофор', target: { kind: 'morning', beat: 'wait' } },
      { label: 'Разблокировка телефона', target: { kind: 'morning', beat: 'locked' } },
      { label: 'Камера телефона', target: { kind: 'morning', beat: 'aim' } },
      { label: 'Поиск по снимку', target: { kind: 'morning', beat: 'photo' } },
      { label: 'Поиск вакансий на hh.ru', target: { kind: 'morning', beat: 'vacancySearch' } },
      { label: 'Список вакансий', target: { kind: 'morning', beat: 'vacancies' } },
      { label: 'Отправка фото в городской чат', target: { kind: 'morning', beat: 'chat' } },
    ],
  },
  {
    label: 'Часть 3 · Школа и возвращение домой',
    scenes: [
      { label: 'Вход в школу', target: { kind: 'morning', beat: 'school' } },
      { label: 'Перемотка уроков', target: { kind: 'morning', beat: 'schoolLessons' } },
      { label: 'Уведомление после школы', target: { kind: 'morning', beat: 'schoolNotification' } },
      { label: 'Ответ Андрея в городском чате', target: { kind: 'morning', beat: 'schoolReply', afterSchool: true } },
      { label: 'Страница встречи', target: { kind: 'morning', beat: 'companyPage', afterSchool: true } },
      { label: 'Отправка ссылки папе', target: { kind: 'morning', beat: 'dadDraft', afterSchool: true } },
      { label: 'Ответ папы в мессенджере', target: { kind: 'morning', beat: 'dadReply', afterSchool: true } },
      { label: 'Обратная дорога от школы', target: { kind: 'morning', beat: 'schoolReturn' } },
      { label: 'Светофор по дороге домой', target: { kind: 'morning', beat: 'streetReturn' } },
      { label: 'Двор после школы', target: { kind: 'morning', beat: 'courtyardHome' } },
      { label: 'Подъезд по дороге домой', target: { kind: 'morning', beat: 'stairwellHome' } },
      { label: 'Приход домой', target: { kind: 'morning', beat: 'hallwayHome' } },
      { label: 'Разговор с папой', target: { kind: 'morning', beat: 'dadConversation' } },
    ],
  },
  {
    label: 'Часть 4 · Поездка в центр',
    scenes: [
      { label: 'На выходных. Утро', target: { kind: 'center', stage: 'weekend' } },
      { label: 'Поездка в центр', target: { kind: 'center', stage: 'drive' } },
      { label: 'Парковка у центра', target: { kind: 'center', stage: 'parking' } },
      { label: 'Стойка и кабинеты 101–106', target: { kind: 'center', stage: 'hall' } },
      { label: 'Кабинет 104', target: { kind: 'center', stage: 'meeting' } },
    ],
  },
  {
    label: 'Часть 5 · Встреча и воскресенье',
    scenes: [
      { label: 'Общий кадр аудитории', target: { kind: 'meeting', step: 'auditorium' } },
      { label: 'Первый слайд', target: { kind: 'meeting', step: 0 } },
      { label: 'Второй слайд', target: { kind: 'meeting', step: 2 } },
      { label: 'Третий слайд', target: { kind: 'meeting', step: 4 } },
      { label: 'Бланк стажёра', target: { kind: 'meeting', step: 'form' } },
      { label: 'Вечер воскресенья', target: { kind: 'meeting', step: 'sundayTitle' } },
      { label: 'Домашка за столом', target: { kind: 'meeting', step: 'sundayDeskIntro' } },
      { label: 'Вибрация телефона', target: { kind: 'meeting', step: 'sundayBedroom' } },
      { label: 'Сообщение Андрея', target: { kind: 'meeting', step: 'sundayMessage' } },
      { label: 'Ночная перемотка', target: { kind: 'meeting', step: 'sundayNight' } },
    ],
  },
  ...workdays.map((day): (typeof developerSceneGroups)[number] => ({
    label: workdayNames[day],
    scenes: [
      ...workdayScenes[day].map(([label, step]) => ({ label, target: { kind: 'meeting' as const, step, day } })),
      { label: workCaseLabels[firstBranchCases[day - 1]!], target: { kind: 'meeting', step: 'workTask', day } },
      ...(day === 2 ? [
        { label: 'Олег заканчивает рассказ', target: { kind: 'meeting' as const, step: 'tuesdayAnswer' as const, day } },
      ] : []),
      ...(day === 3 ? [
        { label: 'Подход к папе после прощания', target: { kind: 'meeting' as const, step: 'workWalkToDad' as const, day } },
        { label: 'Ну, поехали домой', target: { kind: 'meeting' as const, step: 'workGoHome' as const, day } },
        { label: 'Прощание у стойки', target: { kind: 'meeting' as const, step: 'workFarewell' as const, day } },
        { label: 'Финальная заставка', target: { kind: 'meeting' as const, step: 'workFinalAnimation' as const, day } },
        { label: 'Финальная фраза', target: { kind: 'meeting' as const, step: 'workFinalLine' as const, day } },
      ] : []),
    ],
  })),
  {
    label: 'Сюжетные ветки',
    scenes: branchCases.map((cases, index) => ({
      label: `Ветка ${index + 1} · Кейсы ${cases.join(' → ')}`,
      target: {
        kind: 'branch',
        answers: { work: index < 4 ? 0 : 1, interest: (index & 2) === 0 ? 0 : 1, pace: index % 2 === 0 ? 0 : 1 },
      },
    })),
  },
  {
    label: 'Тестовые запуски кейсов',
    scenes: [
      { label: 'Кейс 2 · Восстановление мобильных звонков', target: { kind: 'meeting', step: 'workTask', day: 1, workCase: 2 } },
      { label: 'Кейс 4 · Настройка DHCP', target: { kind: 'meeting', step: 'workTask', day: 2, workCase: 4 } },
      { label: 'Кейс 5 · Поиск повреждения оптоволокна', target: { kind: 'meeting', step: 'workTask', day: 2, workCase: 5 } },
      { label: 'Кейс 6 · Отказ центрального узла (Инцидент А)', target: { kind: 'meeting', step: 'workTask', workCase: 6, incident: 'A' } },
      { label: 'Кейс 6 · Отказ центрального узла (Инцидент Б)', target: { kind: 'meeting', step: 'workTask', workCase: 6, incident: 'B' } },
      { label: 'Кейс 7 · Устранение перегрузки канала', target: { kind: 'meeting', step: 'workTask', day: 3, workCase: 7 } },
      { label: 'Кейс 8 · Очистка оптических коннекторов', target: { kind: 'meeting', step: 'workTask', workCase: 8 } },
      { label: 'Кейс 10 · Подключение новых домов', target: { kind: 'meeting', step: 'workTask', day: 1, workCase: 10 } },
    ],
  },
]

export type DeveloperScene = SceneTarget
export const developerPhoto = { x: 0.7765, y: 0.28 }
