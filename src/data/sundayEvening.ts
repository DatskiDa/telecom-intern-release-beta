import { endingSteps } from './internshipEnding'
import { heroName } from './heroIdentity'
import { phoneUnlockTiming } from './morningStory'

const mondayLobbySteps = ['mondayLobby', 'mondayGreeting', 'mondayTaskTeaser', 'mondayInviteToDesk', 'mondayDeskFade'] as const
export type MondayLobbyStep = typeof mondayLobbySteps[number]

export function isMondayLobbyStep(step: unknown): step is MondayLobbyStep {
  return mondayLobbySteps.some((candidate) => candidate === step)
}

export const mondayLobbyLines: Partial<Record<MondayLobbyStep, string>> = {
  mondayGreeting: 'Привет! Я Андрей, твой наставник на эти три дня.',
  mondayTaskTeaser: 'День сегодня спокойный, но одна важная задача для тебя уже нашлась.',
  mondayInviteToDesk: 'Пойдём к рабочему месту, всё покажу.',
}

const tuesdayLoungeSteps = ['tuesdayLoungeReveal', 'tuesdayLoungeGreeting', 'tuesdayLoungeRequest', 'tuesdayLoungeInvite', 'tuesdayLoungeFade'] as const
export type TuesdayLoungeStep = typeof tuesdayLoungeSteps[number]

export function isTuesdayLoungeStep(step: unknown): step is TuesdayLoungeStep {
  return tuesdayLoungeSteps.some((candidate) => candidate === step)
}

export const tuesdayLoungeLines: Partial<Record<TuesdayLoungeStep, string>> = {
  tuesdayLoungeGreeting: 'Привет, Олежа! Самостоятельных задач твоего уровня пока нет, но скучать не будем.',
  tuesdayLoungeRequest: 'Пойдём, покажу, как мы ищем обрывы на оптических кабелях.',
  tuesdayLoungeInvite: 'Только что пришло обращение — несколько домов остались без интернета.',
}

export const sundaySteps = [
  'sundayDeskIntro', 'sundayBedroom', 'sundayLocked', 'sundayUnlocking', 'sundayScanning', 'sundayUnlocked',
  'sundayHome', 'sundayMessenger', 'sundayMessage', 'sundayTyping', 'sundaySent',
  'sundayHomework', 'sundayBedFade', 'sundayNight', 'mondayWake', 'mondayUp', 'mondayReady', 'mondayOfficeArrival', 'mondayOfficeEntering', 'mondayOfficeSkip',
  'mondayOfficeEvening', 'mondayDadQuestion', 'mondayDadAnswer', 'mondayMemoryFade',
  'workTask', 'workWalkToDad', 'workGoHome', 'workHomeFade', 'workNight', 'workMorningTitle', 'workEnding', ...endingSteps,
  ...mondayLobbySteps, 'tuesdayTitle', 'tuesdayWalkToDad', 'tuesdayQuestion', 'tuesdayStoryStart', 'tuesdayMemory',
  ...tuesdayLoungeSteps, 'tuesdayAnswer', 'tuesdayGoHome', 'tuesdayHomeFade', 'wednesdayTitle', 'wednesdayQuestion', 'wednesdayAnswer', 'wednesdayMemory',
] as const

export type SundayStep = typeof sundaySteps[number]

export const firstBranchNextStep: Readonly<Partial<Record<SundayStep, SundayStep>>> = {
  mondayOfficeEntering: 'mondayLobby',
  mondayLobby: 'mondayGreeting',
  mondayGreeting: 'mondayTaskTeaser',
  mondayTaskTeaser: 'mondayInviteToDesk',
  mondayInviteToDesk: 'mondayDeskFade',
  mondayDeskFade: 'workTask',
  tuesdayTitle: 'tuesdayWalkToDad',
  tuesdayWalkToDad: 'tuesdayQuestion',
  tuesdayQuestion: 'tuesdayStoryStart',
  tuesdayStoryStart: 'tuesdayMemory',
  tuesdayMemory: 'workTask',
  tuesdayLoungeReveal: 'tuesdayLoungeGreeting',
  tuesdayLoungeGreeting: 'tuesdayLoungeRequest',
  tuesdayLoungeRequest: 'tuesdayLoungeInvite',
  tuesdayLoungeInvite: 'tuesdayLoungeFade',
  tuesdayLoungeFade: 'workTask',
  tuesdayAnswer: 'tuesdayGoHome',
  tuesdayGoHome: 'tuesdayHomeFade',
  tuesdayHomeFade: 'wednesdayTitle',
  wednesdayTitle: 'wednesdayQuestion',
  wednesdayQuestion: 'wednesdayAnswer',
  wednesdayAnswer: 'wednesdayMemory',
  wednesdayMemory: 'workTask',
}

export const workdayTitles: Partial<Record<SundayStep, string>> = {
  tuesdayTitle: '24 часа спустя',
  wednesdayTitle: 'Вечер среды',
}
export const tuesdayConversation = {
  tuesdayQuestion: { speaker: 'Папа', text: 'Ну как прошёл второй день?', highlight: 'второй' },
  tuesdayStoryStart: { speaker: heroName, text: 'Сегодня вообще необычная задача была…' },
  tuesdayAnswer: { speaker: heroName, text: 'Вот так день и пролетел — даже не заметил.' },
  tuesdayGoHome: { speaker: 'Папа', text: 'Здорово! Ну что, поехали домой.' },
} as const
export const wednesdayConversation = {
  wednesdayQuestion: { speaker: 'Бабушка', text: 'Олег, ну как день прошёл?' },
  wednesdayAnswer: { speaker: heroName, text: 'Да я думал, сегодня уже ничего не случится. А потом смотрю на экран…' },
} as const

export const internshipMorningGoal = 'Доберись до офиса'
export const sundayPhoneGoal = 'Узнай, кто тебе пишет'
export const sundayPhoneSteps: Partial<Record<SundayStep, string>> = {
  sundayBedroom: 'Возьми телефон',
  sundayLocked: 'Разблокируй телефон',
  sundayUnlocking: 'Разблокируй телефон',
  sundayScanning: 'Разблокируй телефон',
  sundayUnlocked: 'Открой мессенджер',
  sundayHome: 'Открой мессенджер',
  sundayMessenger: 'Открой чат Андрея',
  sundayMessage: 'Прочитай сообщение и ответь Андрею',
  sundayTyping: 'Отправь ответ',
  sundaySent: 'Закрой телефон',
}

export function isSundayStep(step: unknown): step is SundayStep {
  return sundaySteps.some((candidate) => candidate === step)
}

export const mondayDeskFadeDuration = 550
export const wednesdayMemoryFadeDuration = 650
export const tuesdayLoungeFadeDuration = 500
export const officeRideDuration = 3000
export const workHomeFadeDuration = 1100
export const workMorningTitleDuration = 2100

export const overloadMemoryFadeDuration = 3000

export const sundayTimings: Partial<Record<SundayStep, number>> = {
  mondayMemoryFade: 450,
  mondayDeskFade: mondayDeskFadeDuration,
  tuesdayTitle: 2100,
  tuesdayMemory: 450,
  tuesdayLoungeReveal: tuesdayLoungeFadeDuration,
  tuesdayLoungeFade: tuesdayLoungeFadeDuration,
  tuesdayHomeFade: workHomeFadeDuration,
  wednesdayTitle: 2100,
  wednesdayMemory: wednesdayMemoryFadeDuration,
  workHomeFade: workHomeFadeDuration,
  workMorningTitle: workMorningTitleDuration,
  mondayReady: officeRideDuration,
  mondayOfficeEntering: 450,
  mondayOfficeSkip: 3000,
  sundayDeskIntro: 5000,
  sundayBedFade: 650,
  sundayUnlocking: phoneUnlockTiming.contact,
  sundayScanning: phoneUnlockTiming.scan,
  sundayUnlocked: phoneUnlockTiming.confirm,
  sundayHomework: 2500,
}

export const sundayMessage = 'Привет! Я Андрей, буду твоим сопровождающим. Завтра, в понедельник, жду тебя в 09:00 у нас в офисе: ул. Новоштапельная, 4с2.'
export const sundayReply = 'Окей'

export const eveningRecount = {
  question: { speaker: 'Папа', text: 'Ну, рассказывай, что там было?' },
  answer: { speaker: heroName, text: 'Сейчас расскажу. Всё началось с задания…' },
} as const

export const workMorningTitles = { 2: 'Вторник. Утро', 3: 'Среда. Утро' } as const
