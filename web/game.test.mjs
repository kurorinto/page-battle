import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, STEP, firstHit, integrate } from './game.mjs'

test('damped motion gives the same displacement and velocity at different frame rates', () => {
  const expected = integrate(0, 0, 400, 17, 1)
  for (const fps of [10, 30, 60, 90, 120, 144, 240]) {
    let state = [0, 0]
    for (let i = 0; i < fps; i++) state = integrate(...state, 400, 17, 1 / fps)
    assert.ok(Math.abs(state[0] - expected[0]) < 1e-8)
    assert.ok(Math.abs(state[1] - expected[1]) < 1e-8)
  }
})

test('a fast shot hits the closest surviving target, including edge contacts', () => {
  const shot = { x: 14, y: 500, r: 4 }
  const near = { x: 0, y: 300, w: 20, h: 1, hp: 1 },
    far = { ...near, y: 200 }
  assert.equal(firstHit(shot, 0, [far, near]), near)
  assert.equal(firstHit(shot, 304.5, [near]), near)
  assert.equal(firstHit(shot, 305, [near]), null)
  assert.equal(firstHit({ ...shot, x: 15 }, 0, [near]), null)
  near.hp = 0
  assert.equal(firstHit(shot, 0, [far, near]), far)
})

test('dash cooldown, invulnerability, clamps and recovery', () => {
  const q = new Game(336)
  q.step(STEP, { dash: true, x: -1 })
  const p = q.player
  assert.ok(p.immune > 0)
  for (let i = 0; i < 100; i++) q.step(STEP, { dash: true, x: -1, y: 1 })
  assert.equal(p.x, 25)
  assert.ok(p.y <= 683)
  assert.equal(p.dash, 0)
  assert.ok(p.cool > 0)
  const hit = { x: p.x, y: p.y, vx: 0, vy: 0, wait: 0 }
  q.hazards.push({ ...hit }, { ...hit })
  q.step(STEP)
  assert.equal(p.hp, 3)
  q.drops.push({ ...hit, kind: 'life' }, { ...hit, kind: 'shield' }, { ...hit, kind: 'spread' })
  q.step(STEP)
  assert.equal(p.hp, 4)
  assert.ok(p.shield && p.spread)
  q.step(STEP, { fire: true })
  assert.equal(q.shots.length, 3)
})

test('a lost game stops and a new game starts clean', () => {
  const q = new Game(390, () => 0.5)
  for (let i = 0; i < STEP ** -1 * 50; i++) q.step(STEP)
  assert.equal(q.outcome, 'lost')
  const end = q.time
  q.step(STEP, { fire: true })
  assert.equal(q.time, end)
  const fresh = new Game(390)
  assert.equal(fresh.score, 0)
  assert.equal(fresh.level, 1)
  assert.equal(fresh.hazards.length, 0)
  assert.equal(fresh.player.hp, 4)
})

for (const [width, interval] of [
  [336, 1.24],
  [1050, 2.2]
]) {
  test('sweeping the field can clear three pages and the boss at width ' + width, () => {
    const q = new Game(width, () => 0.61)
    const levels = new Set()
    for (let i = 0; i < 120 * 90 && !q.outcome; i++) {
      levels.add(q.level)
      q.step(STEP, { x: Math.sign(Math.cos((q.time * Math.PI) / interval)), fire: true })
      q.events.length = 0
      assert.ok(q.shots.length < 35)
    }
    assert.deepEqual([...levels], [1, 2, 3, 4])
    assert.equal(q.outcome, 'win')
    assert.equal(q.boss.hp, 0)
    assert.ok(q.maxCombo > 1 && q.score > 10000)
  })
}
