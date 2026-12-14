import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Damage, trace } from './targets.mjs'
import { fly, wrap, launch } from './flight.mjs'

const idle = { thrust: false, brake: false, left: 0, right: 0 }
function craft() {
  return { x: 500, y: 750, vx: 0, vy: 0, angle: 0 }
}

test('turning changes thrust and shot direction, without steering existing momentum', () => {
  const ship = craft()
  fly(ship, { ...idle, thrust: true }, 0.2, 1000, 1000)
  assert.ok(ship.vy < 0)
  fly(ship, { ...idle, right: 1 }, Math.PI / 2 / 4.65, 1000, 1000)
  assert.ok(ship.vy < 0 && ship.vx === 0)
  const shot = launch(ship)
  assert.ok(shot.x > ship.x && shot.vx > 0 && Math.abs(shot.vy) < 1e-6)
  fly(ship, { ...idle, thrust: true }, 0.1, 1000, 1000)
  assert.ok(ship.vx > 0)
})

test('flight is rate independent, with stronger damping while braking', () => {
  const states = [30, 60, 120, 240].map((hz) => {
    const p = craft()
    for (let i = 0; i < hz; i++) fly(p, { ...idle, thrust: true }, 1 / hz, 1000, 1000)
    return p
  })
  for (const p of states) assert.ok(Math.abs(p.y - states[0].y) < 1e-7)
  fly(states[0], idle, 0.1, 1000, 1000)
  fly(states[1], { ...idle, brake: true }, 0.1, 1000, 1000)
  assert.ok(Math.abs(states[1].vy) < Math.abs(states[0].vy))
  assert.equal(wrap(-1, 500), 499)
  assert.equal(wrap(1020, 500), 20)
})

test('swept hit test stops at the first thin element and includes endpoints', () => {
  const shot = { x: 5, y: 9, vx: 300, vy: -400 }
  assert.equal(
    trace(shot, 0.1, (x, y) => (Math.floor(y) === 1 ? 'first' : y < 0 ? 'second' : null)),
    'first'
  )
  assert.equal(
    trace({ x: 0, y: 0, vx: 10, vy: 0 }, 0.1, (x) => x === 1),
    true
  )
})

test('restores inline styles and priorities, while keeping page edits', () => {
  function node(value) {
    return {
      style: {
        display: value,
        priority: 'important',
        getPropertyValue() {
          return this.display
        },
        getPropertyPriority() {
          return this.priority
        },
        setProperty(k, v, p) {
          this.display = v
          this.priority = p
        },
        removeProperty() {
          this.display = ''
        }
      },
      hasAttribute() {
        return true
      }
    }
  }
  const damage = new Damage(),
    a = node('flex'),
    b = node('grid')
  assert.equal(damage.hide(a), true)
  assert.equal(damage.hide(a), false)
  assert.equal(a.style.display, 'none')
  damage.hide(b)
  b.style.display = 'block'
  damage.repair()
  assert.equal(a.style.display, 'flex')
  assert.equal(a.style.priority, 'important')
  assert.equal(b.style.display, 'block')
  assert.equal(damage.changes.size, 0)
})

test('installer, download and import file contain the same single self-contained bookmark', async () => {
  const [html, bookmarks] = await Promise.all(
    ['index.html', 'Page Battle Bookmarks.html'].map((file) =>
      readFile(new URL('../docs/' + file, import.meta.url), 'utf8')
    )
  )
  const urls = [...bookmarks.matchAll(/HREF="(javascript:[^"]+)"/g)]
  assert.equal(urls.length, 1)
  const url = urls[0][1]
  const normalized = (s) => s.replaceAll('\r\n', '\n')
  const download = html.match(/data:text\/html;base64,([^"]+)/)[1]
  assert.equal(normalized(Buffer.from(download, 'base64').toString()), normalized(bookmarks))
  assert.equal(html.split(url).length, 3)
  const code = decodeURIComponent(url.slice('javascript:'.length))
  assert.match(code, /^void /)
  assert.match(code, /elementFromPoint/)
  assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|sendBeacon|https?:\/\//)
})
