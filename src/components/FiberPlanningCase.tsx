import { useCallback, useEffect, useRef, useState } from 'react'
import {
  planningBriefing, planningCorrection, planningDebrief, planningExtension, planningMap, planningRules,
} from '../data/fiberPlanning'
import type { PlanningPoint } from '../data/fiberPlanning'
import {
  addCable, createPlanningProject, moveEquipment, placeEquipment, planningStats, removeCable,
  previewPlanningCable, restartPlanningProject, sellEquipment, setPlanningStage, snapPlanningPoint, undoPlanning, validatePlanningRoute,
} from '../engine/fiberPlanning'
import type { PlanningEquipmentKind, PlanningObject, PlanningProject, PlanningStage } from '../engine/fiberPlanning'
import { VNDialogBox } from './VNDialogBox'
import workplace from '../assets/case-02/workplace.webp'
import andrey from '../assets/case-02/andrey.png'
import officeLobby from '../assets/office/farewell-lobby.jpg'
import { useHeroSprite } from '../hooks/useHeroSprite'
import { eventBus } from '../engine/eventBus'
import { Backpack } from './Backpack'
import { homeHeroSprites } from '../data/heroSprites'
import { FiberPlanningMap, PlanningSymbol } from './FiberPlanningMap'
import './CallsRestoration.css'
import './InternshipEnding.css'
import './MorningRoutine.css'
import './FiberPlanningCase.css'

const money = (value: number) => value.toLocaleString('ru-RU') + ' ₽'
const deskBriefingStart = 5

type Dialogue = { stage: 'briefing' | 'correction' | 'extension' | 'debrief'; line: number }
type Selection = { kind: 'object'; id: string } | { kind: 'cable'; id: string; point: PlanningPoint } | null
type Gesture =
  | { kind: 'pending'; id: string; pointer: number; x: number; y: number; point: PlanningPoint; movable: boolean }
  | { kind: 'route'; id: string; pointer: number; points: PlanningPoint[] }
  | { kind: 'move'; id: string; pointer: number; start: PlanningPoint; clientX: number; clientY: number; overSale: boolean; preview: ReturnType<typeof moveEquipment> | null }
  | null
type ToolDrag = { kind: PlanningEquipmentKind; pointer: number; x: number; y: number; dragging: boolean; point: PlanningPoint | null } | null

function polyline(points: readonly PlanningPoint[]) {
  return points.map((point) => `${point.x},${point.y}`).join(' ')
}

function objectName(object: PlanningObject) {
  if (object.kind === 'terminal') return 'Терминал'
  if (object.kind === 'switch') return 'Свич'
  return object.label
}

function isBackbone(object: PlanningObject) {
  return object.kind === 'main'
}

function visibleObject(object: PlanningObject, stage: PlanningStage) {
  if (object.kind !== 'house') return true
  if (object.id.startsWith('old-')) return true
  const number = Number(object.id.match(/\d+$/)?.[0] ?? 0)
  return object.id.startsWith('new-') && number <= (stage === 1 ? 3 : 6)
}

function connectedLineLength(project: PlanningProject, targetId: string) {
  const distances = new Map<string, number>(project.objects.filter((object) => object.kind === 'terminal').map((object) => [object.id, 0]))
  const pending = new Set(distances.keys())
  while (pending.size) {
    const currentId = [...pending].sort((a, b) => distances.get(a)! - distances.get(b)!)[0]!
    pending.delete(currentId)
    if (currentId === targetId) return distances.get(currentId)
    for (const cable of project.cables) {
      const neighbor = cable.from === currentId ? cable.to : cable.to === currentId ? cable.from : null
      if (!neighbor) continue
      const nextDistance = distances.get(currentId)! + cable.length
      if (nextDistance < (distances.get(neighbor) ?? Infinity)) {
        distances.set(neighbor, nextDistance)
        pending.add(neighbor)
      }
    }
  }
  return undefined
}

export function FiberPlanningCase({ paused, onFinish }: { paused: boolean; onFinish: () => void }) {
  const initialProject = useRef<PlanningProject | null>(null)
  if (!initialProject.current) initialProject.current = createPlanningProject(1)
  const initial = initialProject.current
  const [approaching, setApproaching] = useState(true)
  const [leavingLobby, setLeavingLobby] = useState(false)
  const [dialogue, setDialogue] = useState<Dialogue | null>(null)
  const [briefingDone, setBriefingDone] = useState(false)
  const [correctionSeen, setCorrectionSeen] = useState(false)
  const [project, setProject] = useState<PlanningProject>(initial)
  const [history, setHistory] = useState<readonly PlanningProject[]>([initial])
  const [selection, setSelection] = useState<Selection>(null)
  const [tool, setTool] = useState<PlanningEquipmentKind | 'cable' | null>(null)
  const [routeDraft, setRouteDraft] = useState<{ from: string; points: PlanningPoint[] } | null>(null)
  const [gesture, setGesture] = useState<Gesture>(null)
  const [toolDrag, setToolDrag] = useState<ToolDrag>(null)
  const [notice, setNotice] = useState('')
  const [checked, setChecked] = useState(false)
  const [tested, setTested] = useState<readonly string[]>([])
  const [testQueue, setTestQueue] = useState<readonly string[]>([])
  const [batchPassed, setBatchPassed] = useState(false)
  const [help, setHelp] = useState<'hint' | 'requirements' | null>('hint')
  const svgRef = useRef<SVGSVGElement>(null)
  const saleZoneRef = useRef<HTMLElement>(null)
  const holdTimer = useRef<number | null>(null)
  const gestureRef = useRef<Gesture>(null)
  const ignoreNextClick = useRef(false)
  const ignoreToolClick = useRef(false)
  const stats = planningStats(project)
  const stage = project.stage
  const activeHouses = project.objects.filter((object) => object.kind === 'house' && visibleObject(object, stage))
  const homeTargets = activeHouses.map((object) => object.id)
  const stageHomes = homeTargets.filter((id) => !id.startsWith('old-'))
  const testing = testQueue[0] ?? null
  const currentLine = dialogue?.stage === 'briefing' ? planningBriefing[dialogue.line]
    : dialogue?.stage === 'extension' ? planningExtension[dialogue.line]
      : dialogue?.stage === 'correction' ? (['Андрей', planningCorrection] as const)
        : dialogue?.stage === 'debrief' ? planningDebrief[dialogue.line] : undefined
  const currentDialogue = currentLine as readonly [string, string] | undefined
  const scene = approaching || leavingLobby ? 'lobby'
    : dialogue?.stage === 'debrief' ? 'result'
      : dialogue?.stage === 'briefing' && dialogue.line < deskBriefingStart ? 'lobby' : 'workplace'
  const walking = approaching && !paused
  const lobbySprite = useHeroSprite('left', walking)
  const canInteract = !paused && !dialogue && briefingDone && !testing && !batchPassed

  useEffect(() => {
    if (!walking || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => eventBus.emit('SFX_PLAY', { name: 'footstep' }), 340)
    return () => window.clearInterval(timer)
  }, [walking])

  useEffect(() => () => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
  }, [])

  useEffect(() => {
    if (!paused) return
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
    holdTimer.current = null
    gestureRef.current = null
    setGesture(null)
    setToolDrag(null)
  }, [paused])

  useEffect(() => {
    if (paused || !testing) return
    const timer = window.setTimeout(() => {
      setTested((previous) => previous.includes(testing) ? previous : [...previous, testing])
      setTestQueue((previous) => previous.slice(1))
    }, 420)
    return () => window.clearTimeout(timer)
  }, [paused, testing])

  useEffect(() => {
    if (testQueue.length || !batchPassed) return
    setBatchPassed(false)
    if (stage === 1) setDialogue({ stage: 'extension', line: 0 })
    else setDialogue({ stage: 'debrief', line: 0 })
  }, [batchPassed, stage, testQueue.length])

  const mapPoint = useCallback((clientX: number, clientY: number): PlanningPoint | null => {
    const svg = svgRef.current
    if (!svg) return null
    const rect = svg.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    return {
      x: Math.max(0, Math.min(planningMap.width, (clientX - rect.left) / rect.width * planningMap.width)),
      y: Math.max(0, Math.min(planningMap.height, (clientY - rect.top) / rect.height * planningMap.height)),
    }
  }, [])

  function pushProject(next: PlanningProject) {
    if (next === project) return
    setProject(next)
    setHistory((previous) => [...previous, next])
    setChecked(false)
    setTested([])
    setTestQueue([])
  }

  function applyResult(result: { project: PlanningProject; error?: string }) {
    if (result.error) {
      setNotice(result.error)
      return false
    }
    setNotice('')
    pushProject(result.project)
    return true
  }

  function changeDialogue() {
    if (!dialogue || paused) return
    const lines = dialogue.stage === 'briefing' ? planningBriefing
      : dialogue.stage === 'extension' ? planningExtension
        : dialogue.stage === 'debrief' ? planningDebrief : [['Андрей', planningCorrection]] as const
    if (dialogue.stage === 'briefing' && dialogue.line + 1 === deskBriefingStart) {
      setLeavingLobby(true)
      setDialogue(null)
      return
    }
    if (dialogue.line + 1 < lines.length) {
      setDialogue({ ...dialogue, line: dialogue.line + 1 })
      return
    }
    if (dialogue.stage === 'briefing') {
      setBriefingDone(true)
      setDialogue(null)
    } else if (dialogue.stage === 'extension') {
      const next = setPlanningStage(project, 2)
      setProject(next)
      setHistory([next])
      setChecked(false)
      setTested([])
      setHelp((current) => current === 'requirements' ? 'hint' : current)
      setSelection(null)
      setTool(null)
      setRouteDraft(null)
      setNotice('')
      setDialogue(null)
    } else if (dialogue.stage === 'debrief') {
      onFinish()
      setDialogue(null)
    } else {
      setDialogue(null)
    }
  }

  function findObjectAt(point: PlanningPoint, tolerance = 4.5) {
    return project.objects.filter((object) => visibleObject(object, stage))
      .map((object) => ({ object, distance: Math.hypot(object.x - point.x, object.y - point.y) }))
      .filter(({ distance }) => distance <= tolerance)
      .sort((a, b) => a.distance - b.distance || Number(isBackbone(a.object)) - Number(isBackbone(b.object)))[0]?.object
  }

  function findBackboneAt(point: PlanningPoint) {
    return project.objects.filter(isBackbone).sort((a, b) =>
      Math.hypot(a.x - point.x, a.y - point.y) - Math.hypot(b.x - point.x, b.y - point.y),
    )[0]
  }

  function snapDistance() {
    return planningRules.grid
  }

  function cablePoints(from: PlanningObject, to: PlanningObject, draft: readonly PlanningPoint[]) {
    const points = [...draft]
    if (!points.length || Math.hypot(points[0]!.x - from.x, points[0]!.y - from.y) > 0.1) points.unshift({ x: from.x, y: from.y })
    points.push({ x: to.x, y: to.y })
    return points
  }

  function finishCable(fromId: string, to: PlanningObject, points: readonly PlanningPoint[]) {
    const from = project.objects.find((object) => object.id === fromId)
    if (!from) return
    if (from.id === to.id) {
      setNotice('Выбери другой объект для конца линии.')
      return
    }
    if (applyResult(addCable(project, fromId, to.id, cablePoints(from, to, points)))) {
      setSelection(null)
      setRouteDraft(null)
      setNotice('Кабель проложен. Стоимость учтена в смете.')
    }
  }

  function chooseObject(object: PlanningObject) {
    setNotice('')
    setSelection({ kind: 'object', id: object.id })
    if (!canInteract || tool !== 'cable') return
    if (isBackbone(object)) {
      setNotice('Кабель подключается к терминалу, свичу или дому. Терминал соединяется с магистралью автоматически.')
      return
    }
    if (!routeDraft) {
      setRouteDraft({ from: object.id, points: [{ x: object.x, y: object.y }] })
      setNotice('Нажми промежуточные точки на карте или выбери объект назначения.')
      return
    }
    if (routeDraft.from !== object.id) finishCable(routeDraft.from, object, routeDraft.points)
  }

  function placeAt(point: PlanningPoint) {
    if (!tool || tool === 'cable') return
    const location = tool === 'terminal' ? findBackboneAt(point) : undefined
    if (tool === 'terminal' && (!location || Math.hypot(location.x - point.x, location.y - point.y) > 4.5)) {
      setNotice('Терминал устанавливается на фиксированную точку магистрали.')
      return
    }
    const target = location ? { x: location.x, y: location.y } : point
    if (applyResult(placeEquipment(project, tool, target))) {
      setSelection(null)
      setTool(null)
    }
  }

  function onSvgClick(event: React.MouseEvent<SVGSVGElement>) {
    if (ignoreNextClick.current) {
      ignoreNextClick.current = false
      return
    }
    if (!canInteract) return
    const point = mapPoint(event.clientX, event.clientY)
    if (!point) return
    if (tool === 'terminal') {
      placeAt(point)
      return
    }
    const cable = (event.target as Element).closest<SVGGElement>('[data-cable-id]')
    setSelection(null)
    setNotice('')
    if (cable && !tool && !routeDraft) {
      setSelection({ kind: 'cable', id: cable.dataset.cableId!, point })
      return
    }
    const target = findObjectAt(point)
    if (target) {
      chooseObject(target)
      return
    }
    if (tool && tool !== 'cable') {
      placeAt(point)
      return
    }
    if (tool === 'cable' && routeDraft) {
      const points = [...routeDraft.points, snapPlanningPoint(point)]
      const preview = validatePlanningRoute(project, points)
      if (!preview.valid) setNotice(preview.reason ?? 'Кабель остановлен у преграды.')
      else {
        setRouteDraft({ ...routeDraft, points })
        setNotice(`Черновик ${Math.round(preview.length)} м · примерно ${money(Math.round(preview.length * planningRules.cablePricePerMeter))}. Нажми конечный объект.`)
      }
    }
  }

  function onPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (!canInteract || !event.isPrimary || event.button !== 0) return
    ignoreNextClick.current = false
    const objectElement = (event.target as Element).closest<SVGGElement>('[data-object-id]')
    if (!objectElement) return
    const id = objectElement.dataset.objectId!
    const object = project.objects.find((item) => item.id === id)
    const point = mapPoint(event.clientX, event.clientY)
    if (!object || !point || isBackbone(object)) {
      setSelection({ kind: 'object', id })
      return
    }
    event.preventDefault()
    setChecked(false)
    setSelection(null)
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const movable = object.kind === 'terminal' || object.kind === 'switch'
    setGesture({ kind: 'pending', id, pointer: event.pointerId, x: event.clientX, y: event.clientY, point, movable })
    holdTimer.current = window.setTimeout(() => {
      const active = gestureRef.current
      if (!active || active.kind !== 'pending' || active.pointer !== event.pointerId || !active.movable) return
      gestureRef.current = { kind: 'move', id, pointer: event.pointerId, start: active.point, clientX: active.x, clientY: active.y, overSale: false, preview: { project } }
      setGesture(gestureRef.current)
      setSelection(null)
      setNotice('')
    }, 280)
    gestureRef.current = { kind: 'pending', id, pointer: event.pointerId, x: event.clientX, y: event.clientY, point, movable }
  }

  const dragIconSize = Math.min(54, Math.max(36, window.innerWidth * .04))

  function isOverSaleZone(x: number, y: number) {
    const rect = saleZoneRef.current?.getBoundingClientRect()
    // Include the gap below the map when the lower edge of the icon reaches the panel.
    return !!rect && x >= rect.left && x <= rect.right && y + dragIconSize / 2 >= rect.top && y <= rect.bottom
  }

  function previewMove(active: Extract<Gesture, { kind: 'move' }>, clientX: number, clientY: number) {
    const rect = svgRef.current?.getBoundingClientRect()
    const object = project.objects.find(item => item.id === active.id)
    const point = mapPoint(clientX, clientY)
    if (!rect || !object || !point || clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null

    // Keep the grab offset even when the pointer starts on the edge of the symbol.
    const center = { x: object.x + point.x - active.start.x, y: object.y + point.y - active.start.y }
    const main = object.kind === 'terminal' ? findBackboneAt(center) : undefined
    const target = main && Math.hypot(main.x - center.x, main.y - center.y) <= 4.5 ? main : snapPlanningPoint(center)
    if (target.x === object.x && target.y === object.y) return { project }
    return moveEquipment(project, active.id, target)
  }

  function onPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    if (paused) return
    const active = gestureRef.current
    if (!active || active.pointer !== event.pointerId) return
    const point = mapPoint(event.clientX, event.clientY)
    if (!point) return
    if (active.kind === 'pending') {
      const distance = Math.hypot(event.clientX - active.x, event.clientY - active.y)
      if (distance < (active.movable ? 10 : 7)) return
      if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
      holdTimer.current = null
      const origin = project.objects.find((object) => object.id === active.id)
      const next: Gesture = { kind: 'route', id: active.id, pointer: active.pointer,
        points: origin ? [{ x: origin.x, y: origin.y }, snapPlanningPoint(point)] : [snapPlanningPoint(point)] }
      gestureRef.current = next
      setGesture(next)
      setSelection(null)
      return
    }
    if (active.kind === 'route') {
      const previous = active.points[active.points.length - 1]!
      const beforePrevious = active.points[active.points.length - 2]
      if (beforePrevious && Math.hypot(beforePrevious.x - point.x, beforePrevious.y - point.y) < 1.15 && active.points.length > 2) {
        const next = { ...active, points: active.points.slice(0, -1) }
        gestureRef.current = next
        setGesture(next)
        setNotice('Маршрут отмотан назад. Стоимость уменьшена.')
      } else if (Math.hypot(previous.x - snapPlanningPoint(point).x, previous.y - snapPlanningPoint(point).y) > snapDistance() * 0.7) {
        const snappedPoint = snapPlanningPoint(point)
        let nextPoints = [...active.points, snappedPoint]
        let validation = validatePlanningRoute(project, nextPoints)
        if (!validation.valid) {
          let low = 0
          let high = 1
          let safePoint = previous
          for (let index = 0; index < 8; index += 1) {
            const ratio = (low + high) / 2
            const candidate = snapPlanningPoint({ x: previous.x + (snappedPoint.x - previous.x) * ratio, y: previous.y + (snappedPoint.y - previous.y) * ratio })
            const candidatePoints = [...active.points, candidate]
            if (validatePlanningRoute(project, candidatePoints).valid) {
              low = ratio
              safePoint = candidate
            } else high = ratio
          }
          nextPoints = Math.hypot(safePoint.x - previous.x, safePoint.y - previous.y) >= snapDistance()
            ? [...active.points, safePoint] : active.points
          validation = validatePlanningRoute(project, nextPoints)
          setNotice(validation.reason ?? 'Кабель остановлен у преграды.')
        } else {
          const closest = findObjectAt(point)
          if (closest && closest.id !== active.id) {
            const origin = project.objects.find((object) => object.id === active.id)
            if (origin) {
              const preview = previewPlanningCable(project, active.id, closest.id, nextPoints)
              setNotice(preview.valid
                ? `Кабель ${Math.round(preview.length)} м · ${money(preview.cost)}. Отпусти на объекте, чтобы проложить.`
                : preview.reason ?? 'Маршрут пересекает преграду.')
            }
          } else setNotice(`Черновик ${Math.round(validation.length)} м · примерно ${money(Math.round(validation.length * planningRules.cablePricePerMeter))}. Продолжай маршрут до объекта.`)
        }
        const next = { ...active, points: nextPoints }
        gestureRef.current = next
        setGesture(next)
      }
    } else {
      const { clientX, clientY } = event
      const overSale = isOverSaleZone(clientX, clientY)
      const next: Gesture = { ...active, clientX, clientY, overSale,
        preview: overSale ? null : previewMove(active, clientX, clientY) }
      gestureRef.current = next
      setGesture(next)
    }
  }

  function onPointerUp(event: React.PointerEvent<SVGSVGElement>) {
    const active = gestureRef.current
    if (!active || active.pointer !== event.pointerId) return
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
    holdTimer.current = null
    if (paused) {
      gestureRef.current = null
      setGesture(null)
      return
    }
    const endPoint = mapPoint(event.clientX, event.clientY) ?? ('point' in active ? active.point : null)
    if (active.kind === 'route' && endPoint) {
      const target = findObjectAt(endPoint)
      if (target) finishCable(active.id, target, active.points)
      else setNotice('Кабель должен заканчиваться на объекте. Промежуточный конец не оплачивается.')
    } else if (active.kind === 'move' && endPoint) {
      if (active.overSale && isOverSaleZone(event.clientX, event.clientY)) applyResult(sellEquipment(project, active.id))
      else {
        const result = previewMove(active, event.clientX, event.clientY)
        if (result) applyResult(result)
      }
      setSelection(null)
    } else if (active.kind === 'pending') {
      const object = project.objects.find((item) => item.id === active.id)
      if (object) chooseObject(object)
    }
    ignoreNextClick.current = true
    gestureRef.current = null
    setGesture(null)
  }

  function beginToolDrag(kind: PlanningEquipmentKind, event: React.PointerEvent<HTMLButtonElement>) {
    if (!canInteract || event.button !== 0) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    ignoreToolClick.current = true
    setRouteDraft(null)
    setTool(kind)
    setSelection(null)
    setToolDrag({ kind, pointer: event.pointerId, x: event.clientX, y: event.clientY, dragging: false, point: null })
  }

  function updateToolDrag(event: React.PointerEvent<HTMLElement>) {
    if (paused) return
    if (!toolDrag || toolDrag.pointer !== event.pointerId) return
    const distance = Math.hypot(event.clientX - toolDrag.x, event.clientY - toolDrag.y)
    if (distance < 9 && !toolDrag.dragging) return
    const point = mapPoint(event.clientX, event.clientY)
    setToolDrag({ ...toolDrag, dragging: true, point })
  }

  function finishToolDrag(event: React.PointerEvent<HTMLElement>) {
    if (!toolDrag || toolDrag.pointer !== event.pointerId) return
    const point = mapPoint(event.clientX, event.clientY)
    const rect = svgRef.current?.getBoundingClientRect()
    const overMap = Boolean(rect && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom)
    if (!paused && toolDrag.dragging && point && overMap) placeAt(point)
    setToolDrag(null)
    window.setTimeout(() => { ignoreToolClick.current = false }, 0)
  }

  function clickTool(kind: PlanningEquipmentKind) {
    if (ignoreToolClick.current) {
      ignoreToolClick.current = false
      return
    }
    setTool(tool === kind ? null : kind)
    setRouteDraft(null)
    setSelection(null)
    setChecked(false)
  }

  function undo() {
    if (routeDraft) {
      setRouteDraft(null)
      setTool(null)
      setNotice('Черновик кабеля отменён.')
      return
    }
    if (history.length > 1) {
      const previous = undoPlanning(history)
      if (previous) setProject(previous)
      setHistory((items) => items.slice(0, -1))
      setChecked(false)
      setTested([])
      setNotice('')
    } else setNotice('Пока нечего отменять.')
    setTool(null)
    setSelection(null)
  }

  function reset() {
    const fresh = restartPlanningProject(1)
    setProject(fresh)
    setHistory([fresh])
    setSelection(null)
    setTool(null)
    setRouteDraft(null)
    setGesture(null)
    gestureRef.current = null
    setTested([])
    setTestQueue([])
    setChecked(false)
    setBatchPassed(false)
    setHelp((current) => current === 'requirements' ? 'hint' : current)
    setNotice('Сеть восстановлена к исходному состоянию.')
  }

  function checkProject() {
    if (!canInteract) return
    setChecked(true)
    setSelection(null)
    setTool(null)
    setRouteDraft(null)
    setNotice('')
    if (stats.violations.length) {
      if (!correctionSeen) {
        setCorrectionSeen(true)
        setDialogue({ stage: 'correction', line: 0 })
      }
      return
    }
    setNotice('Проверка пройдена. Идёт проверка сигнала в подключённых домах.')
    setBatchPassed(true)
    setTestQueue(homeTargets)
  }

  const moving = gesture?.kind === 'move' ? gesture : null
  const movingObject = moving && project.objects.find(item => item.id === moving.id)
  const displayed = moving?.preview?.project ?? project
  const selectedObject = selection?.kind === 'object' ? project.objects.find((object) => object.id === selection.id) : undefined
  const selectedCable = selection?.kind === 'cable' ? project.cables.find((cable) => cable.id === selection.id) : undefined
  const selectedPortUsage = selectedObject ? stats.portUsage[selectedObject.id] : undefined
  const selectedHouseLength = selectedObject?.kind === 'house' ? connectedLineLength(project, selectedObject.id) : undefined
  const draftActive = Boolean(routeDraft || gesture?.kind === 'route')
  const hint = tool === 'terminal' ? 'Поставь терминал на свободную точку магистрали.'
    : tool === 'switch' ? 'Поставь свич на суше, где до домов можно дотянуться кабелем.'
      : draftActive ? 'Доведи кабель до нужного объекта. Для поворота нажми на свободное место.'
        : tool === 'cable' ? 'Выбери начало линии, затем подключи свободный порт или дом.'
          : selectedObject?.kind === 'terminal' || selectedObject?.kind === 'switch'
            ? 'Удерживай устройство, чтобы перенести его. Для продажи отпусти его над нижней панелью.'
            : homeTargets.every(id => stats.connectedHomes.includes(id))
              ? 'Все дома на этом этапе подключены. Нажми «Проверить сеть».'
              : project.objects.some(object => object.kind === 'terminal' && !initial.objects.some(item => item.id === object.id))
                ? 'Подключи дома кабелем. Если портов не хватает, поставь свич.'
                : 'Начни с терминала: выбери его на панели, затем нажми на свободную точку магистрали.'

  return <main className="fiber-planning" data-paused={paused} data-dialogue={!!currentDialogue} aria-label="Кейс 10 · Подключение новых домов"
    onPointerMove={updateToolDrag} onPointerUp={finishToolDrag} onPointerCancel={() => setToolDrag(null)}>
    {(approaching || leavingLobby || currentDialogue) && (scene === 'lobby'
      ? <div className="internship-ending__lobby">
        <img className="internship-ending__lobby-background" src={officeLobby} alt="" />
        <img className="internship-ending__andrey" src={andrey} alt="Андрей" />
        <div className="internship-ending__hero fiber-planning__lobby-hero" data-outfit="street" data-approaching={approaching}
          onAnimationEnd={(event) => {
            if (!approaching || event.target !== event.currentTarget) return
            setApproaching(false)
            setDialogue({ stage: 'briefing', line: 0 })
          }}>
          <img className="morning-scene__sprite" src={lobbySprite.src} alt="Олег" />
          <div className="morning-costume" aria-hidden="true"><img src={lobbySprite.src} alt="" /></div>
          <Backpack placement="worn" facing="left" />
        </div>
      </div>
      : <div className="restoration-office" data-entering={dialogue?.stage === 'briefing' && dialogue.line === deskBriefingStart}>
        <div className="restoration-office__frame">
          <img className="restoration-office__background" src={workplace} alt="" />
          <div className="restoration-office__screen fiber-planning__desk-screen" aria-label="Монитор с картой">
            {scene === 'result' && <span aria-hidden="true">✓ ✓ ✓</span>}
          </div>
          <img className="restoration-office__hero" src={homeHeroSprites.seatedBack} alt="Олег за компьютером" />
          <img className="restoration-office__background restoration-office__chair" src={workplace} alt="" />
          <img className="restoration-office__andrey" src={andrey} alt="Андрей" />
        </div>
      </div>)}
    {leavingLobby && <div className="fiber-planning__desk-fade" aria-hidden="true" onAnimationEnd={() => {
      setLeavingLobby(false)
      setDialogue({ stage: 'briefing', line: deskBriefingStart })
    }} />}
    {briefingDone && !currentDialogue && <section className="fiber-planning__program" aria-label="Программа подключения домов">
      <header className="fiber-planning__topbar">
        <div className="fiber-planning__title"><h1>Подключение домов</h1><span>Этап {stage} из 2</span></div>
        <div className="fiber-planning__stats" aria-live="polite">
          <span>Бюджет <strong>{money(stats.remaining)}</strong> осталось из {money(stats.budget)}</span>
          <span>Дома <strong>{stats.connectedHomes.length}</strong> / {homeTargets.length}</span>
        </div>
        <nav className="fiber-planning__top-actions" aria-label="Действия">
          <button type="button" disabled={paused || !!testing} aria-pressed={help === 'requirements'} onClick={() => setHelp(help === 'requirements' ? null : 'requirements')}>Требования</button>
          <button type="button" disabled={paused || !!testing} aria-pressed={help === 'hint'} onClick={() => setHelp(help === 'hint' ? null : 'hint')}>Подсказки</button>
        </nav>
      </header>
        <section className="fiber-planning__map-wrap" aria-label="Карта района">
          <div className="fiber-planning__map" data-stage={stage}>
            <svg ref={svgRef} className="fiber-planning__interaction" viewBox={`0 0 ${planningMap.width} ${planningMap.height}`} preserveAspectRatio="none"
              role="application" aria-label="Карта сети. Нажмите на объект или тяните кабель между объектами."
              onClick={onSvgClick} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
              onPointerCancel={() => {
                if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
                holdTimer.current = null
                gestureRef.current = null
                setGesture(null)
              }}>
              <FiberPlanningMap />
              {displayed.cables.map((cable) => <g key={cable.id} data-cable-id={cable.id}>
                <polyline className="fiber-planning__cable-hit" points={polyline(cable.points)} />
                <polyline
                data-selected={selection?.kind === 'cable' && selection.id === cable.id} data-initial={cable.initial || undefined}
                className="fiber-planning__cable" points={polyline(cable.points)} /></g>)}
              {(tool === 'terminal' || movingObject?.kind === 'terminal') && project.objects.filter((object) => object.kind === 'main'
                && !project.objects.some((item) => item.kind === 'terminal' && item.x === object.x && item.y === object.y))
                .map((object) => <circle key={object.id} className="fiber-planning__terminal-target" cx={object.x} cy={object.y} r="4.2" />)}
              {gesture?.kind === 'route' && <polyline className="fiber-planning__cable fiber-planning__cable--draft" points={polyline(gesture.points)} />}
              {routeDraft && <polyline className="fiber-planning__cable fiber-planning__cable--draft" points={polyline(routeDraft.points)} />}

              {displayed.objects.filter((object) => visibleObject(object, stage)).map((object) => {
                const active = moving?.id === object.id || (selection?.kind === 'object' && selection.id === object.id)
                const locked = object.kind === 'house' && !object.id.startsWith('old-') && !stageHomes.includes(object.id)
                const existing = object.id.startsWith('old-')
                const connected = stats.connectedHomes.includes(object.id)
                const houseMark = object.kind !== 'house' ? null : existing ? String.fromCharCode(0x410 + Number(object.id.slice(-1)) - 1) : object.id.slice(-1)
                return <g key={object.id} data-object-id={object.id} data-kind={object.kind} data-selected={active} data-tested={tested.includes(object.id) || undefined} data-locked={locked || undefined}
                  data-existing={existing || undefined} data-connected={connected || undefined}
                  aria-label={object.label}
                  className="fiber-planning__object" transform={`translate(${object.x} ${object.y})`}>
                  <circle className="fiber-planning__hit-area" r="4.5" />
                  <PlanningSymbol kind={object.kind} />
                  <text y="-3.1" textAnchor="middle">{object.label}</text>
                  {houseMark && <text className="fiber-planning__house-label" y=".84" textAnchor="middle">{houseMark}</text>}
                </g>
              })}
              {toolDrag?.dragging && toolDrag.point && <g className="fiber-planning__placement-preview" transform={`translate(${toolDrag.point.x} ${toolDrag.point.y})`}>
                <PlanningSymbol kind={toolDrag.kind} />
              </g>}
              {routeDraft?.points.map((point, index) => <circle key={index} className="fiber-planning__route-point" cx={point.x} cy={point.y} r=".65" />)}
            </svg>
            {moving?.preview?.error && <span className="fiber-planning__move-error" role="status">{moving.preview.error}</span>}
            {notice && gesture?.kind !== 'move' && <p className="fiber-planning__notice" role="status">{notice}</p>}
            {stats.violations.length > 0 && checked && !draftActive && tool === null && !selection && <aside className="fiber-planning__violations" role="status">
              <button type="button" aria-label="Скрыть список замечаний" onClick={() => setChecked(false)}>×</button>
              <strong>Нужны исправления</strong><ul>{stats.violations.map((item) => <li key={item}>{item}</li>)}</ul>
            </aside>}
            {!gesture && !toolDrag && !testing && help === 'hint' && <aside className="fiber-planning__hint" aria-live="polite">
              <strong>Подсказка Андрея</strong>
              <p>{hint}</p>
            </aside>}
            {help === 'requirements' && !gesture && !toolDrag && <aside className="fiber-planning__requirements" aria-label="Требования к проекту">
              <strong>Требования к проекту</strong>
              <ul>
                <li>Подключи три новых дома на каждом этапе и сохрани действующие линии.</li>
                <li>Терминал — на магистраль, 2 порта. Свич — на сушу, 3 порта.</li>
                <li>Кабель — {money(planningRules.cablePricePerMeter)}/м, до {planningRules.maxCableLength} м на пролёт. Обходи воду и здания.</li>
              </ul>
            </aside>}
            {selectedObject && !draftActive && !gesture && <span className="fiber-planning__selection" role="status">
              {objectName(selectedObject)} · {selectedHouseLength !== undefined ? `Линия до дома: ${Math.round(selectedHouseLength)} м`
                : selectedObject.kind === 'house' ? 'Дом пока не подключён'
                  : selectedPortUsage ? `Свободно портов: ${selectedPortUsage.ports - selectedPortUsage.used} из ${selectedPortUsage.ports}`
                    : 'Магистральная точка'}
            </span>}
            {selectedCable && selection?.kind === 'cable' && !draftActive && <button type="button"
              className="fiber-planning__cable-sale" disabled={!canInteract}
              style={{
                left: `clamp(7.5rem, ${selection.point.x / planningMap.width * 100}%, 100% - 7.5rem)`,
                top: `clamp(1.7rem, ${selection.point.y / planningMap.height * 100}% + ${selection.point.y < 20 ? 2.4 : -2.4}rem, 100% - 1.7rem)`,
              }}
              onClick={() => { applyResult(removeCable(project, selectedCable.id)); setSelection(null) }}>
              Продать {Math.round(selectedCable.length)} м за {money(Math.round(selectedCable.length * planningRules.cablePricePerMeter))}
            </button>}
          </div>
        </section>
        <footer className="fiber-planning__toolbar" ref={saleZoneRef} data-sale-zone={gesture?.kind === 'move' || undefined} data-over-sale={gesture?.kind === 'move' && gesture.overSale || undefined}>
          <button type="button" aria-pressed={tool === 'terminal'} disabled={!canInteract} onPointerDown={(event) => beginToolDrag('terminal', event)} onClick={() => clickTool('terminal')}>
            <svg className="fiber-planning__tool-icon" viewBox="-4 -4 8 8" aria-hidden="true"><PlanningSymbol kind="terminal" /></svg>Терминал · {money(planningRules.terminalPrice)}
          </button>
          <button type="button" aria-pressed={tool === 'switch'} disabled={!canInteract} onPointerDown={(event) => beginToolDrag('switch', event)} onClick={() => clickTool('switch')}>
            <svg className="fiber-planning__tool-icon" viewBox="-4 -4 8 8" aria-hidden="true"><PlanningSymbol kind="switch" /></svg>Свич · {money(planningRules.switchPrice)}
          </button>
          <button type="button" aria-pressed={tool === 'cable'} disabled={!canInteract} onClick={() => { setSelection(null); setTool(tool === 'cable' ? null : 'cable'); setRouteDraft(null); setChecked(false) }}>
            <svg className="fiber-planning__tool-icon" viewBox="-4 -4 8 8" aria-hidden="true"><PlanningSymbol kind="cable" /></svg>Кабель
          </button>
          <button type="button" disabled={!canInteract} onClick={undo}>Отмена</button>
          <button type="button" disabled={!canInteract || !!testing} onClick={checkProject}>Проверить сеть</button>
          <button type="button" className="fiber-planning__restart" aria-label="Начать заново" title="Начать заново" disabled={!canInteract} onClick={reset}>Заново</button>
          {gesture?.kind === 'move' && <span className="fiber-planning__sale-hint" style={gesture.overSale ? { bottom: `calc(100% + ${dragIconSize}px)` } : undefined}>{gesture.overSale ? 'Отпусти для продажи' : 'Перетащи сюда'} · {money(Math.max(0, stats.spent - planningStats(sellEquipment(project, gesture.id).project).spent))}</span>}
        </footer>
        {moving && (!moving.preview || moving.preview.error) && <svg className="fiber-planning__drag-icon" data-invalid={!!moving.preview?.error} aria-hidden="true"
          style={{ width: dragIconSize, left: moving.clientX, top: moving.clientY }} viewBox="-3 -3 6 6">
          <PlanningSymbol kind={movingObject?.kind === 'terminal' ? 'terminal' : 'switch'} />
        </svg>}
    </section>}
    {dialogue && currentDialogue && <VNDialogBox key={dialogue.stage + ':' + dialogue.line} thought={{
      speaker: currentDialogue[0], text: currentDialogue[1], label: 'Разговор с Андреем', blocked: paused, onNext: changeDialogue,
    }} />}
  </main>
}
