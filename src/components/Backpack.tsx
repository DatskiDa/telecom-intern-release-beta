import { backpackSprites } from '../data/backpackSprites'
import type { BackpackPlacement, Facing } from '../types/engine'
import './Backpack.css'

export function Backpack({ placement, facing, className = '' }: {
  placement: BackpackPlacement
  facing: Facing
  className?: string
}) {
  const side = facing === 'left' || facing === 'right'
  return (
    <span className={`hero-backpack ${className}`} data-placement={placement} data-facing={facing}
      role="img" aria-label={placement === 'worn' ? 'Рюкзак на спине' : 'Рюкзак на земле'}>
      <img className="hero-backpack__body" src={side ? backpackSprites.side : backpackSprites.front}
        alt="" draggable={false} />
      {placement === 'worn' && facing === 'down' && <span className="hero-backpack__straps" aria-hidden="true" />}
    </span>
  )
}
