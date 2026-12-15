import type { CharacterId } from '../types/engine'
import aunt from '../assets/family/aunt/seated/side.png'
import cousin from '../assets/family/cousin/seated/side.png'
import dad from '../assets/family/dad/seated/side.png'
import standingDad from '../assets/family/dad/standing/side.png'
import grandma from '../assets/family/grandma/seated/side.png'
import grandpa from '../assets/family/grandpa/seated/side.png'
import mom from '../assets/family/mom/seated/side.png'

export const familySprites = {
  aunt,
  cousin,
  dad,
  grandma,
  grandpa,
  mom,
} as const satisfies Record<Exclude<CharacterId, 'hero' | 'narrator'>, string>

export const standingFamilySprites = { dad: standingDad } as const

// Transparent space below the soles, as a fraction of each square source frame.
export const familySpriteBottomInsets: Partial<Record<Exclude<CharacterId, 'hero' | 'narrator'>, number>> = {
  dad: 133 / 1254,
  mom: 133 / 1254,
  grandma: 131 / 1254,
  grandpa: 129 / 1254,
  aunt: 131 / 1254,
  cousin: 130 / 1254,
}
