import { overloadCapacity, overloadChannels, overloadCritical, overloadNames, overloadThreshold } from '../data/overloadCase'
import type { OverloadChannel, OverloadLoads, OverloadPhase, OverloadReserve } from '../types/engine'

export function isOverloaded(channel: OverloadChannel, load: number) {
  return 100 * load >= overloadThreshold * overloadCapacity[channel]
}

export function transferableLoad(loads: OverloadLoads) {
  return loads.main - overloadCritical
}

export function transferOverload(
  phase: OverloadPhase, loads: OverloadLoads, reserve: OverloadReserve | '', input: string,
): { loads: OverloadLoads; error: string | null; complete: boolean } {
  const reject = (error: string) => ({ loads, error, complete: false })
  if (phase !== 'manage') return reject('Распределение сейчас недоступно.')
  if (!reserve) return reject('Выбери резервный канал.')
  const amount = Number(input)
  if (!/^\d+$/.test(input.trim()) || !Number.isSafeInteger(amount) || amount <= 0) {
    return reject('Введи целое число больше нуля.')
  }
  if (amount > transferableLoad(loads)) return reject('Столько мультимедийной нагрузки уже недоступно для переноса.')
  const destination = loads[reserve] + amount
  if (isOverloaded(reserve, destination)) return reject(`${overloadNames[reserve]} достигнет 90% или выше. Уменьши количество или выбери другой резерв.`)

  const next = { ...loads, main: loads.main - amount, [reserve]: destination }
  return { loads: next, error: null, complete: overloadChannels.every((channel) => !isOverloaded(channel, next[channel])) }
}
