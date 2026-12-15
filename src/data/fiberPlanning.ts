export type PlanningPoint = { x: number; y: number }
export type PlanningMapNode = PlanningPoint & {
  id: string
  kind: 'main' | 'house' | 'junction'
  label: string
  ports?: number
  initiallyConnected?: boolean
}
export type PlanningRect = { x: number; y: number; width: number; height: number }

export const planningMap = {
  width: 180,
  height: 80,
  grid: 2,
  roads: [
    [{ x: 0, y: 40 }, { x: 22, y: 40 }, { x: 44, y: 28 }, { x: 70, y: 28 }, { x: 91, y: 39 }, { x: 119, y: 39 }, { x: 146, y: 40 }, { x: 180, y: 40 }],
    [{ x: 44, y: 28 }, { x: 44, y: 10 }],
    [{ x: 70, y: 28 }, { x: 70, y: 61 }, { x: 88, y: 70 }],
    [{ x: 119, y: 39 }, { x: 120, y: 16 }],
    [{ x: 146, y: 40 }, { x: 150, y: 64 }],
    [{ x: 0, y: 69 }, { x: 26, y: 69 }, { x: 47, y: 59 }, { x: 70, y: 61 }],
  ] satisfies PlanningPoint[][],
  water: [
    [{ x: 88, y: 45 }, { x: 97, y: 41 }, { x: 109, y: 41 }, { x: 118, y: 45 }, { x: 114, y: 53 }, { x: 105, y: 57 }, { x: 94, y: 54 }],
    [{ x: 22, y: 5 }, { x: 30, y: 4 }, { x: 34, y: 8 }, { x: 32, y: 12 }, { x: 24, y: 13 }],
  ] satisfies PlanningPoint[][],
  buildings: [
    { x: 49, y: 13, width: 15, height: 10 },
    { x: 48, y: 42, width: 13, height: 11 },
    { x: 119, y: 6, width: 15, height: 8 },
    { x: 140, y: 51, width: 14, height: 12 },
    { x: 163, y: 18, width: 12, height: 10 },
  ] satisfies PlanningRect[],
  nodes: [
    { id: 'main-west', kind: 'main', label: 'Магистраль · запад', x: 20, y: 40, ports: 10 },
    { id: 'main-north', kind: 'main', label: 'Магистраль · север', x: 70, y: 28, ports: 10 },
    { id: 'main-east', kind: 'main', label: 'Магистраль · восток', x: 146, y: 40, ports: 10 },
    { id: 'junction-west', kind: 'junction', label: 'Развилка · запад', x: 44, y: 28 },
    { id: 'junction-center', kind: 'junction', label: 'Развилка · центр', x: 91, y: 39 },
    { id: 'junction-east', kind: 'junction', label: 'Развилка · восток', x: 119, y: 39 },
    { id: 'old-1', kind: 'house', label: 'Существующий дом 1', x: 43, y: 34, ports: 1, initiallyConnected: true },
    { id: 'old-2', kind: 'house', label: 'Существующий дом 2', x: 57, y: 58, ports: 1, initiallyConnected: true },
    { id: 'old-3', kind: 'house', label: 'Существующий дом 3', x: 69, y: 64, ports: 1, initiallyConnected: true },
    { id: 'new-1', kind: 'house', label: 'Дом 1', x: 54, y: 8, ports: 1 },
    { id: 'new-2', kind: 'house', label: 'Дом 2', x: 82, y: 20, ports: 1 },
    { id: 'new-3', kind: 'house', label: 'Дом 3', x: 85, y: 65, ports: 1 },
    { id: 'new-4', kind: 'house', label: 'Дом 4', x: 129, y: 21, ports: 1 },
    { id: 'new-5', kind: 'house', label: 'Дом 5', x: 153, y: 39, ports: 1 },
    { id: 'new-6', kind: 'house', label: 'Дом 6', x: 127, y: 65, ports: 1 },
  ] satisfies PlanningMapNode[],
}

export const planningRules = {
  terminalPrice: 4_000,
  terminalPorts: 2,
  switchPrice: 5_000,
  switchPorts: 3,
  cablePricePerMeter: 120,
  maxCableLength: 60,
  grid: planningMap.grid,
  budgets: { first: 50_000, second: 65_000 },
  initialTerminalId: 'old-terminal',
  initialSwitchIds: ['old-switch-a', 'old-switch-b'] as const,
  initialCableIds: ['old-line-1', 'old-line-2', 'old-line-3', 'old-line-4', 'old-line-5'] as const,
}

export const planningBriefing = [
  ['Андрей', 'Привет, Олег. Как настроение в первый день?'],
  ['Олег', 'Если честно, немного страшно. Вдруг я ничего не пойму?'],
  ['Андрей', 'В первый день никто не обязан всё понимать. Твоя задача — наблюдать, задавать вопросы и не бояться признаться, если что-то непонятно.'],
  ['Олег', 'Тогда вопросов у меня уже много.'],
  ['Андрей', 'Отлично. Значит, день будет полезным.'],
  ['Андрей', 'Сегодня нужно подключить три дома к существующей оптоволоконной сети. У нас есть ограничения по бюджету и длине каждого кабеля.'],
  ['Андрей', 'Изучи карту, размещай оборудование на суше и соединяй объекты кабелем. Потом запусти проверку проекта.'],
] as const

export const planningCorrection = 'Проверь ошибки в проекте и перестрой нужные участки. Изменения можно отменить.'

export const planningExtension = [
  ['Андрей', 'Три новых дома уже подключены. Появилась ещё одна заявка: нужно подключить следующие три дома.'],
  ['Андрей', 'Существующую сеть и первый этап сохраняем. Общий бюджет расширенного проекта теперь 65 000 рублей. Можно продать оборудование и отдельные кабели, если они больше не нужны.'],
] as const

export const planningDebrief = [
  ['Олег', 'Проверка пройдена. Все девять домов подключены.'],
  ['Андрей', 'Отлично. Ты сегодня спроектировал подключение, даже звучит круто! Увидимся завтра, найду тебе чего-нибудь посложнее.'],
] as const
