// Stepped frame coordinates traced from the 320 × 160 bedroom artwork.
export const bedroomCeilingLamp = [
  [49.6875, 0], [50.9375, 0], [50.9375, 4.375], [51.875, 4.375], [51.875, 5], [53.4375, 5], [53.4375, 6.25],
  [53.75, 6.25], [53.75, 6.875], [54.0625, 6.875], [54.0625, 7.5], [54.375, 7.5], [54.375, 8.75], [54.6875, 8.75],
  [54.6875, 10], [55, 10], [55, 12.5], [54.0625, 12.5], [54.0625, 13.125], [53.125, 13.125], [53.125, 13.75],
  [52.1875, 13.75], [52.1875, 14.375], [51.875, 14.375], [51.875, 15], [51.25, 15], [51.25, 15.625], [50.9375, 15.625],
  [50.9375, 16.25], [49.0625, 16.25], [49.0625, 15.625], [48.4375, 15.625], [48.4375, 15], [47.8125, 15], [47.8125, 14.375],
  [47.5, 14.375], [47.5, 13.75], [46.25, 13.75], [46.25, 13.125], [45.3125, 13.125], [45.3125, 12.5], [44.375, 12.5],
  [44.375, 10], [44.6875, 10], [44.6875, 9.375], [45, 9.375], [45, 8.75], [45.3125, 8.75], [45.3125, 7.5],
  [45.9375, 7.5], [45.9375, 6.875], [46.25, 6.875], [46.25, 6.25], [46.5625, 6.25], [46.5625, 5], [48.125, 5],
  [48.125, 4.375], [49.6875, 4.375],
] as const

export const bedroomLighting = {
  ambient: 'rgba(16, 14, 33, .71)',
  lamps: [
    { x: 43.8, y: 29, radiusX: 18, radiusY: 28, strength: .36, tint: '#7faaf32c', switch: 'always' },
    { x: 30, y: 33, radiusX: 31, radiusY: 55, switch: 'desk' },
    { x: 94, y: 42, radiusX: 26, radiusY: 50, switch: 'bedside' },
  ],
  fixtures: [
    { switch: 'bedside', points: [[92.8, 37.5], [96.9, 37.5], [98, 46.5], [92, 46.5]] },
    {
      switch: 'never',
      points: bedroomCeilingLamp,
    },
  ],
} as const

export const dawnBedroomLighting = { ...bedroomLighting, lamps: [], fixtures: [], ambient: 'rgba(16, 14, 33, .42)' }

export const hallwayLighting = {
  ambient: 'rgba(26, 18, 36, .49)',
  lamps: [23.4, 76.8].map((x) => ({
    x,
    y: 38,
    radiusX: 19,
    radiusY: 68,
    strength: .91,
    tint: '#ffb46730',
    switch: 'always' as const,
  })),
  fixtures: [],
} as const

export const dinnerLighting = {
  ambient: 'rgba(18, 12, 24, .32)',
  lamps: [
    { x: 50, y: 24, radiusX: 24, radiusY: 30, strength: .5, tint: '#7faaf320', switch: 'always' },
    { x: 50, y: 46, radiusX: 72, radiusY: 75, strength: 1, tint: '#ffb35c2c', switch: 'always' },
  ],
  fixtures: [],
} as const
