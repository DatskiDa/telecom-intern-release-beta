import './InteractiveHotspot.css'

export interface HotspotRect {
  left: number
  bottom: number
  width: number
  height: number
}

export function InteractiveHotspot({
  left,
  bottom,
  width,
  height,
  active = false,
  paused = false,
}: HotspotRect & { active?: boolean; paused?: boolean }) {
  return (
    <span
      className="interactive-hotspot"
      data-active={active}
      data-paused={paused}
      style={{
        left: `${left}%`,
        bottom: `${bottom}%`,
        width: `${width}%`,
        height: `${height}%`,
      }}
      aria-hidden="true"
    >
      <span className="interactive-hotspot__marker" />
    </span>
  )
}
