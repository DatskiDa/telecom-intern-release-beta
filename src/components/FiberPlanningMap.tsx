import { planningMap } from '../data/fiberPlanning'

export type PlanningSymbolKind = 'terminal' | 'switch' | 'cable' | 'house' | 'main' | 'backbone' | 'source' | 'junction'

/** Small plan-view symbol centered at the origin of the map SVG. */
export function PlanningSymbol({ kind }: { kind: PlanningSymbolKind }) {
  return (
    <g className={`fiber-planning-symbol fiber-planning-symbol--${kind}`} aria-hidden="true">
      {kind === 'terminal' && <>
        <rect x="-2.15" y="-1.55" width="4.3" height="3.1" rx=".35" />
        <path d="M -1 -0.5 H 1 M -1 0.5 H 1" />
        <circle cx="-2.4" cy="0" r=".38" /><circle cx="2.4" cy="0" r=".38" />
      </>}
      {kind === 'switch' && <>
        <rect x="-2.65" y="-1.8" width="5.3" height="3.6" rx=".55" />
        <path d="M -1.35 0 H 1.35 M 0 -0.8 V 0.8" />
        <circle cx="-2.85" cy="0" r=".36" /><circle cx="2.85" cy="-1.05" r=".36" />
        <circle cx="2.85" cy="1.05" r=".36" />
      </>}
      {kind === 'cable' && <>
        <path d="M -3 1.65 C -1.5 1.65 -1.35 -1.65 0 -1.65 S 1.5 1.65 3 1.65" />
        <circle cx="-3" cy="1.65" r=".52" />
        <circle cx="3" cy="1.65" r=".52" />
      </>}
      {kind === 'house' && <>
        <path d="M -2.35 -0.1 L 0 -2.05 L 2.35 -0.1 V 2 H -2.35 Z" />
        <path d="M -0.55 2 V 0.55 H 0.55 V 2 M -1.45 0 H -0.95 M 0.95 0 H 1.45" />
      </>}
      {(kind === 'main' || kind === 'backbone' || kind === 'source') && <>
        <circle r="2.35" />
        <circle r="1.1" />
        <path d="M -3.2 0 H -1.15 M 1.15 0 H 3.2 M 0 -3.2 V -1.15 M 0 1.15 V 3.2" />
        <circle r=".3" />
      </>}
      {kind === 'junction' && <>
        <path d="M -2.5 0 H 2.5 M 0 -2.5 V 2.5" />
        <circle r="1.25" />
        <circle r=".32" />
      </>}
    </g>
  )
}

/** Static map artwork. Interactive nodes, equipment and cables belong to the overlay SVG. */
export function FiberPlanningMap() {
  const spine = [
    planningMap.nodes.find((node) => node.id === 'main-west')!,
    planningMap.nodes.find((node) => node.id === 'junction-west')!,
    planningMap.nodes.find((node) => node.id === 'main-north')!,
    planningMap.nodes.find((node) => node.id === 'junction-center')!,
    planningMap.nodes.find((node) => node.id === 'junction-east')!,
    planningMap.nodes.find((node) => node.id === 'main-east')!,
  ]

  return (
    <g className="fiber-planning-map" aria-hidden="true">
      <defs>
        <pattern id="fiber-planning-grid-small" width={planningMap.grid} height={planningMap.grid} patternUnits="userSpaceOnUse">
          <circle cx=".35" cy=".35" r=".18" className="fiber-planning-map__fine-grid" />
        </pattern>
        <pattern id="fiber-planning-grid-large" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 10 0 L 0 0 0 10" className="fiber-planning-map__major-grid" />
        </pattern>
        <pattern id="fiber-planning-water-hatch" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
          <path d="M 0 0 V 2.2" className="fiber-planning-map__water-line" />
        </pattern>
      </defs>

      <rect width={planningMap.width} height={planningMap.height} className="fiber-planning-map__paper" />
      <rect width={planningMap.width} height={planningMap.height} fill="url(#fiber-planning-grid-small)" />
      <rect width={planningMap.width} height={planningMap.height} fill="url(#fiber-planning-grid-large)" />

      <g className="fiber-planning-map__frame">
        <path d="M 3 8 V 3 H 8 M 172 3 H 177 V 8 M 177 72 V 77 H 172 M 8 77 H 3 V 72" />
        <path d="M 7 11 V 69 M 173 11 V 69" className="fiber-planning-map__frame-inner" />
        <text x="5" y="6">СХЕМА СЕТИ · 01</text>
      </g>

      <g className="fiber-planning-map__roads">
        {planningMap.roads.map((road, index) => {
          const d = road.map((point, pointIndex) => `${pointIndex === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
          return <g key={index}>
            <path d={d} className="fiber-planning-map__road-edge" />
            <path d={d} className="fiber-planning-map__road" />
            <path d={d} className="fiber-planning-map__road-center" />
          </g>
        })}
      </g>

      <g className="fiber-planning-map__water">
        {planningMap.water.map((polygon, index) => {
          const points = polygon.map(({ x, y }) => `${x},${y}`).join(' ')
          const center = polygon.reduce((sum, point) => ({ x: sum.x + point.x / polygon.length, y: sum.y + point.y / polygon.length }), { x: 0, y: 0 })
          return <g key={index}>
            <polygon points={points} className="fiber-planning-map__pond" />
            <polygon points={points} fill="url(#fiber-planning-water-hatch)" />
            <polygon points={points} className="fiber-planning-map__water-boundary" />
            <path d={`M ${center.x - 3} ${center.y} H ${center.x + 3} M ${center.x - 1.8} ${center.y + 1.5} H ${center.x + 2.2}`}
              className="fiber-planning-map__water-contour" />
            {index === 0 && <text className="fiber-planning-map__pond-label" x={center.x} y={center.y - 1} textAnchor="middle">ПРУД</text>}
            {index > 0 && <text x={center.x} y={center.y} textAnchor="middle">ВОДА</text>}
          </g>
        })}
      </g>

      <g className="fiber-planning-map__buildings">
        {planningMap.buildings.map(({ x, y, width, height }, index) => (
          <g key={index} className="fiber-planning-map__building">
            <rect x={x} y={y} width={width} height={height} rx=".35" />
            <rect x={x + 1} y={y + 1} width={width - 2} height={height - 2} rx=".2" className="fiber-planning-map__building-inner" />
            <path d={`M ${x + width * .33} ${y + 1} V ${y + height - 1} M ${x + width * .66} ${y + 1} V ${y + height - 1} M ${x + 1} ${y + height * .5} H ${x + width - 1}`} />
            <path d={`M ${x + width * .5} ${y + height - 1} v -2 h ${width * .12}`} className="fiber-planning-map__building-door" />
          </g>
        ))}
      </g>

      <g className="fiber-planning-map__magistral">
        <path d={spine.map(({ x, y }, index) => `${index ? 'L' : 'M'} ${x} ${y}`).join(' ')} className="fiber-planning-map__magistral-line" />
        <path d={spine.map(({ x, y }, index) => `${index ? 'L' : 'M'} ${x} ${y}`).join(' ')} className="fiber-planning-map__magistral-highlight" />
        <text x="4" y="37">МАГИСТРАЛЬ</text>
      </g>

      <g className="fiber-planning-map__annotations">
        <path d="M 96 62 H 112" />
        <text className="fiber-planning-map__pond-label" x="104" y="61" textAnchor="middle">ПРОЛЁТ ДО 60 М</text>
      </g>
    </g>
  )
}
