import { heroName } from '../data/heroIdentity'
import { homeHeroSprites } from '../data/heroSprites'
import './SleepingHero.css'

export function SleepingHero({ phase }: { phase: 'settling' | 'asleep' | 'waking' }) {
  return (
    <div className="bedroom-sleep-pose" data-phase={phase} role="img"
      aria-label={phase === 'waking' ? `${heroName} вылезает из-под одеяла` : `${heroName} лежит под одеялом`}>
      <div className="bedroom-sleep-pose__head">
        <img src={homeHeroSprites.sleepHead} alt="" draggable={false} />
      </div>
      <div className="bedroom-sleep-pose__blanket" aria-hidden="true" />
    </div>
  )
}
