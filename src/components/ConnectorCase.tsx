import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import { VNDialogBox } from './VNDialogBox'
import { homeHeroSprites } from '../data/heroSprites'
import workplace from '../assets/case-02/workplace.webp'
import engineer from '../assets/case-02/andrey.png'
import ocularBg from '../assets/case-08/ocular-bg.jpg'
import connectorSprite from '../assets/case-08/connector.png'
import clickerSprite from '../assets/case-08/clicker.png'
import wipeSprite from '../assets/case-08/wipe.png'
import { audioManager } from '../engine/audioManager'
import './CallsRestoration.css'
import './ConnectorCase.css'

type LineId = 1 | 2 | 3
type Point = { x: number; y: number }
type Condition = 'dust' | 'oil' | 'wet' | 'crack' | 'clean'
type InitialDefect = 'dust' | 'oil' | 'crack'
type Location = 'panel' | 'desk' | 'scope' | 'tester'
type Phase = 'intro' | 'bench' | 'ocular' | 'debrief'
type DragPiece = { kind: 'line'; id: LineId } | { kind: 'clicker' } | { kind: 'wipe' }
type Props = { paused: boolean; onFinish: () => void }

type LineState = {
  id: LineId
  initial: InitialDefect
  condition: Condition
  location: Location
  inspected: boolean
  smeared: boolean
  scratched: boolean
  replaced: boolean
  resolved: boolean
  initialLoss: number
  measuredLoss?: number | undefined
}

const NORM_LIMIT = 0.5
const SWIPE_THRESHOLD = 28
const lineIds: LineId[] = [1, 2, 3]

const introLines = [
  'Привет! У нас сегодня ручная работа — с узла принесли патч-панель с тремя проблемными линиями. Все три горят красным, абоненты жалуются на обрывы.',
  'В оптике мелочей не бывает: одна пылинка или отпечаток на торце — и сигнал падает. Но не бойся ошибиться, всё можно проверить на приборах.',
  'Сначала вставь коннектор в микроскоп, открой окуляр и наведи резкость. Сухую пыль снимай One-Click клинером, жир — одним плавным проходом спиртовой салфеткой и затем сушкой клинером. Если увидишь трещину — сразу меняй патчкорд.',
  'После очистки прогоняй линию через оранжевый тестер. Как только все три светодиода на панели загорятся зелёным — задача закрыта!',
]

const formatDb = (v: number) => v.toFixed(1).replace('.', ',')
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const position = ({ x, y }: Point) => ({ left: x / 4.8 + '%', top: y / 2.7 + '%' })
const sound = audioManager.playSfx

// Exact measured coordinates on new optic-bench.png (480x270 virtual space)
const panelPorts: Record<LineId, Point> = {
  1: { x: 46, y: 178 },
  2: { x: 68.5, y: 178 },
  3: { x: 91, y: 178 },
}
const panelLeds: Record<LineId, Point> = {
  1: { x: 46, y: 164 },
  2: { x: 68.5, y: 164 },
  3: { x: 91, y: 164 },
}
const deskSpots: Record<LineId, Point> = {
  1: { x: 112, y: 222 },
  2: { x: 168, y: 222 },
  3: { x: 224, y: 222 },
}
const scopeSocket: Point = { x: 240, y: 174 }
const testerPort: Point = { x: 323, y: 90 }
const clickerHome: Point = { x: 400, y: 221 }
const wipeHome: Point = { x: 400, y: 243 }

function createLines(): Record<LineId, LineState> {
  const defects: InitialDefect[] = ['dust', 'oil', 'crack']
  for (let i = defects.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[defects[i], defects[j]] = [defects[j]!, defects[i]!]
  }
  const make = (id: LineId, initial: InitialDefect): LineState => ({
    id,
    initial,
    condition: initial,
    location: 'desk',
    inspected: false,
    smeared: false,
    scratched: false,
    replaced: false,
    resolved: false,
    initialLoss: Number((2.5 + Math.random() * 1.4).toFixed(1)),
  })
  return {
    1: make(1, defects[0]!),
    2: make(2, defects[1]!),
    3: make(3, defects[2]!),
  }
}

/** Draws yellow pixel-art fiber cables from each patch panel port to its pulled-out connector */
function Cables({
  lines,
  drag,
}: {
  lines: Record<LineId, LineState>
  drag?: { piece: DragPiece; point: Point; moved: boolean } | undefined
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, 480, 270)

    for (const id of lineIds) {
      const line = lines[id]
      const isDragged = drag?.piece.kind === 'line' && drag.piece.id === id && drag.moved
      if (line.location === 'panel' && !isDragged) continue

      const origin = panelPorts[id]
      const endPos = isDragged
        ? drag!.point
        : line.location === 'scope'
          ? scopeSocket
          : line.location === 'tester'
            ? testerPort
            : deskSpots[id]
      const inTester = !isDragged && line.location === 'tester'

      const target: Point = inTester ? { x: endPos.x, y: endPos.y - 26 } : { x: endPos.x, y: endPos.y + 18 }

      ctx.beginPath()
      ctx.moveTo(origin.x, origin.y + 4)
      if (inTester) {
        // Arch smoothly along the bottom-left and up around the left side of the tester, never over LCD
        ctx.bezierCurveTo(origin.x, 256, 266, 256, 272, 165)
        ctx.bezierCurveTo(276, 86, target.x - 16, target.y - 28, target.x, target.y)
      } else {
        ctx.bezierCurveTo(origin.x, 248, (origin.x + target.x) / 2, 256, target.x, target.y)
      }

      for (const [width, color] of [[6, '#2b1828'], [3.5, '#e69223'], [1.5, '#ffe17a']] as const) {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke()
      }
    }
  }, [lines, drag])

  return <canvas ref={canvas} width="480" height="270" aria-hidden="true" />
}

export function ConnectorCase({ paused, onFinish }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [introStep, setIntroStep] = useState(0)
  const [debriefStep, setDebriefStep] = useState(0)

  const [lines, setLines] = useState<Record<LineId, LineState>>(() => createLines())
  const [selectedLine, setSelectedLine] = useState<LineId>()
  const [focus, setFocus] = useState(28)
  const [portDirty, setPortDirty] = useState(false)
  const [remarks, setRemarks] = useState<string[]>([])
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'ok' | 'warn' }>()
  const [showGuide, setShowGuide] = useState(false)
  const [drag, setDrag] = useState<{ piece: DragPiece; start: Point; point: Point; moved: boolean }>()

  const swipeRef = useRef<{
    target: LineId | null
    entry: Point | null
    last: Point | null
    dirX: number
    reversals: number
    applied: boolean
  }>({ target: null, entry: null, last: null, dirX: 0, reversals: 0, applied: false })

  const scopedId = lineIds.find((id) => lines[id].location === 'scope')
  const testedId = lineIds.find((id) => lines[id].location === 'tester')
  const allResolved = lineIds.every((id) => lines[id].resolved)
  const sharp = focus >= 78

  function nextHint(): string {
    if (allResolved) return 'Все 3 линии горят зелёным — отличная работа!'
    if (portDirty) return 'Порт тестера испачкан — перетащи One-Click клинер на верхний порт тестера.'
    if (testedId && lines[testedId].measuredLoss === undefined) {
      return `Нажми кнопку ▶ на оранжевом тестере, чтобы замерить линию №${testedId}.`
    }
    if (scopedId) {
      return `Кликни по синему экрану микроскопа, чтобы открыть окуляр и осмотреть линию №${scopedId}.`
    }
    const cleanUntested = lineIds.find((id) => !lines[id].resolved && lines[id].condition === 'clean')
    if (cleanUntested) {
      return `Линия №${cleanUntested} очищена — вставь её в верхний порт тестера и нажми ▶.`
    }
    const inspectedDirty = lineIds.find((id) => !lines[id].resolved && lines[id].inspected)
    if (inspectedDirty) {
      const l = lines[inspectedDirty]
      if (l.condition === 'crack') return `На линии №${inspectedDirty} трещина — вставь в микроскоп и нажми «Заменить патчкорд».`
      if (l.condition === 'oil') return `Линия №${inspectedDirty}: проведи спиртовой салфеткой в одну сторону, затем суши клинером.`
      if (l.condition === 'wet') return `Линия №${inspectedDirty}: осталась влага — щёлкни One-Click клинером.`
      return `Линия №${inspectedDirty}: перетащи One-Click клинер на коннектор, чтобы снять пыль.`
    }
    const nextUnresolved = lineIds.find((id) => !lines[id].resolved)
    return `Перетащи или кликни коннектор №${nextUnresolved ?? 1} и вставь его в круглое гнездо микроскопа.`
  }

  useEffect(() => {
    if (paused) setDrag(undefined)
  }, [paused])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(undefined), 3500)
    return () => window.clearTimeout(t)
  }, [toast])

  // When all 3 lines turn green, smoothly transition to Andrey's debrief
  useEffect(() => {
    if (!allResolved || (phase !== 'bench' && phase !== 'ocular')) return
    const t = window.setTimeout(() => {
      setDebriefStep(0)
      setPhase('debrief')
    }, 950)
    return () => window.clearTimeout(t)
  }, [allResolved, phase])

  function notify(text: string, tone: 'info' | 'ok' | 'warn' = 'info') {
    setToast({ text, tone })
  }

  function addRemark(text: string) {
    setRemarks((prev) => (prev.includes(text) ? prev : [...prev, text]))
  }

  function stagePoint(event: PointerEvent<HTMLElement>): Point {
    const stage = event.currentTarget.closest('.bench-stage')!.getBoundingClientRect()
    return {
      x: ((event.clientX - stage.left) * 480) / stage.width,
      y: ((event.clientY - stage.top) * 270) / stage.height,
    }
  }

  function connectorPos(id: LineId): Point {
    if (drag?.piece.kind === 'line' && drag.piece.id === id && drag.moved) return drag.point
    const loc = lines[id].location
    if (loc === 'scope') return scopeSocket
    if (loc === 'tester') return testerPort
    if (loc === 'desk') return deskSpots[id]
    return panelPorts[id]
  }

  function moveLineTo(id: LineId, dest: Location) {
    setLines((prev) => {
      const next = { ...prev }
      // If another line is occupying scope or tester, return it to desk
      if (dest === 'scope' || dest === 'tester') {
        for (const other of lineIds) {
          if (other !== id && next[other].location === dest) {
            next[other] = { ...next[other], location: 'desk' }
          }
        }
      }
      const cur = next[id]
      next[id] = {
        ...cur,
        location: dest,
        inspected: dest === 'scope' ? true : cur.inspected,
        measuredLoss: dest === 'tester' ? undefined : cur.measuredLoss,
      }
      return next
    })
    setSelectedLine(undefined)
    sound('switch')

    if (dest === 'scope') {
      setFocus(lines[id].inspected ? 88 : 28)
    } else if (dest === 'tester') {
      const c = lines[id].condition
      if (c !== 'clean' && c !== 'crack') {
        setPortDirty(true)
        addRemark(`Грязный коннектор линии №${id} испачкал порт тестера.`)
        notify(`Грязный коннектор №${id} испачкал порт тестера! Очисти порт клинером.`, 'warn')
      }
    }
  }

  function applyClicker(target: LineId) {
    const line = lines[target]
    sound('switch')
    if (line.condition === 'clean') {
      notify(`Коннектор №${target} уже чист.`, 'ok')
      return
    }
    if (line.condition === 'crack') {
      addRemark(`Попытка очистить треснувший торец на линии №${target}.`)
      setLines((prev) => ({ ...prev, [target]: { ...prev[target], scratched: true } }))
      notify(`На линии №${target} трещина — клинер не поможет, замени патчкорд в окуляре.`, 'warn')
      return
    }
    if (line.condition === 'dust' || line.condition === 'wet') {
      sound('brush')
      setLines((prev) => ({
        ...prev,
        [target]: { ...prev[target], condition: 'clean', measuredLoss: undefined },
      }))
      notify(`Щелчок! Коннектор №${target} обработан. Проверь в окуляре и на тестере.`, 'ok')
      return
    }
    if (line.condition === 'oil') {
      addRemark(`Сухой клинер по жиру на линии №${target} (размазал след).`)
      setLines((prev) => ({ ...prev, [target]: { ...prev[target], smeared: true } }))
      notify(`Сухой клинер размазал жир на №${target}! Сначала проход спиртовой салфеткой.`, 'warn')
    }
  }

  function applyWipe(target: LineId) {
    const line = lines[target]
    sound('brush')
    if (line.condition === 'oil') {
      setLines((prev) => ({
        ...prev,
        [target]: { ...prev[target], condition: 'wet', smeared: false, measuredLoss: undefined },
      }))
      notify(`Жир на №${target} снят — теперь просуши One-Click клинером.`, 'ok')
    } else if (line.condition === 'dust') {
      setLines((prev) => ({
        ...prev,
        [target]: { ...prev[target], condition: 'wet', measuredLoss: undefined },
      }))
      notify(`Салфетка намочила пыль на №${target} — просуши клинером.`, 'info')
    } else if (line.condition === 'crack') {
      addRemark(`Попытка протереть треснувший торец на линии №${target}.`)
      notify(`Спирт не лечит трещину на №${target} — замени патчкорд в окуляре.`, 'warn')
    } else if (line.condition === 'clean') {
      setLines((prev) => ({ ...prev, [target]: { ...prev[target], condition: 'wet', measuredLoss: undefined } }))
      notify(`Осталась влага на №${target} — просуши клинером.`, 'info')
    } else {
      notify(`Торец №${target} уже влажный — просуши клинером.`, 'info')
    }
  }

  function onPieceDown(piece: DragPiece, event: PointerEvent<HTMLButtonElement>) {
    if (paused || !event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const pt = stagePoint(event)
    setDrag({ piece, start: pt, point: pt, moved: false })
    swipeRef.current = { target: null, entry: null, last: pt, dirX: 0, reversals: 0, applied: false }
  }

  function onPieceMove(event: PointerEvent<HTMLButtonElement>) {
    if (!drag || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    const pt = stagePoint(event)
    const moved = drag.moved || distance(pt, drag.start) > 5
    setDrag({ ...drag, point: pt, moved })

    // Alcohol wipe: detect single-direction swipe vs back-and-forth scrubbing
    if (drag.piece.kind === 'wipe' && moved) {
      const hit = lineIds.find((id) => lines[id].location !== 'panel' && distance(pt, connectorPos(id)) < 32) ?? null
      if (!hit) {
        if (swipeRef.current.target) {
          swipeRef.current = { target: null, entry: null, last: pt, dirX: 0, reversals: 0, applied: false }
        }
        return
      }
      if (swipeRef.current.target !== hit) {
        swipeRef.current = { target: hit, entry: pt, last: pt, dirX: 0, reversals: 0, applied: false }
      }
      if (!swipeRef.current.applied && swipeRef.current.entry && swipeRef.current.last) {
        const dx = pt.x - swipeRef.current.last.x
        if (Math.abs(dx) > 3) {
          const sign = Math.sign(dx)
          if (swipeRef.current.dirX !== 0 && sign !== swipeRef.current.dirX) {
            swipeRef.current.reversals += 1
          }
          swipeRef.current.dirX = sign
        }
        swipeRef.current.last = pt

        if (swipeRef.current.reversals >= 2) {
          swipeRef.current.applied = true
          if (lines[hit].condition === 'dust') {
            sound('ui_click')
            addRemark(`Трение салфеткой туда-сюда по пыли поцарапало стекло линии №${hit}.`)
            setLines((prev) => ({
              ...prev,
              [hit]: { ...prev[hit], condition: 'crack', scratched: true, measuredLoss: undefined },
            }))
            notify(`Не три туда-сюда по пыли — стекло №${hit} поцарапано! Теперь только замена.`, 'warn')
          } else {
            applyWipe(hit)
          }
          return
        }

        if (distance(pt, swipeRef.current.entry) >= SWIPE_THRESHOLD) {
          swipeRef.current.applied = true
          applyWipe(hit)
        }
      }
    }
  }

  function onPieceUp(event: PointerEvent<HTMLButtonElement>) {
    if (!drag) return
    const at = stagePoint(event)
    const { piece, moved } = drag
    setDrag(undefined)

    if (piece.kind === 'line') {
      const id = piece.id
      if (!moved) {
        // Hybrid click control
        if (lines[id].location === 'panel') {
          moveLineTo(id, 'desk')
          setSelectedLine(id)
        } else if (selectedLine === id) {
          setSelectedLine(undefined)
        } else {
          setSelectedLine(id)
          sound('ui_click')
        }
        return
      }
      if (distance(at, scopeSocket) < 36) {
        moveLineTo(id, 'scope')
        return
      }
      if (distance(at, testerPort) < 34) {
        moveLineTo(id, 'tester')
        return
      }
      if (distance(at, panelPorts[id]) < 24) {
        moveLineTo(id, 'panel')
        return
      }
      moveLineTo(id, 'desk')
      return
    }

    if (piece.kind === 'clicker') {
      const hitLine = lineIds.find((id) => lines[id].location !== 'panel' && distance(at, connectorPos(id)) < 34)
      if (hitLine) {
        applyClicker(hitLine)
        return
      }
      if (portDirty && distance(at, testerPort) < 32) {
        sound('switch')
        sound('brush')
        setPortDirty(false)
        notify('Порт тестера очищен One-Click клинером.', 'ok')
        return
      }
      if (!moved && selectedLine && lines[selectedLine].location !== 'panel') {
        applyClicker(selectedLine)
      }
      return
    }

    if (piece.kind === 'wipe' && !swipeRef.current.applied) {
      const hitLine = lineIds.find((id) => lines[id].location !== 'panel' && distance(at, connectorPos(id)) < 34)
      if (hitLine) {
        notify('Проведи спиртовой салфеткой один плавный проход в одну сторону.', 'info')
      }
    }
  }

  function runMeasurement() {
    if (!testedId) {
      notify('Подключи коннектор любой линии к верхнему порту тестера.', 'info')
      return
    }
    sound('phone_tap')
    const line = lines[testedId]
    let loss = 0.2 + Math.random() * 0.2
    if (line.condition === 'dust') loss += 1.3
    if (line.condition === 'oil') loss += line.smeared ? 2.0 : 1.5
    if (line.condition === 'wet') loss += 0.9
    if (line.condition === 'crack') loss += 1.9
    if (portDirty) loss += 0.8
    const rounded = Number(loss.toFixed(1))

    const ok = rounded <= NORM_LIMIT
    setLines((prev) => ({
      ...prev,
      [testedId]: {
        ...prev[testedId],
        measuredLoss: rounded,
        resolved: ok ? true : prev[testedId].resolved,
      },
    }))

    if (ok) {
      notify(`Линия №${testedId}: ${formatDb(rounded)} дБ — норма! Светодиод зелёный.`, 'ok')
    } else if (portDirty) {
      notify(`Линия №${testedId}: ${formatDb(rounded)} дБ. Очисти испачканный порт тестера клинером!`, 'warn')
    } else {
      notify(`Линия №${testedId}: ${formatDb(rounded)} дБ (выше нормы). Проверь торец в окуляре.`, 'warn')
    }
  }

  function replaceScopedPatchcord() {
    if (!scopedId) return
    const line = lines[scopedId]
    sound('switch')
    if (line.condition !== 'crack') {
      addRemark(`Лишний расход запасного патчкорда на линии №${scopedId} (можно было очистить).`)
    }
    setLines((prev) => ({
      ...prev,
      [scopedId]: {
        ...prev[scopedId],
        condition: 'clean',
        replaced: true,
        resolved: true,
        location: 'desk',
        measuredLoss: 0.3,
      },
    }))
    setPhase('bench')
    notify(`Патчкорд линии №${scopedId} заменён на новый. Светодиод зелёный.`, 'ok')
  }

  // --- INTRO DIALOGUE ---
  if (phase === 'intro') {
    return (
      <main className="restoration-case" data-phase="briefing">
        <div className="restoration-office">
          <div className="restoration-office__frame">
            <img className="restoration-office__background" src={workplace} alt="" />
            <img className="restoration-office__hero" src={homeHeroSprites.seatedBack} alt="Стажёр" />
            <img className="restoration-office__background restoration-office__chair" src={workplace} alt="" />
            <img className="restoration-office__andrey" src={engineer} alt="Андрей" />
          </div>
        </div>
        <VNDialogBox
          key={introStep}
          thought={{
            speaker: 'Андрей',
            label: 'Инструктаж',
            text: introLines[introStep]!,
            blocked: paused,
            onNext: () => {
              if (introStep + 1 < introLines.length) setIntroStep(introStep + 1)
              else setPhase('bench')
            },
          }}
        />
      </main>
    )
  }

  // --- ANDREY DEBRIEF DIALOGUE (ends case directly) ---
  if (phase === 'debrief') {
    const debriefLines =
      remarks.length === 0
        ? [
            'Все три светодиода зелёные, и ни одного замечания по технике — чистая, ювелирная работа!',
            'В оптике аккуратность решает всё: один неверный шаг может поцарапать торец или испачкать порт. Ты справился отлично — увидимся на следующей задаче!',
          ]
        : [
            'Все три линии снова в строю — молодец, что довёл патч-панель до зелёного.',
            `На будущее запомни один момент: ${remarks[0]} В оптике такие мелочи быстро учат внимательности. А сегодня ты справился — увидимся на следующей задаче!`,
          ]
    return (
      <main className="restoration-case" data-phase="briefing">
        <div className="restoration-office">
          <div className="restoration-office__frame">
            <img className="restoration-office__background" src={workplace} alt="" />
            <img className="restoration-office__hero" src={homeHeroSprites.seatedBack} alt="Стажёр" />
            <img className="restoration-office__background restoration-office__chair" src={workplace} alt="" />
            <img className="restoration-office__andrey" src={engineer} alt="Андрей" />
          </div>
        </div>
        <VNDialogBox
          key={debriefStep}
          thought={{
            speaker: 'Андрей',
            label: 'Разбор работы',
            text: debriefLines[debriefStep]!,
            blocked: paused,
            onNext: () => {
              if (debriefStep + 1 < debriefLines.length) setDebriefStep(debriefStep + 1)
              else onFinish()
            },
          }}
        />
      </main>
    )
  }

  // --- SCENE 2: FULL-SCREEN PIXEL-ART MICROSCOPE OCULAR ---
  if (phase === 'ocular' && scopedId) {
    const line = lines[scopedId]
    return (
      <main className="bench ocular-scene">
        <fieldset disabled={paused}>
          <div
            className="ocular-stage"
            style={{ backgroundImage: `url(${ocularBg})` }}
            onWheel={(e: WheelEvent<HTMLDivElement>) => setFocus((f) => clamp(f + (e.deltaY < 0 ? 10 : -10), 0, 100))}
          >
            {/* Circular optical lens interior (aligned to ocular-bg.png center viewport) */}
            <div className="ocular-lens">
              <div
                className="ferrule-pixel"
                style={{ filter: sharp ? 'none' : `blur(${(82 - focus) / 14}cqw)` }}
              >
                <div className="ferrule-ring" />
                <div className="ferrule-core" />
                {line.condition === 'dust' && (
                  <div className="px-dust" aria-hidden="true">
                    <i style={{ left: '34%', top: '35%' }} />
                    <i style={{ left: '62%', top: '41%' }} />
                    <i style={{ left: '49%', top: '55%' }} />
                    <i style={{ left: '38%', top: '67%' }} />
                    <i style={{ left: '64%', top: '64%' }} />
                  </div>
                )}
                {line.condition === 'oil' && (
                  <div className="px-oil" data-smeared={line.smeared} aria-hidden="true" />
                )}
                {line.condition === 'wet' && <div className="px-wet" aria-hidden="true" />}
                {line.condition === 'crack' && (
                  <svg className="px-crack-svg" viewBox="0 0 100 100" aria-hidden="true">
                    {/* Bright glass refraction edge */}
                    <path
                      d="M18 72 L31 61 L39 63 L48 51 L56 49 L67 36 L83 28 M48 51 L52 62 L58 67 M39 63 L33 74 M56 49 L62 47 L69 52"
                      fill="none"
                      stroke="#e8f6ff"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.8"
                      transform="translate(0.9, 0.9)"
                    />
                    {/* Dark fractured glass main crack & branches */}
                    <path
                      d="M18 72 L31 61 L39 63 L48 51 L56 49 L67 36 L83 28"
                      fill="none"
                      stroke="#141926"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M48 51 L52 62 L58 67 M39 63 L33 74 M56 49 L62 47 L69 52 M31 61 L27 52"
                      fill="none"
                      stroke="#1e2638"
                      strokeWidth="1.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Small glass chip near the core */}
                    <polygon points="46,50 51,48 50,54 45,53" fill="#182030" stroke="#d8f0ff" strokeWidth="0.6" />
                    {line.scratched && (
                      <path
                        d="M22 38 L37 47 L49 51 L63 59 L79 65 M49 51 L43 38 L46 26"
                        fill="none"
                        stroke="#141926"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </svg>
                )}
              </div>
            </div>

            {/* Left panel info */}
            <div className="ocular-left">
              <div className="ocular-tag">ЛИНИЯ №{scopedId}</div>
              <div className="ocular-loss">ЗАЯВКА: {formatDb(line.initialLoss)} дБ</div>
              <div className="ocular-tip">
                Покрути фокус (ползунок или колесо мыши). Чистка выполняется на столе; при трещине — замени патчкорд.
              </div>
            </div>

            {/* Right panel controls (focus + replace + back to bench) */}
            <div className="ocular-right">
              <label className="ocular-focus">
                <span>ФОКУС {sharp ? '· OK' : ''}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focus}
                  onChange={(e) => setFocus(Number(e.target.value))}
                />
              </label>

              <button type="button" className="ocular-btn warn" onClick={replaceScopedPatchcord}>
                Заменить патчкорд
              </button>

              <button type="button" className="ocular-btn primary" onClick={() => setPhase('bench')}>
                ← К столу
              </button>
            </div>
          </div>
        </fieldset>
      </main>
    )
  }

  // --- SCENE 1: WORKBENCH ---
  const activeLineId = drag?.piece.kind === 'line' && drag.moved ? drag.piece.id : selectedLine
  const testedLine = testedId ? lines[testedId] : undefined

  return (
    <main className="bench">
      <fieldset disabled={paused}>
        <div className="bench-stage">
          {/* Dynamic step-by-step hint pill at top-left */}
          <div className="bench-guide-bar">{nextHint()}</div>

          {/* Patch panel LEDs */}
          {lineIds.map((id) => (
            <div
              key={`led-${id}`}
              className="panel-led"
              data-ok={lines[id].resolved}
              style={position(panelLeds[id])}
              title={`Линия №${id}`}
            />
          ))}

          {/* Patch panel ports (click to pull out line or return selected line) */}
          {lineIds.map((id) => {
            const inPanel = lines[id].location === 'panel'
            return (
              <button
                key={`port-${id}`}
                type="button"
                className="panel-port-btn"
                aria-label={`Порт линии №${id}`}
                data-empty={!inPanel}
                data-ok={lines[id].resolved}
                style={position(panelPorts[id])}
                onClick={() => {
                  if (inPanel) {
                    moveLineTo(id, 'desk')
                    setSelectedLine(id)
                  } else if (selectedLine === id) {
                    moveLineTo(id, 'panel')
                  }
                }}
              >
                {id}
              </button>
            )
          })}

          {/* Microscope blue monitor screen — UI lives inside screen! */}
          <button
            type="button"
            className="scope-screen"
            data-ready={Boolean(scopedId)}
            onClick={() => {
              if (scopedId) setPhase('ocular')
              else if (selectedLine) {
                moveLineTo(selectedLine, 'scope')
                setPhase('ocular')
              }
            }}
          >
            {scopedId ? (
              <span className="scope-screen-inner">
                <strong>ЛИНИЯ №{scopedId}</strong>
                <small>Открыть окуляр ▶</small>
              </span>
            ) : (
              <span className="scope-screen-idle">
                {selectedLine ? `Вставить №${selectedLine}` : 'Вставь коннектор'}
              </span>
            )}
          </button>

          {/* Microscope socket */}
          <button
            type="button"
            className="socket-hit"
            aria-label="Гнездо микроскопа"
            data-target={Boolean(activeLineId)}
            style={position(scopeSocket)}
            onClick={() => {
              if (selectedLine) moveLineTo(selectedLine, 'scope')
              else if (scopedId) setPhase('ocular')
            }}
          />

          {/* Tester single top port */}
          <button
            type="button"
            className="socket-hit"
            aria-label="Порт тестера"
            data-target={Boolean(activeLineId)}
            data-dirty={portDirty}
            style={position(testerPort)}
            onClick={() => {
              if (selectedLine) moveLineTo(selectedLine, 'tester')
            }}
          />

          {/* Tester green LCD (UI inside instrument screen) */}
          <div className="tester-lcd">
            <output
              data-ok={testedLine?.measuredLoss !== undefined && testedLine.measuredLoss <= NORM_LIMIT}
              data-warn={testedLine?.measuredLoss !== undefined && testedLine.measuredLoss > NORM_LIMIT}
            >
              {testedLine?.measuredLoss !== undefined
                ? `${formatDb(testedLine.measuredLoss)} дБ`
                : testedId
                  ? `№${testedId} ГОТ`
                  : '— —'}
            </output>
          </div>

          {/* Tester middle play button */}
          <button
            type="button"
            className="tester-btn"
            data-ready={Boolean(testedId && testedLine?.measuredLoss === undefined)}
            aria-label="Запустить замер на тестере"
            onClick={runMeasurement}
          >
            ▶
          </button>

          {/* Yellow optical cables behind sprites & LCD */}
          <Cables lines={lines} drag={drag} />

          {/* Pulled-out pixel-art PNG connector sprites */}
          {lineIds.map((id) => {
            const line = lines[id]
            const isDragged = drag?.piece.kind === 'line' && drag.piece.id === id && drag.moved
            if (line.location === 'panel' && !isDragged) return null
            const inTester = line.location === 'tester' && !isDragged
            return (
              <button
                key={`conn-${id}`}
                type="button"
                className="sprite-btn connector-btn"
                aria-label={`Коннектор линии №${id}`}
                data-held={isDragged}
                data-selected={selectedLine === id}
                data-tester={inTester}
                style={position(connectorPos(id))}
                onPointerDown={(e) => onPieceDown({ kind: 'line', id }, e)}
                onPointerMove={onPieceMove}
                onPointerUp={onPieceUp}
                onPointerCancel={() => setDrag(undefined)}
              >
                <img src={connectorSprite} alt="" draggable={false} />
                <span className="conn-num" data-ok={line.resolved}>{id}</span>
              </button>
            )
          })}

          {/* Real pixel-art PNG tools on the silicone mat */}
          <button
            type="button"
            className="sprite-btn clicker-btn"
            aria-label="One-Click клинер"
            title="One-Click клинер (сухая пыль и сушка)"
            data-held={drag?.piece.kind === 'clicker' && drag.moved}
            style={position(drag?.piece.kind === 'clicker' && drag.moved ? drag.point : clickerHome)}
            onPointerDown={(e) => onPieceDown({ kind: 'clicker' }, e)}
            onPointerMove={onPieceMove}
            onPointerUp={onPieceUp}
            onPointerCancel={() => setDrag(undefined)}
          >
            <img src={clickerSprite} alt="One-Click клинер" draggable={false} />
            <span className="tool-tag">Клинер</span>
          </button>

          <button
            type="button"
            className="sprite-btn wipe-btn"
            aria-label="Спиртовая салфетка"
            title="Спиртовая салфетка (один плавный проход по жиру)"
            data-held={drag?.piece.kind === 'wipe' && drag.moved}
            style={position(drag?.piece.kind === 'wipe' && drag.moved ? drag.point : wipeHome)}
            onPointerDown={(e) => onPieceDown({ kind: 'wipe' }, e)}
            onPointerMove={onPieceMove}
            onPointerUp={onPieceUp}
            onPointerCancel={() => setDrag(undefined)}
          >
            <img src={wipeSprite} alt="Спиртовая салфетка" draggable={false} />
            <span className="tool-tag">Спирт</span>
          </button>

          {/* Discreet corner help button */}
          <button
            type="button"
            className="corner-help"
            aria-label="Памятка"
            onClick={() => setShowGuide((v) => !v)}
          >
            ?
          </button>

          {toast && (
            <div className="bench-toast" data-tone={toast.tone} role="status">
              {toast.text}
            </div>
          )}
        </div>

        {/* Optional compact guide */}
        {showGuide && (
          <div className="bench-overlay" onClick={() => setShowGuide(false)}>
            <article role="dialog" aria-label="Памятка оптика" onClick={(e) => e.stopPropagation()}>
              <h1>Памятка оптика</h1>
              <ul className="report-list">
                <li><strong>Вытяни линию №1, №2 или №3</strong> с патч-панели (клик или перетаскивание).</li>
                <li><strong>Вставь в микроскоп</strong> и кликни по синему экрану — откроется окуляр. Наведи фокус.</li>
                <li><strong>Сухая пыль</strong> → щелчок синим <em>One-Click клинером</em> на столе.</li>
                <li><strong>Жир</strong> → один плавный проход <em>спиртовой салфеткой</em> + сушка <em>клинером</em>.</li>
                <li><strong>Трещина</strong> → не чисти, нажми <em>«Заменить патчкорд»</em> в окуляре.</li>
                <li><strong>Проверка</strong> → вставь чистый коннектор в оранжевый тестер и нажми <strong>▶</strong>.</li>
              </ul>
              <div className="overlay-actions">
                <button type="button" className="primary" onClick={() => setShowGuide(false)}>
                  Понятно
                </button>
              </div>
            </article>
          </div>
        )}

      </fieldset>
    </main>
  )
}
