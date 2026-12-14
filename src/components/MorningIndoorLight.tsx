import { AirborneDust } from './AirborneDust'
import type { DustPoint } from './AirborneDust'
import './MorningIndoorLight.css'

const roomDust = {
  bathroom: [
    [49, 24, 12], [54, 27, 10], [43, 30, 15], [48, 36, 9], [57, 39, 12],
    [44, 44, 13], [51, 47, 10], [58, 53, 16], [46, 58, 14], [54, 64, 12],
    [72, 44, 13], [77, 38, 10], [81, 49, 15],
  ],
  stairwell: [
    [49, 25, 11], [56, 27, 15], [52, 34, 9], [60, 39, 13], [46, 40, 16],
    [53, 46, 10], [58, 49, 12], [48, 54, 13], [63, 56, 14], [54, 62, 11],
    [46, 66, 16], [56, 70, 12], [26, 32, 14], [30, 36, 13],
  ],
} as const satisfies Record<string, readonly DustPoint[]>

export function MorningIndoorLight({ room, paused }: { room: keyof typeof roomDust; paused: boolean }) {
  return <>
    <div className="morning-indoor-light" data-room={room} aria-hidden="true">
      <span className="morning-indoor-light__wash" />
      <span className="morning-indoor-light__shadows" />
    </div>
    <div className="morning-indoor-light__air" data-room={room} aria-hidden="true">
      <AirborneDust points={roomDust[room]} paused={paused} />
    </div>
  </>
}
