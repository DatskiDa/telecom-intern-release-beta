import { heroName } from './heroIdentity'
export const meetingQuestions = [
  { id: 'work', text: 'Какая работа тебе больше нравится?', options: ['Работа в офисе', 'Выездные работы'] },
  { id: 'interest', text: 'Что тебе интереснее?', options: ['Креативные задачи', 'Работа с техникой'] },
  { id: 'pace', text: 'Что тебе ближе?', options: ['Адреналин', 'Спокойные занятия'] },
] as const

export const meetingContact = { name: heroName, messenger: '@w0rkF0rever' }
