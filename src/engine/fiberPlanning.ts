import { planningMap, planningRules } from '../data/fiberPlanning'
import type { PlanningMapNode, PlanningPoint } from '../data/fiberPlanning'

export type PlanningStage = 1 | 2
export type PlanningEquipmentKind = 'terminal' | 'switch'
export type PlanningObjectKind = PlanningMapNode['kind'] | PlanningEquipmentKind
export type PlanningObject = PlanningPoint & {
  id: string
  kind: PlanningObjectKind
  label: string
  ports: number
  initial: boolean
}
export type PlanningCable = {
  id: string
  from: string
  to: string
  points: PlanningPoint[]
  length: number
  initial: boolean
}
export type PlanningProject = {
  stage: PlanningStage
  budget: number
  objects: PlanningObject[]
  cables: PlanningCable[]
  ledger: number
  revision: number
}
export type PlanningActionResult = { project: PlanningProject; error?: string }
export type PlanningStats = {
  budget: number
  spent: number
  remaining: number
  totalLength: number
  connectedHomes: string[]
  requiredHomes: string[]
  missingHomes: string[]
  violations: string[]
  passed: boolean
  portUsage: Record<string, { used: number; ports: number }>
}
export type RouteValidation = { valid: boolean; length: number; reason?: string }

const EPSILON = 1e-7
const oldHomeIds = ['old-1', 'old-2', 'old-3'] as const
const allNewHomeIds = ['new-1', 'new-2', 'new-3', 'new-4', 'new-5', 'new-6'] as const
const initialEquipment: PlanningObject[] = [
  { id: 'old-terminal', kind: 'terminal', label: 'Действующий терминал', x: 20, y: 40, ports: planningRules.terminalPorts, initial: true },
  { id: 'old-switch-a', kind: 'switch', label: 'Действующий коммутатор', x: 32, y: 40, ports: planningRules.switchPorts, initial: true },
  { id: 'old-switch-b', kind: 'switch', label: 'Действующий коммутатор', x: 44, y: 58, ports: planningRules.switchPorts, initial: true },
]

function nodeAsObject(node: PlanningMapNode): PlanningObject {
  return {
    id: node.id,
    kind: node.kind,
    label: node.label,
    x: node.x,
    y: node.y,
    ports: node.ports ?? 0,
    initial: node.initiallyConnected ?? false,
  }
}

function pointFor(project: PlanningProject, id: string) {
  const object = project.objects.find((item) => item.id === id)
  return object ? { x: object.x, y: object.y } : undefined
}

function distance(a: PlanningPoint, b: PlanningPoint) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function pathLength(points: readonly PlanningPoint[]) {
  return points.slice(1).reduce((sum, point, index) => sum + distance(points[index]!, point), 0)
}

export function snapPlanningPoint(point: PlanningPoint): PlanningPoint {
  const grid = planningRules.grid
  return {
    x: Math.round(point.x / grid) * grid,
    y: Math.round(point.y / grid) * grid,
  }
}

function pointInPolygon(point: PlanningPoint, polygon: readonly PlanningPoint[]) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!
    const b = polygon[j]!
    const crosses = (a.y > point.y) !== (b.y > point.y)
      && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    if (crosses) inside = !inside
  }
  return inside
}

function orientation(a: PlanningPoint, b: PlanningPoint, c: PlanningPoint) {
  const value = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y)
  return Math.abs(value) < EPSILON ? 0 : value > 0 ? 1 : 2
}

function onSegment(a: PlanningPoint, b: PlanningPoint, p: PlanningPoint) {
  return p.x <= Math.max(a.x, b.x) + EPSILON && p.x + EPSILON >= Math.min(a.x, b.x)
    && p.y <= Math.max(a.y, b.y) + EPSILON && p.y + EPSILON >= Math.min(a.y, b.y)
}

function segmentsIntersect(a: PlanningPoint, b: PlanningPoint, c: PlanningPoint, d: PlanningPoint) {
  const o1 = orientation(a, b, c)
  const o2 = orientation(a, b, d)
  const o3 = orientation(c, d, a)
  const o4 = orientation(c, d, b)
  if (o1 !== o2 && o3 !== o4) return true
  return (o1 === 0 && onSegment(a, b, c)) || (o2 === 0 && onSegment(a, b, d))
    || (o3 === 0 && onSegment(c, d, a)) || (o4 === 0 && onSegment(c, d, b))
}

function segmentHitsPolygon(a: PlanningPoint, b: PlanningPoint, polygon: readonly PlanningPoint[]) {
  if (pointInPolygon(a, polygon) || pointInPolygon(b, polygon)) return true
  return polygon.some((point, index) => segmentsIntersect(a, b, point, polygon[(index + 1) % polygon.length]!))
}

function pointInRect(point: PlanningPoint, rect: { x: number; y: number; width: number; height: number }) {
  return point.x > rect.x && point.x < rect.x + rect.width && point.y > rect.y && point.y < rect.y + rect.height
}

function segmentHitsRect(a: PlanningPoint, b: PlanningPoint, rect: { x: number; y: number; width: number; height: number }) {
  const polygon = [
    { x: rect.x, y: rect.y }, { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.height }, { x: rect.x, y: rect.y + rect.height },
  ]
  return pointInRect(a, rect) || pointInRect(b, rect)
    || polygon.some((point, index) => segmentsIntersect(a, b, point, polygon[(index + 1) % polygon.length]!))
}

function blockedReason(points: readonly PlanningPoint[]) {
  if (!points.length) return 'Укажи маршрут между объектами.'
  if (points.some((point) => point.x < 0 || point.x > planningMap.width || point.y < 0 || point.y > planningMap.height)) {
    return 'Маршрут выходит за границы карты.'
  }
  if (points.some((point) => planningMap.water.some((polygon) => pointInPolygon(point, polygon)))) return 'Кабель не может проходить через воду.'
  if (points.some((point) => planningMap.buildings.some((rect) => pointInRect(point, rect)))) return 'Кабель не может проходить через здание.'
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]!
    const b = points[i]!
    if (planningMap.water.some((polygon) => segmentHitsPolygon(a, b, polygon))) return 'Кабель не может проходить через воду.'
    if (planningMap.buildings.some((rect) => segmentHitsRect(a, b, rect))) return 'Кабель не может проходить через здание.'
  }
  return undefined
}

function unchanged(project: PlanningProject, error: string): PlanningActionResult {
  return { project, error }
}

function nextId(project: PlanningProject, kind: PlanningEquipmentKind | 'cable') {
  const prefix = kind === 'cable' ? 'cable' : kind
  const used = new Set([...project.objects, ...project.cables].map((item) => item.id))
  let number = 1
  while (used.has(`${prefix}-${number}`)) number += 1
  return `${prefix}-${number}`
}

function makeRoute(project: PlanningProject, from: string, to: string, route: readonly PlanningPoint[]) {
  const start = pointFor(project, from)!
  const end = pointFor(project, to)!
  const interior = route.slice()
  if (interior.length && distance(interior[0]!, start) < EPSILON) interior.shift()
  if (interior.length && distance(interior[interior.length - 1]!, end) < EPSILON) interior.pop()
  const points = [start, ...interior.map(snapPlanningPoint), end]
  return points.filter((point, index) => index === 0 || distance(point, points[index - 1]!) >= EPSILON)
}

function cablePrice(length: number) {
  return Math.round(length * planningRules.cablePricePerMeter)
}

function allRequiredHouses(stage: PlanningStage) {
  return [...oldHomeIds, ...allNewHomeIds.slice(0, stage === 1 ? 3 : 6)]
}

export function createPlanningProject(stage: PlanningStage = 1): PlanningProject {
  const mapObjects = planningMap.nodes.filter((node) => node.kind !== 'junction').map(nodeAsObject)
  const objects = [...mapObjects, ...initialEquipment]
  const byId = new Map(objects.map((object) => [object.id, object]))
  const points = (ids: string[]) => ids.map((id) => ({ x: byId.get(id)!.x, y: byId.get(id)!.y }))
  const cables: PlanningCable[] = [
    { id: 'old-line-1', from: 'old-terminal', to: 'old-switch-a', points: points(['old-terminal', 'old-switch-a']), length: 12, initial: true },
    { id: 'old-line-2', from: 'old-switch-a', to: 'old-1', points: points(['old-switch-a', 'old-1']), length: distance(byId.get('old-switch-a')!, byId.get('old-1')!), initial: true },
    { id: 'old-line-3', from: 'old-switch-a', to: 'old-switch-b', points: [{ x: 32, y: 40 }, { x: 42, y: 40 }, { x: 45, y: 56 }, { x: 44, y: 58 }], length: 10 + Math.hypot(3, 16) + Math.hypot(1, 2), initial: true },
    { id: 'old-line-4', from: 'old-switch-b', to: 'old-2', points: points(['old-switch-b', 'old-2']), length: distance(byId.get('old-switch-b')!, byId.get('old-2')!), initial: true },
    { id: 'old-line-5', from: 'old-switch-b', to: 'old-3', points: points(['old-switch-b', 'old-3']), length: distance(byId.get('old-switch-b')!, byId.get('old-3')!), initial: true },
  ]
  const project: PlanningProject = {
    stage,
    budget: planningRules.budgets[stage === 1 ? 'first' : 'second'],
    objects,
    cables,
    ledger: 0,
    revision: 0,
  }
  return project
}

export function restartPlanningProject(stage: PlanningStage = 1) {
  return createPlanningProject(stage)
}

export function setPlanningStage(project: PlanningProject, stage: PlanningStage): PlanningProject {
  if (project.stage === stage) return project
  return { ...project, stage, budget: planningRules.budgets[stage === 1 ? 'first' : 'second'], revision: project.revision + 1 }
}

export function validatePlanningRoute(_project: PlanningProject, points: readonly PlanningPoint[]): RouteValidation {
  const snapped = points.map((point, index) => index === 0 ? point : snapPlanningPoint(point))
  const normalized = snapped.filter((point, index) => index === 0 || distance(point, snapped[index - 1]!) >= EPSILON)
  const reason = blockedReason(normalized)
  return reason ? { valid: false, length: pathLength(normalized), reason } : { valid: true, length: pathLength(normalized) }
}

export function previewPlanningCable(project: PlanningProject, from: string, to: string, route: readonly PlanningPoint[]) {
  if (!pointFor(project, from) || !pointFor(project, to)) {
    return { points: [] as PlanningPoint[], length: 0, cost: 0, valid: false, reason: 'Кабель можно провести только между объектами на карте.' }
  }
  const points = makeRoute(project, from, to, route)
  const reason = blockedReason(points)
  const length = pathLength(points)
  return { points, length, cost: cablePrice(length), valid: !reason, ...(reason ? { reason } : {}) }
}

export function placeEquipment(project: PlanningProject, kind: PlanningEquipmentKind, point: PlanningPoint): PlanningActionResult {
  if (kind === 'terminal') {
    const main = planningMap.nodes.find((node) => node.kind === 'main' && distance(node, point) <= planningRules.grid)
    if (!main) return unchanged(project, 'Терминал можно поставить только на свободную точку магистрали.')
    if (project.objects.some((object) => object.kind === 'terminal' && object.x === main.x && object.y === main.y)) {
      return unchanged(project, 'На этой точке магистрали уже установлен терминал.')
    }
    const id = nextId(project, kind)
    const item: PlanningObject = { id, kind, label: 'Терминал', x: main.x, y: main.y, ports: planningRules.terminalPorts, initial: false }
    return { project: { ...project, objects: [...project.objects, item], ledger: project.ledger + planningRules.terminalPrice, revision: project.revision + 1 } }
  }
  const snapped = snapPlanningPoint(point)
  if (blockedReason([snapped])) return unchanged(project, 'Коммутатор можно поставить только на суше внутри карты.')
  if (project.objects.some((object) => distance(object, snapped) < 5)) {
    return unchanged(project, 'Оставь не меньше 5 метров между коммутатором и другими объектами.')
  }
  const id = nextId(project, kind)
  const item: PlanningObject = { id, kind, label: 'Коммутатор', ...snapped, ports: planningRules.switchPorts, initial: false }
  return { project: { ...project, objects: [...project.objects, item], ledger: project.ledger + planningRules.switchPrice, revision: project.revision + 1 } }
}

export function moveEquipment(project: PlanningProject, id: string, point: PlanningPoint): PlanningActionResult {
  const item = project.objects.find((object) => object.id === id)
  if (!item || (item.kind !== 'terminal' && item.kind !== 'switch')) return unchanged(project, 'Этот объект нельзя переместить.')
  let destination: PlanningPoint
  if (item.kind === 'terminal') {
    const main = planningMap.nodes.find((node) => node.kind === 'main' && distance(node, point) <= planningRules.grid)
    if (!main) return unchanged(project, 'Терминал можно поставить только на точку магистрали.')
    if (project.objects.some((object) => object.id !== id && object.kind === 'terminal' && object.x === main.x && object.y === main.y)) {
      return unchanged(project, 'На этой точке уже установлен терминал.')
    }
    destination = { x: main.x, y: main.y }
  } else {
    destination = snapPlanningPoint(point)
    if (blockedReason([destination])) return unchanged(project, 'Коммутатор можно поставить только на суше внутри карты.')
    if (project.objects.some((object) => object.id !== id && distance(object, destination) < 5)) {
      return unchanged(project, 'Оставь не меньше 5 метров между коммутатором и другими объектами.')
    }
  }
  const cables = project.cables.map((cable) => {
    if (cable.from !== id && cable.to !== id) return cable
    const points = cable.points.map((existing, index) => {
      const isEndpoint = (index === 0 && cable.from === id) || (index === cable.points.length - 1 && cable.to === id)
      return isEndpoint ? destination : existing
    })
    return { ...cable, points, length: pathLength(points) }
  })
  const newCable = cables.find((cable) => (cable.from === id || cable.to === id) && blockedReason(cable.points))
  if (newCable) return unchanged(project, blockedReason(newCable.points)!)
  const changed = cables.reduce((sum, cable, index) => sum + cablePrice(cable.length) - cablePrice(project.cables[index]!.length), 0)
  return {
    project: {
      ...project,
      objects: project.objects.map((object) => object.id === id ? { ...object, ...destination } : object),
      cables,
      ledger: project.ledger + changed,
      revision: project.revision + 1,
    },
  }
}

export function sellEquipment(project: PlanningProject, id: string): PlanningActionResult {
  const equipment = project.objects.find((object) => object.id === id)
  if (!equipment || (equipment.kind !== 'terminal' && equipment.kind !== 'switch')) return unchanged(project, 'Можно продать только терминал или коммутатор.')
  const attached = project.cables.filter((cable) => cable.from === id || cable.to === id)
  const removedCost = attached.reduce((sum, cable) => sum + cablePrice(cable.length), 0)
  const equipmentPrice = equipment.kind === 'terminal' ? planningRules.terminalPrice : planningRules.switchPrice
  return {
    project: {
      ...project,
      objects: project.objects.filter((object) => object.id !== id),
      cables: project.cables.filter((cable) => cable.from !== id && cable.to !== id),
      ledger: project.ledger - equipmentPrice - removedCost,
      revision: project.revision + 1,
    },
  }
}

export function addCable(project: PlanningProject, from: string, to: string, route: readonly PlanningPoint[]): PlanningActionResult {
  if (from === to) return unchanged(project, 'Нужны два разных объекта.')
  const start = project.objects.find((object) => object.id === from)
  const end = project.objects.find((object) => object.id === to)
  if (!start || !end) return unchanged(project, 'Кабель можно провести только между объектами на карте.')
  if (start.kind === 'main' || end.kind === 'main') return unchanged(project, 'Подключи кабель к терминалу на магистрали, а не напрямую к магистрали.')
  if (start.kind === 'junction' || end.kind === 'junction') return unchanged(project, 'Для соединения ветвей установи коммутатор.')
  if (project.cables.some((cable) => (cable.from === from && cable.to === to) || (cable.from === to && cable.to === from))) {
    return unchanged(project, 'Между этими объектами уже есть кабель.')
  }
  const usedPorts = (id: string) => project.cables.filter((cable) => cable.from === id || cable.to === id).length
  for (const endpoint of [start, end]) {
    if (endpoint.kind === 'main' || endpoint.kind === 'junction') continue
    if (usedPorts(endpoint.id) >= endpoint.ports) {
      return unchanged(project, `У объекта «${endpoint.label}» нет свободного порта (${usedPorts(endpoint.id)} из ${endpoint.ports} занято).`)
    }
  }
  const preview = previewPlanningCable(project, from, to, route)
  if (!preview.valid) return unchanged(project, preview.reason!)
  const { points, length } = preview
  const cable: PlanningCable = { id: nextId(project, 'cable'), from, to, points, length, initial: false }
  return { project: { ...project, cables: [...project.cables, cable], ledger: project.ledger + cablePrice(length), revision: project.revision + 1 } }
}

export function removeCable(project: PlanningProject, id: string): PlanningActionResult {
  const cable = project.cables.find((item) => item.id === id)
  if (!cable) return unchanged(project, 'Кабель не найден.')
  return {
    project: {
      ...project,
      cables: project.cables.filter((item) => item.id !== id),
      ledger: project.ledger - cablePrice(cable.length),
      revision: project.revision + 1,
    },
  }
}

export function undoPlanning(snapshots: readonly PlanningProject[]): PlanningProject | undefined {
  if (!snapshots.length) return undefined
  return snapshots[snapshots.length - 2] ?? snapshots[snapshots.length - 1]
}

export function planningStats(project: PlanningProject): PlanningStats {
  const requiredHomes = allRequiredHouses(project.stage)
  const adjacency = new Map(project.objects.map((object) => [object.id, new Set<string>()]))
  const portUsage: PlanningStats['portUsage'] = {}
  for (const object of project.objects) {
    if (object.kind === 'main' || object.kind === 'junction') continue
    portUsage[object.id] = { used: 0, ports: object.ports }
  }
  for (const cable of project.cables) {
    adjacency.get(cable.from)?.add(cable.to)
    adjacency.get(cable.to)?.add(cable.from)
    if (portUsage[cable.from]) portUsage[cable.from]!.used += 1
    if (portUsage[cable.to]) portUsage[cable.to]!.used += 1
  }

  const connected = new Set<string>()
  const queue = project.objects.filter((object) => object.kind === 'terminal').map((object) => object.id)
  while (queue.length) {
    const id = queue.shift()!
    if (connected.has(id)) continue
    connected.add(id)
    if (project.objects.find((object) => object.id === id)?.kind === 'house') continue
    adjacency.get(id)?.forEach((neighbor) => { if (!connected.has(neighbor)) queue.push(neighbor) })
  }
  const connectedHomes = requiredHomes.filter((id) => connected.has(id))
  const missingHomes = requiredHomes.filter((id) => !connected.has(id))
  const violations: string[] = []
  for (const id of missingHomes) {
    const home = project.objects.find((object) => object.id === id)
    violations.push(`${home?.label ?? id} не подключён.`)
  }
  for (const cable of project.cables) {
    if (cable.length > planningRules.maxCableLength + EPSILON) {
      const from = project.objects.find((object) => object.id === cable.from)?.label ?? cable.from
      const to = project.objects.find((object) => object.id === cable.to)?.label ?? cable.to
      violations.push(`Кабель «${from} — ${to}» длиной ${cable.length.toFixed(1)} м превышает предел ${planningRules.maxCableLength} м.`)
    }
    const invalid = blockedReason(cable.points)
    if (invalid) {
      const from = project.objects.find((object) => object.id === cable.from)?.label ?? cable.from
      const to = project.objects.find((object) => object.id === cable.to)?.label ?? cable.to
      violations.push(`Кабель «${from} — ${to}»: ${invalid}`)
    }
  }
  for (const [id, usage] of Object.entries(portUsage)) {
    if (usage.used > usage.ports) violations.push(`${project.objects.find((object) => object.id === id)?.label ?? id}: занято ${usage.used} из ${usage.ports} портов.`)
  }
  const spent = project.ledger
  if (spent > project.budget) violations.push(`Бюджет превышен на ${Math.round(spent - project.budget).toLocaleString('ru-RU')} ₽.`)
  return {
    budget: project.budget,
    spent,
    remaining: project.budget - spent,
    totalLength: project.cables.reduce((sum, cable) => sum + cable.length, 0),
    connectedHomes,
    requiredHomes,
    missingHomes,
    violations,
    passed: violations.length === 0,
    portUsage,
  }
}
