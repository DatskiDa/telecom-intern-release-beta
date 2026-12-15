import { heroName } from '../data/heroIdentity'
import type { CSSProperties, ReactNode } from 'react'
import { useEffect } from 'react'
import eveningOffice from '../assets/office/evening.webp'
import { standingFamilySprites } from '../data/familySprites'
import { VNDialogBox } from './VNDialogBox'
import office from '../assets/office/morning.webp'
import car from '../assets/center/car.png'
import { morningRoutes } from '../data/morningRoute'
import { eventBus } from '../engine/eventBus'
import { useHeroSprite } from '../hooks/useHeroSprite'
import { useMorningWalk } from '../hooks/useMorningWalk'
import { Backpack } from './Backpack'
import { InteractiveHotspot } from './InteractiveHotspot'
import './OfficeArrival.css'

export function OfficeArrival({ entering, paused, onEnter, evening = false, fading = false, appearing = false, fadeDuration, line, objective, conversationLabel }: {
  conversationLabel?: string
  objective?: ReactNode
  evening?: boolean
  fading?: boolean
  appearing?: boolean
  fadeDuration?: number | undefined
  line?: { speaker: string; text: string; highlight?: string } | undefined
  entering: boolean
  paused: boolean
  onEnter: () => void
}) {
  const routeId = evening ? 'officeToDad' : 'officeEntrance'
  const route = morningRoutes[routeId]
  const stopped = entering || Boolean(line) || fading
  const walk = useMorningWalk(routeId, paused || stopped)
  const x = stopped ? route.end : walk.x ?? route.start
  const nearTarget = Math.abs(x - route.end) <= 3
  const facing = entering ? 'up' : line || fading ? 'left' : walk.direction ?? 'down'
  const action = evening ? 'Поговорить с папой' : 'Войти в офис'
  const walking = walk.direction !== null && !paused && !stopped
  const sprite = useHeroSprite(facing, walking)

  useEffect(() => {
    if (!walking) return
    eventBus.emit('SFX_PLAY', { name: 'footstep' })
    const timer = window.setInterval(() => {
      eventBus.emit('SFX_PLAY', { name: 'footstep' })
    }, 340)
    return () => window.clearInterval(timer)
  }, [walking])

  useEffect(() => {
    if (!nearTarget || stopped || paused) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.code !== 'KeyE' || event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      event.preventDefault()
      onEnter()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [nearTarget, stopped, paused, onEnter])

  return <main className="dinner-scene center-visit office-arrival" data-paused={paused} data-evening={evening} data-entering={entering || fading} data-appearing={appearing} aria-label={evening ? "Главный офис вечером" : "Главный офис"}>
    <div className="dinner-scene__stage">
      <div className="dinner-scene__room center-visit__frame">
        <img className="dinner-scene__background" src={evening ? eveningOffice : office} alt="" draggable={false} />
        {!stopped && <InteractiveHotspot left={route.end} bottom={16} width={evening ? 14 : 18} height={26}
          active={nearTarget} paused={paused} />}
        <img className="center-visit__parked-car" src={car} alt="Машина папы" draggable={false} />
        {evening && <img className="office-arrival__dad" src={standingFamilySprites.dad} alt="Папа" draggable={false} />}
        <div className="morning-scene__hero center-visit__hero" data-outfit="street" data-heading={facing}
          data-mirrored={sprite.mirrored} style={{ left: `${x}%`, bottom: `${11.5 + (stopped ? 0 : walk.y)}%` }}>
          <img className="morning-scene__sprite" src={sprite.src} alt={heroName} draggable={false} />
          <div className="morning-costume" aria-hidden="true"><img src={sprite.src} alt="" /></div>
          <Backpack placement="worn" facing={facing} />
        </div>
      </div>
    </div>
    {objective}
    <div className="office-arrival__fade"
      style={fadeDuration === undefined ? undefined : { '--office-fade-duration': `${fadeDuration}ms` } as CSSProperties}
      aria-hidden="true" />
    {!stopped && <div className="morning-scene__guide">
      {nearTarget ? <button className="morning-story-button" type="button" disabled={paused} aria-label={action}
        aria-keyshortcuts="E" onClick={onEnter}>{action} <kbd>E</kbd></button>
        : <span>{walk.goal} <kbd>{walk.shortcut}</kbd></span>}
    </div>}
    {line && <VNDialogBox key={line.speaker} thought={{
      ...line, label: conversationLabel ?? 'Разговор у машины', blocked: paused, onNext: onEnter,
    }} />}
  </main>
}
