import type { RoomId } from '../types/engine'

export const roomHeaders: Readonly<Record<RoomId, string>> = {
  dinner: 'Комната 1 — Семейный ужин',
  hallway: 'Комната 2 — Коридор',
  bedroom: 'Комната 3 — Спальня',
}

export const bedtimeObjectives = {
  goal: 'Подготовься ко сну',
  goToBedroom: 'Иди в спальню',
  turnOffLights: 'Выключи обе лампы',
  sleep: 'Ложись спать',
} as const
