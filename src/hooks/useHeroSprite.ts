import { useEffect, useState } from 'react'
import { homeHeroSprites } from '../data/heroSprites'
import type { Facing } from '../types/engine'

export function useHeroSprite(facing: Facing, moving: boolean) {
  const [frame, setFrame] = useState(0)
  const { frames, frameDurationMs, reducedMotionFrame } = homeHeroSprites.walk[facing]

  useEffect(() => {
    setFrame(0)
    if (!moving) return
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    let timer: number | undefined
    const sync = () => {
      if (timer !== undefined) window.clearInterval(timer)
      timer = motion?.matches ? undefined : window.setInterval(() => setFrame((value) => (value + 1) % frames.length), frameDurationMs)
      if (motion?.matches) setFrame(reducedMotionFrame)
    }
    sync()
    motion?.addEventListener('change', sync)
    return () => {
      if (timer !== undefined) window.clearInterval(timer)
      motion?.removeEventListener('change', sync)
    }
  }, [facing, moving, frames, frameDurationMs, reducedMotionFrame])

  if (!moving) {
    return { src: homeHeroSprites.idle[facing], mirrored: facing === 'left' }
  }
  return {
    src: frames[frame] ?? homeHeroSprites.idle[facing],
    mirrored: facing === 'left',
  }
}
