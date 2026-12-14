import { heroName } from './heroIdentity'
import type { Character, CharacterId } from '../types/engine'

export const characters: Readonly<Record<CharacterId, Character>> = {
  hero: { name: heroName },
  mom: { name: 'Мама' },
  dad: { name: 'Папа' },
  grandma: { name: 'Бабушка' },
  grandpa: { name: 'Дедушка' },
  aunt: { name: 'Тётя' },
  cousin: { name: 'Двоюродный брат' },
  narrator: { name: 'Автор' },
}
