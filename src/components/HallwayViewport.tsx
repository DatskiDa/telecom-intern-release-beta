import type { CSSProperties, ReactNode } from 'react'
import { hallwayLighting } from '../data/roomLighting'
import { RoomLighting } from './RoomLighting'
import oliveCoat from '../assets/hallway/coat-olive.png'
import rustCoat from '../assets/hallway/coat-rust.png'
import heroCoat from '../assets/hallway/coat-hero.png'
import './HallwayViewport.css'

export function HallwayViewport({ active, x, children, showHeroCoat = true }: {
  active: boolean; x: number; children: ReactNode; showHeroCoat?: boolean
}) {
  if (!active) return <>{children}</>
  const lampExposure = Math.max(0, ...hallwayLighting.lamps.map(
    (lamp) => 1 - Math.abs(x - lamp.x) / lamp.radiusX,
  ))

  return (
    <div className="hallway-world" style={{
      '--hallway-player-x': `${x}%`,
      '--hallway-hero-brightness': .92 + .17 * lampExposure,
    } as CSSProperties}>
      {children}
      <img className="hallway-world__coat hallway-world__coat--olive" src={oliveCoat} alt="" draggable={false} />
      <img className="hallway-world__coat hallway-world__coat--rust" src={rustCoat} alt="" draggable={false} />
      {showHeroCoat && <img className="hallway-world__coat hallway-world__coat--hero" src={heroCoat} alt="" draggable={false} />}
      <RoomLighting config={hallwayLighting} deskLampOn={false} bedsideLampOn={false} />
    </div>
  )
}
