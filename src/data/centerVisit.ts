import { heroName } from './heroIdentity'
export const officeNumbers = [101, 102, 103, 104, 105, 106] as const
export const meetingOffice = 104

// Centers of the six plates in the supplied corridor panorama.
export const officePositions = [40.1, 50.85, 61.65, 72.4, 83.1, 93.8] as const
export const receptionX = 26
export const centerEntranceX = 73.5

export const centerVisitGoal = 'Посети встречу с инженерами'

export const receptionDialogue = [
  { speaker: heroName, text: 'Здравствуйте! Я на открытую встречу с телеком-инженерами.' },
  { speaker: 'Сотрудница стойки', text: 'Здравствуйте! Вам в 104-й кабинет, проходите прямо по коридору.' },
] as const

export const receptionReminder = { speaker: 'Сотрудница стойки', text: 'Вам в кабинет 104.' }
