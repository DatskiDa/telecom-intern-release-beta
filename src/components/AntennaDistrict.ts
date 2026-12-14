// Painted once at the scene's native resolution. Keep the same lit windows on reload.
export function paintDistrict(ctx: CanvasRenderingContext2D) {
  let seed = 317
  function random(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor(seed / 4294967296 * n)
  }
  function box(color: string, x: number, y: number, w = 1, h = 1) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }

  const sky = ctx.createLinearGradient(0, 0, 0, 157)
  sky.addColorStop(0, '#6486bb')
  sky.addColorStop(.58, '#acbedd')
  sky.addColorStop(.88, '#f7d3bd')
  sky.addColorStop(1, '#ffe4ba')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 480, 270)
  for (let i = 0; i < 38; i++) {
    const x = random(540) - 65
    const y = random(123)
    const length = random(76) + 15
    for (let j = 0; j < length; j += 3) {
      const thickness = Math.round(Math.sin(Math.PI * j / length) * (2 + random(3)))
      box('#fff1e524', x+j, y-j/6, 6, thickness)
    }
  }
  for (const [x,y] of [[-25,59],[97,87],[287,43],[388,99],[46,114]] as const) {
    for (let i = 0; i < 114; i++) {
      const height = Math.round(Math.max(0, 13-Math.abs(i-48)*.5, 8-Math.abs(i-67)*.35, 5-Math.abs(i-29)*.3) + random(2))
      box('#d7d9e8', x+i, y-height, 1, height+1)
      box('#f9e3d6', x+i, y, 1, 1+random(2))
    }
    box('#f6ddce', x+17, y+4, 56)
    box('#ffead6', x+80, y+3, 21)
  }

  // Distant blocks fade into the morning haze.
  for (let layer = 0; layer < 2; layer++) {
    for (let x = -6; x < 480; x += 8 + random(12)) {
      const y = 124 + layer*14 + random(21)
      const w = 14 + random(19)
      const wall = layer ? '#929ab6' : '#b5b4c7'
      box(wall, x, y, w, 62)
      box(wall, x+4, y-3, 6, 3)
      box('#ffdfc7', x, y, w)
      box('#737f9c66', x+w-5, y+1, 5, 60)
      for (let j = 3; j < 46; j += 4) for (let k = 2; k < w-5; k += 4) {
        box(random(8) ? '#73809c66' : '#ffdeaa', x+k, y+j, 2, 2)
      }
    }
  }

  function building(x: number, y: number, cols: number, warm: boolean) {
    const w = cols*10+5
    const edge = '#484f70'
    const wall = warm ? '#be9e99' : '#9397ae'
    box(edge, x, y, w, 116)
    box(wall, x+1, y+3, w-2, 113)
    for (let i = 0; i < 16; i++) {
      const rise = Math.floor(i/3)
      box('#606887', x+w+i, y-rise, 1, 117)
      box('#747b98', x+i, y-rise, w, 1)
      box('#e2e1ed', x+w+i, y-rise)
    }
    box('#565e80', x-1, y, w+2, 4)
    box('#fff1df', x-1, y-1, w+2, 2)
    box('#d1d1e2', x+15, y-6, w)
    for (let j = 0; j < 2; j++) {
      const vent = x + 7 + random(w-10)
      box(edge, vent, y-10, 9, 8)
      box('#9392a5', vent+1, y-8, 6, 5)
      box('#ffebdb', vent-1, y-11, 11, 2)
    }
    for (let row = 0; row < 10; row++) {
      const v = y + 6 + row*11
      box('#55587760', x+1, v+8, w-2)
      for (let col = 0; col < cols; col++) {
        const u = x + 4 + col*10
        const lit = random(6) === 0
        box(edge, u, v, 7, 7)
        box(lit ? '#f5ae73' : '#687692', u+1, v+1, 5, 5)
        box(lit ? '#ffe4a8' : '#97aec8', u+1, v+1, 5, 2)
        box(edge, u+3, v+1, 1, 5)
        box('#dfd4d1', u-1, v+7, 9)
        if (col%4 === 1) {
          box('#515975', u-2, v+4, 11, 5)
          box('#a2a3b6', u-1, v+5, 9, 3)
          box('#eee2df', u-2, v+4, 11)
        }
      }
      for (let k=0; k<3; k++) box(edge, x+w+2+k*5, v-k*2, 3, 6)
    }
  }

  box('#9aa3b6', 0, 189, 480, 81)
  for (let i=0; i<80; i++) {
    const half = Math.floor(i*.82)
    box('#d3d4de', 242-half-7, 190+i, 2*half+14)
    box('#606d88', 242-half, 190+i, 2*half)
    if (i%12 < 6) box('#dfcfbf', 241, 190+i, 2)
    if (i > 12) {
      box('#98a0b3', 245+half*.7, 190+i, 1)
      box('#98a0b3', 238-half*.7, 190+i, 1)
    }
  }
  building(-21, 166, 7, false)
  building(68, 153, 5, true)
  building(133, 172, 7, false)
  building(278, 158, 6, false)
  building(360, 173, 7, true)
  building(427, 145, 6, false)

  for (const [x,y,color] of [[250,217,'#c38d77'],[230,242,'#bfc4d8'],[261,255,'#798fb5']] as const) {
    box('#404866', x-1, y+1, 10, 14)
    box(color, x, y, 8, 13)
    box('#505c78', x+1, y+2, 6, 3)
    box('#505c78', x+1, y+9, 6, 2)
    box('#ffe2bb', x, y, 2)
    box('#ffe2bb', x+6, y, 2)
  }

  function tree(x: number, y: number) {
    box('#404965', x-1, y-4, 3, 32)
    for (let i=0; i<38; i++) {
      const u = x+random(24)-12
      const v = y+random(20)-10 + Math.floor(Math.abs(u-x)/2)
      const w = random(7)+4
      box('#374965', u-2, v+1, w, 6)
      box('#4d657b', u-2, v, w, 4)
      box('#70858b', u-1, v-1, w-2, 2)
      box('#a0a999', u, v-1, 2)
    }
  }
  for (let i=0; i<30; i++) {
    const x = random(480)
    if (Math.abs(x-240)>52) tree(x, 210+random(34))
  }
  building(-3, 237, 9, true)
  building(349, 242, 8, false)
  for (const x of [115,142,171,309,335,462]) tree(x, 256)
}
