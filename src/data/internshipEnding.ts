import { heroName } from './heroIdentity'

export const endingSteps = ['workFarewell', 'workExitOffice', 'workFinalAnimation', 'workFinalLine', 'workFinalFade', 'workCompleted'] as const
export type EndingStep = typeof endingSteps[number]

export function isEndingStep(step: unknown): step is EndingStep {
  return endingSteps.some((candidate) => candidate === step)
}

export const farewellBeats = [
  { speaker: 'Андрей', text: 'Спасибо, за эти яркие дни. Ты большой молодец. Сегодня ты не просто выполнил задание — ты разобрался, что происходит, и довёл дело до результата. Сам.' },
  { speaker: heroName, text: 'Сначала я боялся, что не справлюсь. А оказалось, что можно не знать ответ сразу — главное, понять, что проверить.' },
  { speaker: 'Андрей', text: 'Именно. Инженер не обязан угадывать. Он задаёт вопросы, изучает данные и проверяет решение.' },
  null,
  { speaker: heroName, text: 'Я всё ещё не решил, кем хочу стать. Но теперь хотя бы понимаю, что такая работа — не просто сложные слова в вакансии.' },
  { speaker: 'Андрей', text: 'И не нужно решать прямо сейчас. Ты еще молодой, попробовал, увидел работу изнутри и понял, что тебе интересно. Это уже хороший шаг.' },
  { speaker: heroName, text: 'Спасибо, до свидания!' },
] as const

export const finalLine = 'Будущее не всегда открывается сразу. Иногда достаточно сделать первый шаг — и незнакомая дорога начинает складываться в путь.'
export const endingTiming = {
  officeEntry: 650, silence: 1000, officeExit: 1800, signal: 800, waves: 2800,
  district: 5800, glow: 6800, road: 9500, finalLine: 10000, fade: 1200,
} as const

// Start and end coordinates share the same 960 × 480 frame.
export const districtLinks = [
  { from: [186, 295], to: [424, 237], roadFrom: [233, 480], roadTo: [471, 197] },
  { from: [303, 358], to: [424, 237], roadFrom: [365, 480], roadTo: [477, 197] },
  { from: [424, 237], to: [699, 279], roadFrom: [535, 480], roadTo: [483, 197] },
  { from: [699, 279], to: [799, 347], roadFrom: [667, 480], roadTo: [489, 197] },
] as const
