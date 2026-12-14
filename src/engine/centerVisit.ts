import { centerEntranceX, meetingOffice, officeNumbers, officePositions, receptionX } from '../data/centerVisit'
import { centerHallFloor, centerParkingFloor } from '../data/rooms'
import type { CenterVisit } from '../types/engine'

export const centerSpawn = {
  parking: { playerX: 17, playerY: 16 },
  hall: { playerX: 10, playerY: 13 },
}

export function centerFloor(stage: CenterVisit['stage'] | undefined) {
  if (stage === 'parking') return centerParkingFloor
  if (stage === 'hall') return centerHallFloor
}

export function centerInteraction(visit: CenterVisit, x: number, y: number) {
  if (visit.stage === 'parking' && Math.abs(x - centerEntranceX) <= 6 && y >= 15) {
    return { kind: 'entrance', label: 'Войти в центр' } as const
  }
  if (visit.stage !== 'hall' || visit.receptionLine !== null) return
  if (Math.abs(x - receptionX) <= 7 && y >= 8 && y <= 26) {
    return { kind: 'reception', label: visit.knowsOffice ? 'Уточнить номер кабинета' : 'Поговорить у стойки' } as const
  }
  if (y < 26) return
  const index = officePositions.findIndex((position) => Math.abs(x - position) <= 1.8)
  const office = officeNumbers[index]
  if (office !== undefined) {
    return { kind: 'office', office, label: `Кабинет ${office}`, open: office === meetingOffice && visit.knowsOffice } as const
  }
}
