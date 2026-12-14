import type { Facing, HeroWalkAnimation } from '../types/engine'
import front from '../assets/hero/home/idle/front.png'
import back from '../assets/hero/home/idle/back.png'
import side from '../assets/hero/home/idle/side.png'
import sideWalk1 from '../assets/hero/home/walk/side/01.png'
import sideWalk2 from '../assets/hero/home/walk/side/02.png'
import sideWalk3 from '../assets/hero/home/walk/side/03.png'
import sideWalk4 from '../assets/hero/home/walk/side/04.png'
import frontWalk1 from '../assets/hero/home/walk/front/01.png'
import frontWalk2 from '../assets/hero/home/walk/front/02.png'
import frontWalk3 from '../assets/hero/home/walk/front/03.png'
import frontWalk4 from '../assets/hero/home/walk/front/04.png'
import backWalk1 from '../assets/hero/home/walk/back/01.png'
import backWalk2 from '../assets/hero/home/walk/back/02.png'
import backWalk3 from '../assets/hero/home/walk/back/03.png'
import backWalk4 from '../assets/hero/home/walk/back/04.png'
import seatedBack from '../assets/hero/home/seated/back.png'
import sleepHead from '../assets/hero/home/sleep/head.png'

const sideWalk: HeroWalkAnimation = {
  frames: [sideWalk1, sideWalk2, sideWalk3, sideWalk4],
  frameDurationMs: 140,
  reducedMotionFrame: 1,
}

const frontWalk: HeroWalkAnimation = {
  frames: [frontWalk1, frontWalk2, frontWalk3, frontWalk4],
  frameDurationMs: 140,
  reducedMotionFrame: 1,
}

const backWalk: HeroWalkAnimation = {
  frames: [backWalk1, backWalk2, backWalk3, backWalk4],
  frameDurationMs: 140,
  reducedMotionFrame: 1,
}

const homeWalk: Record<Facing, HeroWalkAnimation> = {
  left: sideWalk,
  right: sideWalk,
  down: frontWalk,
  up: backWalk,
}

export const homeHeroSprites = {
  idle: { down: front, up: back, left: side, right: side },
  walk: homeWalk,
  seatedBack,
  sleepHead,
} as const
