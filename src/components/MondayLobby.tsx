import type { CSSProperties } from 'react'
import { useEffect } from 'react'
import andrey from '../assets/case-02/andrey.png'
import officeLobby from '../assets/office/farewell-lobby.jpg'
import { mondayDeskFadeDuration, mondayLobbyLines, type MondayLobbyStep } from '../data/sundayEvening'
import { heroName } from '../data/heroIdentity'
import { morningRoutes } from '../data/morningRoute'
import { eventBus } from '../engine/eventBus'
import { useHeroSprite } from '../hooks/useHeroSprite'
import { useMorningWalk } from '../hooks/useMorningWalk'
import { Backpack } from './Backpack'
import { InteractiveHotspot } from './InteractiveHotspot'
import { SceneObjective } from './SceneObjective'
import { VNDialogBox } from './VNDialogBox'
import './InternshipEnding.css'
import './MorningRoutine.css'

export function MondayLobby({ step, paused, next, invitation, speaker = 'Андрей' }: {
  invitation?: string | undefined
  speaker?: string
  step: MondayLobbyStep
  paused: boolean
  next: () => void
}) {
  const approaching = step === 'mondayLobby'
  const line = invitation ?? mondayLobbyLines[step]
  const route = morningRoutes.officeLobby
  const walk = useMorningWalk('officeLobby', paused || !approaching)
  const x = walk.x ?? route.start
  const facing = walk.direction ?? 'left'
  const walking = walk.direction !== null && !paused
  const sprite = useHeroSprite(facing, walking)
  const nearAndrey = approaching && walk.arrived

  useEffect(() => {
    if (!walking) return
    eventBus.emit('SFX_PLAY', { name: 'footstep' })
    const timer = window.setInterval(() => {
      eventBus.emit('SFX_PLAY', { name: 'footstep' })
    }, 340)
    return () => window.clearInterval(timer)
  }, [walking])

  useEffect(() => {
    if (!nearAndrey || paused) return
    const interact = (event: KeyboardEvent) => {
      if (event.code !== 'KeyE' || event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      event.preventDefault()
      next()
    }
    window.addEventListener('keydown', interact)
    return () => window.removeEventListener('keydown', interact)
  }, [nearAndrey, paused, next])

  return <main className="internship-ending internship-ending--office monday-lobby" data-paused={paused} aria-label="Входная зона главного офиса">
    <div className="internship-ending__lobby">
      <img className="internship-ending__lobby-background" src={officeLobby} alt="" draggable={false} />
      {approaching && <InteractiveHotspot left={route.end} bottom={19} width={10} height={23} active={nearAndrey} paused={paused} />}
      <img className="internship-ending__andrey" src={andrey} alt="Андрей" draggable={false} />
      <div className="internship-ending__hero" data-outfit="street"
        style={{ left: `${approaching ? x : route.end}%`, top: '81%', transform: `translate(-50%, -100%) scaleX(${sprite.mirrored ? -1 : 1})` }}>
        <img className="morning-scene__sprite" src={sprite.src} alt={heroName} draggable={false} />
        <div className="morning-costume" aria-hidden="true"><img src={sprite.src} alt="" draggable={false} /></div>
        <Backpack placement="worn" facing={facing} />
      </div>
    </div>
    {approaching && <>
      <SceneObjective goal="Начни стажировку" step="Подойди к Андрею" />
      <div className="morning-scene__guide">
        {nearAndrey ? <button className="morning-story-button" type="button" disabled={paused}
          aria-label="Поговорить с Андреем" aria-keyshortcuts="E" onClick={next}>Поговорить с Андреем <kbd>E</kbd></button>
          : <span>{walk.goal} <kbd>{walk.shortcut}</kbd></span>}
      </div>
    </>}
    {line && <VNDialogBox key={step} thought={{
      speaker, text: line, label: 'Встреча с Андреем', blocked: paused, onNext: next,
    }} />}
    {step === 'mondayDeskFade' && <div className="internship-ending__black workday-fade"
      style={{ '--desk-transition-duration': `${mondayDeskFadeDuration}ms` } as CSSProperties} aria-hidden="true" />}
  </main>
}
