import type { ReactNode } from 'react'
import type { CharacterId } from '../types/engine'
import { characters } from '../data/characters'
import { prologueGraph } from '../data/prologueGraph'
import { getDialogNode } from '../engine/dialogEngine'
import { useHeroSprite } from '../hooks/useHeroSprite'
import { selectActiveTrigger, useGameStore } from '../store/gameStore'
import background from '../assets/dining-room-bare-window.webp'
import { familySpriteBottomInsets, familySprites } from '../data/familySprites'
import { homeHeroSprites } from '../data/heroSprites'
import { VNDialogBox } from './VNDialogBox'
import { SceneObjective } from './SceneObjective'
import { bedtimeObjectives } from '../data/prologueLabels'
import { RoomLighting } from './RoomLighting'
import { InteractiveHotspot } from './InteractiveHotspot'
import { dinnerLighting } from '../data/roomLighting'
import { WindowAmbience } from './WindowAmbience'
import './DinnerScene.css'

const seatedSprites: Record<Exclude<CharacterId, 'narrator'>, string> = {
  ...familySprites,
  hero: homeHeroSprites.seatedBack,
}

const seats = [
  { id: 'grandma', x: 39.5, bottom: 43.2, width: 25.1, pose: 'right' },
  { id: 'grandpa', x: 37.5, bottom: 32, width: 26.6, pose: 'right' },
  { id: 'dad', x: 35.3, bottom: 12.6, width: 27.75, pose: 'right' },
  { id: 'mom', x: 60.5, bottom: 43.2, width: 24.5, pose: 'left' },
  { id: 'aunt', x: 62.5, bottom: 32, width: 25.8, pose: 'left' },
  { id: 'cousin', x: 64.7, bottom: 12.6, width: 27.75, pose: 'left' },
  { id: 'hero', x: 50, bottom: 2, width: 26, pose: 'back' },
] as const satisfies readonly {
  id: Exclude<CharacterId, 'narrator'>
  x: number
  bottom: number
  width: number
  pose: 'left' | 'right' | 'back'
}[]

const dishes = [
  { x: 45.7, y: 48, width: 4.3, kind: 'salad' },
  { x: 54.3, y: 48, width: 4.3, kind: 'sandwiches' },
  { x: 44.8, y: 58, width: 5, kind: 'roast' },
  { x: 55.2, y: 58, width: 5, kind: 'salad' },
  { x: 43.5, y: 69, width: 5.3, kind: 'sandwiches' },
  { x: 56.5, y: 69, width: 5.3, kind: 'roast' },
  { x: 50, y: 74, width: 5.6, kind: 'salad' },
  { x: 50, y: 44, width: 5.4, kind: 'mandarins' },
  { x: 50, y: 54, width: 5.8, kind: 'roast' },
  { x: 50, y: 65, width: 6.6, kind: 'pie' },
] as const

function SamovarSteam({ paused }: { paused: boolean }) {
  return (
    <div className="dinner-ambience" data-paused={paused} aria-hidden="true">
      {[-1.4, -0.7, 0].map((delay) => (
        <span key={delay} className="dinner-ambience__steam" style={{ animationDelay: `${delay}s` }} />
      ))}
    </div>
  )
}

export function DinnerScene({ conversation, children }: {
  conversation?: NonNullable<Parameters<typeof VNDialogBox>[0]>['thought']
  children?: ReactNode
} = {}) {
  const { mode, dialogNodeId, playerX, playerY, facing, isMoving, isPaused, curtainsClosed } = useGameStore((state) => state)
  const trigger = useGameStore(selectActiveTrigger)
  const interact = useGameStore((state) => state.interactWithCurrentTrigger)
  const exploring = mode === 'explore'
  const playerSprite = useHeroSprite(facing, exploring && isMoving)
  const speaker = conversation?.speaker
  const node = mode === 'vn_dialog' && dialogNodeId ? getDialogNode(prologueGraph, dialogNodeId) : undefined

  return (
    <section className="dinner-scene" data-dialog={Boolean(node || conversation)} data-workday-conversation={Boolean(conversation)} data-exploring={exploring} data-breathing-paused={isPaused} aria-label="Семейный ужин">
      <div className="dinner-scene__stage">
        <div className="dinner-scene__room">
          <img className="dinner-scene__background" src={background} alt="" draggable={false} />
          <WindowAmbience room="dinner" paused={isPaused} />
          <div className="dinner-scene__curtains" data-closed={curtainsClosed} aria-hidden="true">
            <span className="dinner-scene__curtain-fabric dinner-scene__curtain-fabric--left" />
            <span className="dinner-scene__curtain-fabric dinner-scene__curtain-fabric--right" />
            <span className="dinner-scene__curtain-chandelier" />
          </div>
          <SamovarSteam paused={isPaused} />
          <RoomLighting config={dinnerLighting} deskLampOn={false} bedsideLampOn={false} />
          {seats.map(({ id, x, bottom, width, pose }) => {
            const player = id === 'hero' && exploring
            const sprite = player ? playerSprite.src : seatedSprites[id]
            const feet = player ? 3.5 + playerY : bottom
            const bottomInset = id === 'hero' ? 0 : familySpriteBottomInsets[id] ?? 0
            const position = {
              left: `${player ? playerX : x}%`,
              // Square frames are twice as tall in percentages of the 2:1 room.
              bottom: `${feet - width * 2 * bottomInset}%`,
              width: player ? `calc(var(--standing-hero-width) * ${1 - playerY * 0.18 / 23})` : `${width}%`,
              // Lower feet on the screen are in front of higher feet.
              zIndex: exploring ? 70 - Math.round(feet) : undefined,
            }
            return (
              <span key={id} className="dinner-scene__seat">
                {id === 'hero' && !player ? (
                  <span className="dinner-scene__guest dinner-scene__seated-hero" role="img" aria-label={characters[id].name}
                    data-speaking={node?.speaker === id || speaker === characters[id].name} data-front-seat="true" data-breathing="hero" style={position}>
                    {['head', 'torso', 'legs'].map((part) => (
                      <span key={part} className={`dinner-scene__seated-part dinner-scene__seated-part--${part}`}>
                        <img src={sprite} alt="" draggable={false} />
                      </span>
                    ))}
                  </span>
                ) : (
                  <img className="dinner-scene__guest" src={sprite} alt={characters[id].name} draggable={false}
                    data-speaking={node?.speaker === id || speaker === characters[id].name} data-facing={player ? (playerSprite.mirrored ? 'left' : 'front') : pose}
                    data-walking={player} data-breathing={player && isMoving ? undefined : id === 'hero' ? 'hero' : 'npc'}
                    style={position} />
                )}
              </span>
            )
          })}
          {exploring && playerY >= 51 && <>
            <img className="dinner-scene__rear-chair dinner-scene__rear-chair--left" src={background} alt="" draggable={false} />
            <img className="dinner-scene__rear-chair dinner-scene__rear-chair--right" src={background} alt="" draggable={false} />
          </>}
          <img className="dinner-scene__table" src={background} alt="" draggable={false} />
          <img className="dinner-scene__table-leg dinner-scene__table-leg--left" src={background} alt="" draggable={false} />
          <img className="dinner-scene__table-leg dinner-scene__table-leg--right" src={background} alt="" draggable={false} />
          <div className="dinner-scene__food" aria-hidden="true">
            {dishes.map(({ x, y, width, kind }) => (
              <span key={`${x}-${y}`} className="dinner-scene__plate" data-dish={kind}
                style={{ left: `${x}%`, top: `${y}%`, width: `${width}%` }} />
            ))}
          </div>
          {node && dialogNodeId === 'dinner-1' && <span className="dinner-scene__tea" aria-hidden="true" />}
          {!exploring && <img className="dinner-scene__chair" src={background} alt="" draggable={false} />}
          {exploring && (
            <InteractiveHotspot left={94.5} bottom={18} width={9} height={64} active={trigger?.type === 'door'} paused={isPaused} />
          )}
          {exploring && trigger && (
            <button className="prologue-room__trigger"
              style={{ left: `${trigger.x}%`, bottom: `${Math.min(86, 52 + playerY * .64)}%` }}
              onClick={interact}
              aria-pressed={trigger.type === 'curtains' ? curtainsClosed : undefined}
              aria-keyshortcuts="E" data-edge={trigger.x >= 80 ? 'right' : undefined}>
              <span>{trigger.type === 'door' ? 'В коридор' : 'Шторы'}</span>
              <kbd aria-hidden="true">E</kbd>
            </button>
          )}
          {node && <SceneObjective goal="Поговори с семьёй" />}
          {exploring && <SceneObjective goal={bedtimeObjectives.goal} step={bedtimeObjectives.goToBedroom} />}
        </div>
      </div>
      {conversation && <VNDialogBox key={conversation.speaker} thought={conversation} />}
      {children}
      {node && <VNDialogBox />}
    </section>
  )
}
