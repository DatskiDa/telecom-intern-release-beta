import type { StateCreator } from 'zustand'
import type { GameActions, GameState } from '../types/engine'

export type GameSlice<Keys extends keyof GameActions> = StateCreator<GameState, [], [], Pick<GameActions, Keys>>
