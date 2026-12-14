export const HEIGHT = 740
export const STEP = 1 / 120
export const limit = (x, a, b) => Math.min(b, Math.max(a, x))

// Integrate dv/dt = k (target - v) exactly for a constant control input.
export function integrate(x, v, target, k, dt) {
  const decay = Math.exp(-k * dt)
  return [x + target * dt + ((v - target) * (1 - decay)) / k, target + (v - target) * decay]
}

// Earliest contact along a vertical shot, including both endpoints and radius.
export function firstHit(shot, end, targets) {
  let hit = null,
    nearest = end
  for (const t of targets) {
    if (t.hp <= 0 || Math.abs(t.x - shot.x) > t.w / 2 + shot.r) continue
    const edge = t.y + t.h / 2 + shot.r
    if (shot.y < t.y - t.h / 2 - shot.r || edge < nearest) continue
    if (!hit || edge > nearest) {
      nearest = edge
      hit = t
    }
  }
  return hit
}

export class Game {
  constructor(width, random = Math.random) {
    this.w = width
    this.random = random
    this.time = 0
    this.score = 0
    this.combo = 0
    this.chain = 0
    this.maxCombo = 0
    this.level = 0
    this.player = {
      x: width / 2,
      y: 620,
      vx: 0,
      vy: 0,
      hp: 4,
      immune: 0,
      dash: 0,
      cool: 0,
      spread: 0,
      shield: 0,
      fire: 0
    }
    this.outcome = ''
    this.events = []
    this.nextLevel()
  }

  nextLevel() {
    this.level++
    this.age = 0
    this.delay = 0
    this.shots = []
    this.hazards = []
    this.drops = []
    this.targets = []
    this.chain = 0
    this.combo = 0
    this.clock = 1.4
    this.volley = 0
    this.kills = 0
    const w = this.w,
      level = this.level
    if (level === 4) {
      this.boss = {
        type: 'boss',
        x: w / 2,
        y: 192,
        w: Math.min(w * 0.47, 226),
        h: 132,
        hp: 68,
        max: 68,
        flash: 0
      }
      this.targets.push(this.boss)
      return
    }
    const columns = [0, 8, 10, 12][level],
      rows = level + 3
    const dx = (w - 28) / columns,
      dy = 226 / rows
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < columns; j++) {
        const hp = level > 1 && i > 0 && (i + j) % 4 === 0 ? 2 : 1
        this.targets.push({
          type: 'tile',
          x: 14 + (j + 0.5) * dx,
          y: 94 + (i + 0.5) * dy,
          w: dx,
          h: dy,
          hp,
          max: hp,
          flash: 0
        })
      }
    for (let i = 0; i < level + 2; i++) {
      const home = ((i + 0.5) * w) / (level + 2)
      this.targets.push({
        type: ['squid', 'crab', 'drone'][(i + level - 1) % 3],
        home,
        x: home,
        y: 377,
        w: 46,
        h: 35,
        phase: i * 1.6,
        hp: level + 2,
        max: level + 2,
        flash: 0
      })
    }
  }

  event(type, obj, extra = {}) {
    this.events.push({ type, x: obj.x, y: obj.y, ...extra })
  }

  move(dt, input) {
    const p = this.player
    for (const key of ['immune', 'dash', 'cool', 'fire', 'spread', 'shield'])
      p[key] = Math.max(0, p[key] - dt)
    let dx = input.x || 0,
      dy = input.y || 0
    if (input.point) {
      dx = (input.point.x - p.x) / 46
      dy = (input.point.y - p.y) / 46
    }
    const mag = Math.max(1, Math.hypot(dx, dy))
    dx /= mag
    dy /= mag
    const speed = Math.min(490, this.w * 0.86)
    if (input.dash && !p.cool) {
      if (!dx && !dy) dx = p.x < this.w / 2 ? 1 : -1
      p.dash = 0.145
      p.cool = 2.4
      p.immune = Math.max(p.immune, 0.35)
      p.vx = dx * speed * 2.9
      p.vy = dy * speed * 2.9
      this.event('dash', p)
    }
    if (p.dash) {
      p.x += p.vx * dt
      p.y += p.vy * dt
    } else {
      const response = input.point ? 32 : 17
      ;[p.x, p.vx] = integrate(p.x, p.vx, dx * speed, response, dt)
      ;[p.y, p.vy] = integrate(p.y, p.vy, dy * speed, response, dt)
    }
    const x = limit(p.x, 25, this.w - 25),
      y = limit(p.y, 433, HEIGHT - 57)
    if (p.x !== x) p.vx = 0
    if (p.y !== y) p.vy = 0
    p.x = x
    p.y = y
    if (input.fire && p.fire <= 0 && !this.delay) {
      p.fire = 0.098
      for (const vx of p.spread ? [-183, 0, 183] : [0]) {
        this.shots.push({ x: p.x, y: p.y - 18, vx, r: 4 })
      }
      this.event('fire', p)
    }
  }

  damage(t, shot) {
    t.hp--
    t.flash = 0.075
    this.event('spark', { x: shot.x, y: Math.min(shot.y, t.y + t.h / 2) })
    if (t.hp > 0) {
      if (t === this.boss) this.score += 15
      return
    }
    this.chain = this.combo > 0 ? this.chain + 1 : 1
    this.maxCombo = Math.max(this.maxCombo, this.chain)
    this.combo = 1.7
    const points =
      (t === this.boss ? 2000 : t.type === 'tile' ? 50 : 200) *
      Math.min(5, 1 + Math.floor(this.chain / 5))
    this.score += points
    this.event('break', t, { points, kind: t.type, width: t.w, height: t.h })
    if (t === this.boss) return
    this.kills++
    if (this.kills % 10 === 4) {
      const kind = ['spread', 'shield', 'life'][Math.floor(this.kills / 10) % 3]
      this.drops.push({ x: t.x, y: t.y, kind })
    }
  }

  attack(dt) {
    this.clock -= dt
    if (this.clock > 0) return
    const boss = this.boss,
      p = this.player,
      level = this.level
    this.volley++
    const angry = boss && boss.hp <= boss.max / 2
    this.clock = boss ? (angry ? 0.65 : 0.9) : 1.45 - level * 0.21
    const flyers = this.targets.filter((t) => t.type !== 'tile')
    const sources = flyers.length ? flyers : this.targets
    if (!sources.length) return
    const source = sources[Math.floor(this.random() * sources.length)]
    const aim = Math.atan2(p.x - source.x, p.y - source.y)
    const speed = boss ? (angry ? 252 : 217) : 140 + level * 26
    const n = boss ? (angry ? 3 : 2) : level === 3 && this.volley % 2 === 0 ? 1 : 0
    for (let i = -n; i <= n; i++) {
      const a =
        boss && this.volley % 2 === 0 ? i * 0.34 + Math.sin(this.age * 2) * 0.2 : aim + i * 0.245
      this.hazards.push({
        x: source.x,
        y: source.y + source.h / 2,
        vx: speed * Math.sin(a),
        vy: speed * Math.cos(a),
        wait: 0.32
      })
    }
  }

  step(dt, input = {}) {
    if (this.outcome) return
    this.time += dt
    this.age += dt
    this.combo = Math.max(0, this.combo - dt)
    this.move(dt, input)
    const p = this.player
    if (this.delay) {
      this.delay -= dt
      if (this.delay <= 0) this.nextLevel()
      return
    }
    for (const t of this.targets) {
      t.flash = Math.max(0, t.flash - dt)
      if (t === this.boss) {
        t.x = this.w / 2 + Math.sin(this.age * 1.32) * (this.w - t.w - 32) * 0.47
        t.y = 201 + Math.cos(this.age * 2.4) * 42
      } else if (t.type !== 'tile') {
        t.x = t.home + Math.sin(this.age * 1.9 + t.phase) * Math.min(42, this.w / 22)
        t.y = 371 + Math.sin(this.age * 3 + t.phase) * 15
      }
    }
    for (const shot of this.shots) {
      const end = shot.y - 880 * dt
      shot.x += shot.vx * dt
      const t = firstHit(shot, end, this.targets)
      if (t) this.damage(t, shot)
      shot.y = t ? -1 : end
    }
    this.shots = this.shots.filter((s) => s.y > 0 && s.x >= 0 && s.x <= this.w)
    this.targets = this.targets.filter((t) => t.hp > 0)
    if (!this.targets.length) {
      this.shots = []
      this.hazards = []
      this.drops = []
      if (this.boss) this.outcome = 'win'
      else this.delay = 1.35
      return
    }
    this.attack(dt)
    for (const d of this.drops) {
      d.y += dt * 159
      if (Math.hypot(p.x - d.x, p.y - d.y) < 42) {
        if (d.kind === 'life') {
          if (p.hp < 4) p.hp++
          else this.score += 400
        } else p[d.kind] = d.kind === 'shield' ? 6 : 9
        this.event('pickup', d, { kind: d.kind })
        d.y = HEIGHT + 50
      }
    }
    this.drops = this.drops.filter((d) => d.y < HEIGHT + 24)
    for (const h of this.hazards) {
      if (h.wait > 0) {
        h.wait -= dt
        continue
      }
      h.x += h.vx * dt
      h.y += h.vy * dt
      if (Math.hypot(p.x - h.x, p.y - h.y) < (p.shield ? 35 : 17)) {
        h.y = HEIGHT + 50
        if (!p.shield && !p.immune) {
          p.hp--
          p.immune = 1.65
          this.combo = 0
          this.event('hurt', p)
          if (!p.hp) this.outcome = 'lost'
        }
      }
    }
    this.hazards = this.hazards.filter((h) => h.y < HEIGHT + 16 && h.x > -16 && h.x < this.w + 16)
  }
}
