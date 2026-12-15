import plan from '../data/wifiApartment.json'
export type Point = [number, number]
type Room = { name: string; box: [number, number, number, number]; extension?: number[] }
export const apartment = plan as Omit<typeof plan, 'router' | 'rooms' | 'walls' | 'devices'> & {
  router: Point
  rooms: Room[]
  walls: [number, number, number, number, 'thin' | 'thick'][]
  devices: ((typeof plan.devices)[number] & { at: Point })[]
}
const { devices, walls, signal: s, tariff: T } = apartment
const clamp = (x: number, l: number, h: number) => Math.min(h, Math.max(l, x))
export function valid([x, y]: Point) {
  return (
    x > 0 &&
    x < apartment.size[0]! &&
    y > 0 &&
    y < apartment.size[1]! &&
    walls.every(
      ([l, t, r, b, k]) => Math.hypot(x - clamp(x, l, r), y - clamp(y, t, b)) > (k === 'thin' ? 3 : 6),
    )
  )
}
export function signal([x, y]: Point, [u, v]: Point) {
  let loss = Math.hypot(u - x, v - y) * s.lossPerUnit
  for (const [l, t, r, b, k] of walls) {
    const vertical = l === r
    const f = vertical ? (l - x) / (u - x) : (t - y) / (v - y)
    if (!(f > 0 && f < 1)) continue
    const hit = vertical ? y + f * (v - y) : x + f * (u - x)
    if (vertical ? hit >= t && hit <= b : hit >= l && hit <= r) loss += s[k]
  }
  return clamp(Math.round(100 - loss), 0, 100)
}
export function network(p: Point, limits: (number | null)[] = []) {
  const signals = devices.map((d) => signal(p, d.at))
  const efficiency = signals.map((n) => Math.min(1, n / s.fullRateAt))
  // A weak link consumes extra airtime for retransmissions.
  const budget = Math.min(apartment.downloadDemand, (limits[0] ?? T) / (efficiency[0]! || 1))
  const wanted = devices.map((d, i) => (i ? Math.min(d.need, limits[i] ?? T) : 0))
  const demand = wanted.reduce((x, y) => x + y, 0)
  const share = Math.min(1, (T - budget) / demand)
  const rates = devices.map((_, i) => Math.floor((i ? wanted[i]! * share : budget) * efficiency[i]! + 1e-8))
  const complaints = devices.flatMap((d, i) => (rates[i]! < d.need ? [i] : []))
  const probe = (center?: Point) => {
    const quality = center ? signal(p, center) : null
    return {
      quality,
      speed: Math.floor((((T - budget) * T) / (T + demand)) * Math.min(1, (quality ?? 100) / s.fullRateAt)),
    }
  }
  return { rates, signals, complaints, probe, load: rates.reduce((x, y) => x + y, 0) }
}
