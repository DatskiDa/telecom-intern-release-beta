import { morningRoutes } from '../data/morningRoute'
import { useHeroSprite } from '../hooks/useHeroSprite'
import type { Facing } from '../types/engine'
import './MorningRoutine.css'

export function MorningRoutineEffects({ brushing, reflection, inCourtyard }: {
  reflection?: { x: number; facing: Facing; moving: boolean; breathing: boolean } | undefined
  brushing: boolean; inCourtyard: boolean
}) {
  const facing = reflection?.facing ?? 'down'
  const reflectedFacing = facing === 'up' ? 'down' : facing === 'down' ? 'up' : facing
  const sprite = useHeroSprite(reflectedFacing, reflection?.moving ?? false)

  return <>
    {reflection && <div className="morning-bathroom__reflection" aria-hidden="true">
      <img src={sprite.src} alt="" draggable={false} data-mirrored={sprite.mirrored}
        data-breathing={reflection.breathing ? 'hero' : undefined}
        style={{ left: `${50 + (reflection.x - morningRoutes.bathroom.end) * 5}%` }} />
      {brushing && <div className="morning-brushing__gesture">
        <span className="morning-brushing__hand"><span className="morning-brushing__toothbrush" /></span>
        <span className="morning-brushing__foam" />
      </div>}
    </div>}
    {brushing && <div className="morning-brushing" aria-hidden="true">
      <span className="morning-brushing__water" />
      <span className="morning-brushing__splash" />
    </div>}
    {inCourtyard && <div className="morning-scene__beacon morning-courtyard__beacon" aria-hidden="true" />}
  </>
}
