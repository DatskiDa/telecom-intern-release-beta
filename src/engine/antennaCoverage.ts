import type { Orientation } from './antenna'

export type Sector = { angle: number, radius: number }
export type Zone = { x: number, y: number, r: number }

const center = { x: 500, y: 530 }
const halfAngle = 18
const cornerRadius = 10
const tolerance = 4

export const target: Sector = { angle: 9, radius: 320 }
export const zones: Zone[] = [
  { x: 350, y: 240, r: 38 },
  { x: 740, y: 300, r: 42 },
]

export function coverage({ yaw, tilt }: Orientation): Sector {
  const u = -yaw / 35
  const v = -tilt / 12
  return { angle: u === 0 ? 0 : u * 30, radius: 340 - 100 * v }
}

function point(angle: number, radius: number) {
  const a = angle * Math.PI / 180
  return { x: center.x + radius * Math.sin(a), y: center.y - radius * Math.cos(a) }
}

function sectorParts(sector: Sector) {
  const h = halfAngle * Math.PI / 180
  const rho = Math.min(cornerRadius, sector.radius / 4)
  const tangent = Math.sqrt(Math.max(0, sector.radius * sector.radius - 2 * sector.radius * rho))
  const tangentAngle = Math.atan2(rho, tangent)
  return { h, rho, tangent, tangentAngle }
}

// Build a wedge whose two outer corners are rounded by true circular arcs.
export function sectorPath(sector: Sector): string {
  const { angle, radius } = sector
  const { h, rho, tangent, tangentAngle } = sectorParts(sector)
  const fmt = (n: number) => Number(n.toFixed(3)).toString()
  const xy = (a: number, r: number) => {
    const p = point(angle + a * 180 / Math.PI, r)
    return `${fmt(p.x)} ${fmt(p.y)}`
  }
  const start = xy(-h, tangent)
  const leftArc = xy(-h + tangentAngle, radius)
  const rightArc = xy(h - tangentAngle, radius)
  const end = xy(h, tangent)
  return `M ${center.x} ${center.y} L ${start} A ${fmt(rho)} ${fmt(rho)} 0 0 1 ${leftArc} A ${fmt(radius)} ${fmt(radius)} 0 0 1 ${rightArc} A ${fmt(rho)} ${fmt(rho)} 0 0 1 ${end} Z`
}

function roundedBoundary(sector: Sector) {
  const { h, rho, tangent, tangentAngle } = sectorParts(sector)
  const leftAngle = sector.angle * Math.PI / 180 - h
  const rightAngle = sector.angle * Math.PI / 180 + h
  const radialPoint = (a: number, r: number) => point(a * 180 / Math.PI, r)
  const leftStart = radialPoint(leftAngle, tangent)
  const leftNormal = { x: Math.cos(leftAngle), y: Math.sin(leftAngle) }
  const leftCenter = { x: leftStart.x + rho * leftNormal.x, y: leftStart.y + rho * leftNormal.y }
  const rightStart = radialPoint(rightAngle, tangent)
  const rightNormal = { x: Math.cos(rightAngle), y: Math.sin(rightAngle) }
  const rightCenter = { x: rightStart.x - rho * rightNormal.x, y: rightStart.y - rho * rightNormal.y }
  const outerLeftAngle = leftAngle + tangentAngle
  const outerRightAngle = rightAngle - tangentAngle
  const leftOuter = radialPoint(outerLeftAngle, sector.radius)
  const rightOuter = radialPoint(outerRightAngle, sector.radius)
  const sampleCircle = (c: { x: number, y: number }, from: { x: number, y: number }, to: { x: number, y: number }) => {
    const start = Math.atan2(from.y - c.y, from.x - c.x)
    const finish = Math.atan2(to.y - c.y, to.x - c.x)
    const sweep = ((finish - start + 3 * Math.PI) % (2 * Math.PI)) - Math.PI
    return Array.from({ length: 13 }, (_, i) => {
      const a = start + sweep * i / 12
      return { x: c.x + rho * Math.cos(a), y: c.y + rho * Math.sin(a) }
    })
  }
  const outer = Array.from({ length: 257 }, (_, i) => radialPoint(
    outerLeftAngle + (outerRightAngle - outerLeftAngle) * i / 256,
    sector.radius,
  ))
  return [
    center,
    leftStart,
    ...sampleCircle(leftCenter, leftStart, leftOuter).slice(1),
    ...outer.slice(1),
    ...sampleCircle(rightCenter, rightOuter, rightStart).slice(1),
    center,
  ]
}

function maxDistance(a: { x: number, y: number }[], b: { x: number, y: number }[]) {
  return Math.max(...a.map((p, i) => Math.hypot(p.x - b[i]!.x, p.y - b[i]!.y)))
}

function sectorMatches(a: Sector, b: Sector) {
  return maxDistance(roundedBoundary(a), roundedBoundary(b)) <= tolerance + 1e-6
}

function distanceToSegment(p: { x: number, y: number }, a: { x: number, y: number }, b: { x: number, y: number }) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy)
}

function pointInPolygon(p: { x: number, y: number }, polygon: { x: number, y: number }[]) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!
    const b = polygon[j]!
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

function overlapsZone(sector: Sector, zone: Zone) {
  const circle = { x: zone.x, y: zone.y }
  const polygon = roundedBoundary(sector)
  if (pointInPolygon(circle, polygon)) return true
  for (let i = 1; i < polygon.length; i++) {
    if (distanceToSegment(circle, polygon[i - 1]!, polygon[i]!) < zone.r - 1e-3) return true
  }
  return false
}

export function diagnose(pose: Orientation): 'ok' | 'zone' | 'target' {
  const current = coverage(pose)
  if (zones.some(zone => overlapsZone(current, zone))) return 'zone'
  return sectorMatches(current, target) ? 'ok' : 'target'
}
