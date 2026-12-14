import { useLayoutEffect, useRef } from 'react'
import './RoomLighting.css'

const width = 480
const height = 240
const fadeDuration = 240

type LightSwitch = 'always' | 'desk' | 'bedside' | 'never'

interface LightArea {
  readonly x: number
  readonly y: number
  readonly radiusX: number
  readonly radiusY: number
  readonly strength?: number
  readonly tint?: string
  readonly switch: LightSwitch
}

interface LightingConfig {
  readonly ambient: string
  readonly lamps: readonly LightArea[]
  readonly fixtures: readonly {
    readonly switch: LightSwitch
    readonly points: readonly [readonly [number, number], ...(readonly [number, number])[]]
  }[]
}

function paintLightArea(context: CanvasRenderingContext2D, area: LightArea, opacity: number, color: string) {
  if (opacity <= 0) return
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1)
  gradient.addColorStop(0, color)
  gradient.addColorStop(.33, color)
  gradient.addColorStop(1, 'transparent')

  context.save()
  context.translate(area.x * width / 100, area.y * height / 100)
  context.scale(area.radiusX * width / 100, area.radiusY * height / 100)
  context.globalAlpha = opacity
  context.fillStyle = gradient
  context.fillRect(-1, -1, 2, 2)
  context.restore()
}

function drawLighting(context: CanvasRenderingContext2D, config: LightingConfig, deskLevel: number, bedsideLevel: number) {
  const power = (mode: LightSwitch) => mode === 'always' ? 1 : mode === 'desk' ? deskLevel : mode === 'bedside' ? bedsideLevel : 0
  context.clearRect(0, 0, width, height)
  context.fillStyle = config.ambient
  context.fillRect(0, 0, width, height)
  context.globalCompositeOperation = 'destination-out'
  for (const lamp of config.lamps) paintLightArea(context, lamp, power(lamp.switch) * (lamp.strength ?? 1), '#000')
  context.globalCompositeOperation = 'source-over'
  for (const lamp of config.lamps) {
    if (lamp.tint) paintLightArea(context, lamp, power(lamp.switch), lamp.tint)
  }
  context.globalAlpha = 1
}

export function RoomLighting({ config, deskLampOn, bedsideLampOn, lampOffPatch, fixtureTexture }: {
  config: LightingConfig
  deskLampOn: boolean
  bedsideLampOn: boolean
  lampOffPatch?: string
  fixtureTexture?: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const patch = useRef<HTMLImageElement>(null)
  const levels = useRef([Number(deskLampOn), Number(bedsideLampOn)] as const)

  useLayoutEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    const target = [Number(deskLampOn), Number(bedsideLampOn)] as const
    const start = levels.current
    const renderFrame = ([desk, bedside]: readonly [number, number]) => {
      if (patch.current) patch.current.style.opacity = String(1 - desk)
      drawLighting(context, config, desk, bedside)
    }
    renderFrame(start)
    if (start[0] === target[0] && start[1] === target[1]) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      levels.current = target
      renderFrame(target)
      return
    }

    let frameId: number
    const startedAt = performance.now()
    const frame = (timestamp: number) => {
      const elapsed = Math.min(1, Math.max(0, (timestamp - startedAt) / fadeDuration))
      const progress = 1 - (1 - elapsed) ** 2
      levels.current = [start[0] + (target[0] - start[0]) * progress, start[1] + (target[1] - start[1]) * progress]
      renderFrame(levels.current)
      if (elapsed < 1) frameId = requestAnimationFrame(frame)
    }
    frameId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(frameId)
  }, [config, deskLampOn, bedsideLampOn, lampOffPatch])

  return (
    <>
      {lampOffPatch && <img ref={patch} className="room-lighting__patch" src={lampOffPatch}
        alt="" draggable={false} aria-hidden="true" />}
      {fixtureTexture && config.fixtures.map(({ switch: lightSwitch, points }, index) => (
        <img key={index} className="room-lighting__fixture" src={fixtureTexture} alt=""
          draggable={false} aria-hidden="true"
          data-fixture={lightSwitch}
          data-lit={lightSwitch === 'always' || (lightSwitch === 'desk' && deskLampOn)
            || (lightSwitch === 'bedside' && bedsideLampOn)}
          style={{
            clipPath: lightSwitch === 'bedside' ? undefined
              : `polygon(${points.map(([x, y]) => `${x}% ${y}%`).join(', ')})`,
          }} />
      ))}
      <canvas ref={canvas} className="room-lighting" width={width} height={height} aria-hidden="true" />
    </>
  )
}
