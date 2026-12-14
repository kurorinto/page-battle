import { ship, sprite, surface } from './ship.mjs'

export const art = {
  ship,
  squid: sprite([
    '..##......',
    '.#hp#.....',
    '.#hp#..###',
    '..#hp##hhh',
    '...#phhhpp',
    '..#hhppppp',
    '.#hppppppp',
    '.#pp##pppp',
    '#ppp#ww#pp',
    '#pppr###pp',
    '#prrpppppp',
    '#pr#rrpppp',
    '.##.#drr##',
    '...#pp##..',
    '..#pr#....',
    '..###.....'
  ]),
  crab: sprite([
    '.....#...',
    '....#m###',
    '..#.#mmmm',
    '.#m#mmwwm',
    '#wm#mmmmm',
    '#wmgg#mmm',
    '#mmgm#w#m',
    '.#g#gg##g',
    '..#.#gggg',
    '...#gm###',
    '...#m#...',
    '....#....'
  ]),
  drone: sprite([
    '...##......',
    '..#vv#...##',
    '.#lvv####ll',
    '.#lvb#lllvv',
    '#llvbvvvbbb',
    '#lvbvbnnnnn',
    '#vbbbnnyyyy',
    '.#bbvbnnooo',
    '..#n#vbbnnn',
    '..#..#bbvvv',
    '.....#vn###',
    '....#bn#...',
    '....###....'
  ]),
  cup: sprite([
    '...yyyyy',
    '...ywwwy',
    'yyyoywyy',
    'y..oywyy',
    'y..oyyyy',
    '.y.oyyyy',
    '..yyoyyy',
    '....ooyy',
    '.....ooo',
    '......oy',
    '......oy',
    '....yyyy',
    '...ooooo'
  ]),
  heart: sprite([
    '.ppp..',
    'phwwp.',
    'phhppp',
    'pppppp',
    'rppppp',
    '.rpppp',
    '..rppp',
    '...rpp',
    '....rp',
    '.....r'
  ])
}

export function blit(g, img, x, y, w, h = (w * img.height) / img.width) {
  g.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h))
}

const glyphs = {
  P: [
    '1111110',
    '1100011',
    '1100011',
    '1100011',
    '1111110',
    '1100000',
    '1100000',
    '1100000',
    '1100000'
  ],
  A: [
    '0111110',
    '1100011',
    '1100011',
    '1100011',
    '1111111',
    '1100011',
    '1100011',
    '1100011',
    '1100011'
  ],
  G: [
    '0111110',
    '1100011',
    '1100000',
    '1100000',
    '1101111',
    '1100011',
    '1100011',
    '1100011',
    '0111110'
  ],
  E: [
    '1111111',
    '1100000',
    '1100000',
    '1100000',
    '1111110',
    '1100000',
    '1100000',
    '1100000',
    '1111111'
  ],
  B: [
    '1111110',
    '1100011',
    '1100011',
    '1100011',
    '1111110',
    '1100011',
    '1100011',
    '1100011',
    '1111110'
  ],
  T: [
    '11111111',
    '11111111',
    '00011000',
    '00011000',
    '00011000',
    '00011000',
    '00011000',
    '00011000',
    '00011000'
  ],
  L: [
    '1100000',
    '1100000',
    '1100000',
    '1100000',
    '1100000',
    '1100000',
    '1100000',
    '1100000',
    '1111111'
  ]
}
function logo() {
  const c = surface(362, 58),
    g = c.getContext('2d')
  const pixels = []
  let left = 6
  for (const ch of 'PAGE BATTLE') {
    if (ch === ' ') {
      left += 10
      continue
    }
    const grid = glyphs[ch]
    for (let y = 0; y < 40; y++) {
      const row = grid[Math.floor((y * 9) / 40)]
      for (let x = 0; x < row.length * 4; x++)
        if (row[x >> 2] === '1') {
          pixels.push([left + x + Math.floor((40 - y) / 5), y + 4, left > 140])
        }
    }
    left += grid[0].length * 4 + 5
  }
  function layer(dy, r, color) {
    for (const [x, y, warm] of pixels) {
      g.fillStyle = typeof color === 'string' ? color : color(y - 4, warm)
      g.fillRect(x - r, y + dy - r, 1 + r * 2, 1 + r * 2)
    }
  }
  layer(9, 4, '#0a0826')
  layer(4, 4, '#0a0826')
  layer(0, 4, '#0a0826')
  layer(7, 2, (_, b) => (b ? '#a3295a' : '#3f349f'))
  layer(3, 2, (_, b) => (b ? '#fa5044' : '#4267d9'))
  layer(0, 2, '#110f38')
  layer(0, 0, (y, b) => {
    const ramp = b
      ? ['#fffde2', '#ffef9f', '#ffe254', '#ffcd33', '#ffab28', '#ff9027', '#ff742e']
      : ['#ffffff', '#ffffff', '#f3fcff', '#dbfaff', '#a7efff', '#75ddff', '#4dbbff']
    return ramp[y < 2 ? 0 : y < 5 ? 1 : y < 17 ? 2 : y < 20 ? 3 : y < 29 ? 4 : y < 36 ? 5 : 6]
  })
  // Stepped bevels along the top and left edges
  const filled = new Set(pixels.map(([x, y]) => y * c.width + x))
  for (const [x, y, b] of pixels) {
    const key = y * c.width + x
    if (!filled.has(key - 1) || !filled.has(key - c.width)) {
      g.fillStyle = b ? '#fff7ab' : '#ffffff'
      g.fillRect(x, y, 1, 1)
    } else if (!filled.has(key + c.width)) {
      g.fillStyle = b ? '#ed6338' : '#56abed'
      g.fillRect(x, y, 1, 1)
    }
  }
  return c
}
art.logo = logo()

function randomSource(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

function planet(r, ring) {
  const rand = randomSource(533)
  const img = surface(r * 4, r * 3),
    g = img.getContext('2d')
  g.translate(2 * r, Math.floor(1.5 * r))
  const colors = ring
    ? ['#ffe1bc', '#ffb596', '#ff867e', '#ec5e89', '#c34995', '#933e9b', '#693689', '#462977']
    : ['#cefbff', '#96caff', '#6695ff', '#5663d5', '#493aaa', '#392d87', '#33266c', '#281f5d']
  function rings(front) {
    for (let y = -r; y <= r; y++)
      for (let x = -2 * r; x < 2 * r; x++) {
        const f = x * 0.94 - y * 0.342,
          t = y * 0.94 + x * 0.342
        if (t >= 0 !== front) continue
        const d = Math.hypot(f, t * 4.9) / r
        if (d < 1.24 || d > 1.95 || (d > 1.66 && d < 1.74)) continue
        g.fillStyle =
          d < 1.39
            ? '#e068a6'
            : d < 1.53
            ? '#ffacaa'
            : d < 1.66
            ? '#ffdfae'
            : d < 1.86
            ? '#ff998e'
            : '#cb61a2'
        g.fillRect(x, y, 1, 1)
      }
  }
  if (ring) rings(false)
  const bands = Array.from({ length: r * 4 }, () => (rand() > 0.75 ? 1 : 0))
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y) / r
      if (d > 1) continue
      const z = Math.sqrt(1 - d * d)
      const light = (x * 0.51 - y * 0.72) / r + z * 0.33
      const band = Math.floor(r * 2 + y * 0.95 + x * 0.31 + z * r * 0.23)
      let i = Math.floor(3.6 - light * 3.8 + (rand() - 0.5) * 0.45) + bands[band]
      if (d > 0.93 && light > 0.04) i -= 2
      if (d > 0.98) i = light > 0.1 ? 0 : 3
      g.fillStyle = colors[Math.min(7, Math.max(0, i))]
      g.fillRect(x, y, 1, 1)
    }
  if (ring) rings(true)
  return img
}
art.saturn = planet(37, true)
art.moon = planet(21, false)

export function sparkle(g, x, y, r, color) {
  g.fillStyle = color
  g.fillRect(x - r, y - r * 0.13, r * 2, r * 0.26)
  g.fillRect(x - r * 0.13, y - r, r * 0.26, r * 2)
  g.fillRect(x - r * 0.34, y - r * 0.34, r * 0.68, r * 0.68)
}

// A cached low resolution landscape, rendered at integer pixel coordinates.
export function landscape(w, h) {
  const rand = randomSource(1934)
  const c = surface(w, h),
    g = c.getContext('2d')
  function box(x, y, a, b, color) {
    g.fillStyle = color
    g.fillRect(Math.floor(x), Math.floor(y), Math.ceil(a), Math.ceil(b))
  }
  const sky = g.createLinearGradient(0, 0, 0, h)
  ;['#080d2d', '#101540', '#191951', '#29206c', '#583192', '#bc508f', '#ff987e', '#211955'].forEach(
    (color, i) => sky.addColorStop([0, 0.22, 0.46, 0.6, 0.71, 0.805, 0.89, 1][i], color)
  )
  box(0, 0, w, h, sky)
  for (let i = 0; i < 370; i++) {
    const x = rand() * w,
      y = h * (0.61 + rand() * 0.28)
    box(x, y, 2 + rand() * w * 0.09, rand() * 1.8, rand() > 0.5 ? '#ffa8aa22' : '#27197028')
  }
  for (let i = 0; i < (w * h) / 285; i++) {
    const x = Math.floor(rand() * w),
      y = Math.floor(rand() * h * 0.8)
    const color = ['#92a5ff', '#77c5ff', '#ffb3ac', '#fbf1ff', '#cab2ff'][i % 5]
    g.globalAlpha = 0.35 + rand() * 0.65
    if (i % 18 === 0) sparkle(g, x, y, 1.5 + rand() * 1.7, color)
    else box(x, y, 1, 1, color)
  }
  g.globalAlpha = 1
  const horizon = Math.floor(h * 0.89)
  // Layered skyline, with rooftop beacons and neon windows.
  for (let layer = 0; layer < 3; layer++) {
    let x = -5
    while (x < w) {
      const edge = Math.abs(x / w - 0.5) * 2
      const bw = Math.floor(3 + rand() * (6 + layer * 6))
      const bh = Math.floor(
        h * (0.015 + rand() * 0.055 + edge ** 2 * (0.06 + rand() * 0.22)) * (1 - layer * 0.13)
      )
      const top = horizon - bh
      const col = ['#92418c', '#53267c', '#261957'][layer]
      box(x, top, bw, bh, col)
      box(x + 1, top - 2, bw * 0.55, 3, col)
      if (rand() < 0.36) {
        const len = 3 + rand() * bh * 0.48
        box(x + 2, top - len, 1, len, col)
        box(x + 2, top - len, 1, 1, '#ff827f')
      }
      box(x, top, bw, 1, ['#f76c92', '#ae56c9', '#6754c5'][layer])
      for (let j = x + 2; j < x + bw - 2; j += 3)
        for (let k = top + 3; k < horizon - 1; k += 4) {
          if (rand() > 0.43) continue
          box(j, k, rand() > 0.8 ? 2 : 1, 2, ['#dc6696', '#a656bb', '#5654b8'][layer])
        }
      if (layer === 2 && bw > 9)
        box(x + bw - 3, top + 2, 1, bh * 0.4, rand() > 0.5 ? '#ff569d' : '#5aafff')
      x += bw + Math.floor(rand() * 3)
    }
  }
  box(0, horizon, w, h, '#22194d')
  for (let i = 0; i < w * 2; i++) {
    const x = rand() * w,
      y = horizon + rand() * h * 0.11
    g.globalAlpha = rand() * 0.55
    box(
      x,
      y,
      rand() * 10,
      1,
      Math.abs(x / w - 0.5) < 0.22 ? '#fc6f9e' : rand() > 0.6 ? '#634bb7' : '#151433'
    )
  }
  g.globalAlpha = 1
  for (let side = 0; side < 2; side++) {
    g.save()
    if (side) {
      g.translate(w, 0)
      g.scale(-1, 1)
    }
    for (let x = -4; x < w * 0.38; ) {
      const bw = 8 + Math.floor(rand() * 21)
      const y = Math.floor(h * (0.68 + Math.sqrt(x > 0 ? x / w : 0) * 0.51 + rand() * 0.1))
      box(x, y, bw, h, '#0c1032')
      box(x + 4, y - 3, bw * 0.5, 4, '#0c1032')
      box(x, y, bw, 1, '#44347f')
      box(x + bw - 2, y + 1, 2, h, '#251753')
      if (x < w * 0.14) {
        const antenna = 5 + Math.floor(rand() * h * 0.13)
        box(x + 5, y - antenna, 2, antenna, '#0c1032')
        box(x + 5, y - antenna - 1, 2, 2, '#ff4387')
        box(x + 1, y - antenna * 0.6, 10, 1, '#0c1032')
        box(x + 4, y - antenna * 0.4, 4, antenna * 0.4, '#0c1032')
      }
      for (let k = y + 3; k < h; k += 4)
        for (let j = x + 2; j < x + bw - 3; j += 4) {
          if (rand() > 0.4) continue
          box(j, k, 2, 2, rand() < 0.1 ? '#58cfff' : rand() < 0.18 ? '#ec599e' : '#2c2865')
        }
      x += bw
    }
    g.restore()
  }
  return c
}
