import { isSundayStep } from './sundayEvening'
import type { MeetingStep } from '../types/engine'

export const meetingLines = [
  { slide: 0, text: 'На следующей неделе у нас пройдёт бесплатная учебная стажировка по работе телеком-инженера.' },
  { slide: 0, text: 'С понедельника по среду вы попробуете решать учебные задачи вместе с сопровождающим.' },
  { slide: 1, text: 'Он объяснит, что нужно делать, поможет разобраться и ответит на ваши вопросы.' },
  { slide: 1, text: 'В воскресенье вечером ваш сопровождающий напишет вам и сообщит, где и во сколько встретиться в понедельник.' },
  { slide: 2, text: 'Сейчас мы раздадим бланки, которые нужно заполнить для участия.' },
] as const

export const meetingSlides = [
  {
    title: 'Бесплатная стажировка',
    points: ['Вс, вечер — сообщение от сопровождающего', 'Пн–Ср — учебные кейсы из работы инженера'],
  },
  {
    title: 'Ваш сопровождающий',
    points: ['Поможет разобраться с заданиями', 'Напишет в воскресенье вечером', 'Сообщит место и время встречи'],
  },
  { title: 'Заполните бланк', points: [] },
] as const

export function restoreMeetingStep(value: unknown): MeetingStep {
  if (value === 'auditorium' || value === 'form' || value === 'sundayTitle' || isSundayStep(value)) return value
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < meetingLines.length) return value
  return 'title'
}
