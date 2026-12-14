// Original sprite sheets. Each character is one texel, dots are transparent.
const palette = {
  '#': '#0b0d31',
  n: '#272361',
  b: '#4246ac',
  v: '#7564ef',
  l: '#adacff',
  w: '#fffaf1',
  s: '#adddff',
  a: '#578fdc',
  c: '#43eeff',
  t: '#0083be',
  p: '#ff538f',
  r: '#bc235e',
  d: '#701c63',
  h: '#ffa1ac',
  o: '#ff853c',
  y: '#ffdb4e',
  m: '#6dffaf',
  g: '#19bb9b'
}

export function surface(w, h) {
  const c = document.createElement('canvas')
  c.width = Math.round(w)
  c.height = Math.round(h)
  return c
}
export function sprite(rows, mirror = true) {
  const c = surface(rows[0].length * (mirror ? 2 : 1), rows.length)
  const g = c.getContext('2d')
  rows.forEach((row, y) =>
    [...row].forEach((p, x) => {
      if (!palette[p]) return
      g.fillStyle = palette[p]
      g.fillRect(x, y, 1, 1)
      if (mirror) g.fillRect(c.width - 1 - x, y, 1, 1)
    })
  )
  return c
}
export const ship = sprite([
  '................##',
  '...............#ww',
  '...............#sw',
  '..............#asw',
  '..............#asw',
  '.............#asww',
  '.............#asww',
  '............#bswww',
  '............#aswnn',
  '...........#aswncc',
  '...........#awncww',
  '.....#.....#sw#cwc',
  '....#w#...#asw#ccc',
  '....#h#...#sww#ttc',
  '....#p#..#asww#btt',
  '....#pr##aswwwnnbb',
  '...#hpp#aswwwssann',
  '...#hppaswwsswwwaa',
  '...#prnswwsawwwwww',
  '..#hprnwwabnwwwwww',
  '..#hprnabb#nwspppp',
  '.#hprawsn##nswshhp',
  '.#ppaswb#nnbaswwww',
  '#hpaswb#nsw#naswww',
  '#paswb#nsww#nbbaaa',
  '#rawn#nsaab##nnnnn',
  '#bn##nnbnnn##bcccc',
  '###...#bccb#######',
  '.......####.......'
])

export function engines(g, x, y, w, t, boost) {
  const u = w / 36
  for (const side of [-1, 0, 1]) {
    const dx = x + side * u * 9
    const dy = y + u * (side ? 12 : 11)
    const len = (boost ? 2 : 1) * (side ? 1 : 1.6) * (5 + Math.sin(t * 36 + side) * 1.3) * u
    for (let i = 0; i < 3; i++) {
      const b = (side ? 2 : 3) - i * 0.7
      g.fillStyle = ['#f74474', '#ff922e', '#fff36f'][i]
      g.fillRect(dx - b * u, dy, 2 * b * u, len * (0.6 - 0.155 * i))
      g.fillRect(dx - b * u * 0.46, dy, 0.92 * b * u, len * (1 - 0.24 * i))
    }
  }
}
