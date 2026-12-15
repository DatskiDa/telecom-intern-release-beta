export type Orientation = { yaw: number, tilt: number }
export type Point = [number, number]
type Vertex = [number, number, number]

export function dragPanel({ yaw, tilt }: Orientation, dx: number, dy: number): Orientation {
  return {
    yaw: Math.min(35, Math.max(-35, yaw - dx / 8)),
    tilt: Math.min(12, Math.max(-12, tilt - dy / 8)),
  }
}

const radians = Math.PI / 180
const camera = 9 * radians
const hinge: Vertex = [-110, 164, -164]
const upperAnchor: Vertex = [-32, -164, -48]
const plateLength = 108

// Solve the joint in the vertical plane through the two plate endpoints.
// The lower intersection keeps the elbow on the same side throughout travel.
export function foldingBracket(tilt: number) {
  const angle = tilt * radians
  const panel: Vertex = [hinge[0], hinge[1] - 328 * Math.cos(angle), hinge[2] - 328 * Math.sin(angle)]
  const [x,y,z] = upperAnchor
  const dx = panel[0] - x
  const dy = panel[1] - y
  const dz = panel[2] - z
  const span = Math.hypot(dx, dz)
  const distance = Math.hypot(span, dy)
  const height = Math.sqrt(plateLength ** 2 - (distance / 2) ** 2)
  const fraction = 0.5 - height * dy / (distance * span)
  const elbow: Vertex = [x + dx * fraction, y + dy / 2 + height * span / distance, z + dz * fraction]
  return { panel, elbow, anchor: upperAnchor }
}

export function antennaGeometry({ yaw, tilt }: Orientation) {
  const a = (28 + yaw) * radians
  const b = tilt * radians

  // Frame coordinates rotate about the mast. Positive z faces the camera.
  function project(x: number, y: number, z: number): Point {
    const depth = z * Math.cos(a) - x * Math.sin(a)
    return [
      960 + x * Math.cos(a) + z * Math.sin(a),
      464 + y * Math.cos(camera) + depth * Math.sin(camera),
    ]
  }

  // Rear mounting pad (0, 164, -62) stays pinned to the lower arm.
  function panel(x: number, y: number, z: number): Point {
    const dy = y - 164
    const dz = z + 62
    return project(
      hinge[0] + x,
      hinge[1] + dy * Math.cos(b) - dz * Math.sin(b),
      hinge[2] + dy * Math.sin(b) + dz * Math.cos(b),
    )
  }

  const bracket = foldingBracket(tilt)
  return {
    panel,
    upper: project(...bracket.panel),
    joint: project(...bracket.elbow),
    anchor: project(...bracket.anchor),
    lower: project(...hinge),
    base: project(upperAnchor[0], hinge[1], upperAnchor[2]),
    topClamp: project(0, -164, 0),
    bottomClamp: project(0, 164, 0),
  }
}
