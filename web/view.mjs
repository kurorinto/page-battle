import { art, blit, landscape, sparkle } from './art.mjs'
import { surface, engines } from './ship.mjs'
import { HEIGHT, limit } from './game.mjs'

function rect(g, x, y, w, h, color) {
  g.fillStyle = color
  g.fillRect(x, y, w, h)
}
function label(g, s, x, y, size, color = '#fff', align = 'center') {
  g.fillStyle = color
  g.textAlign = align
  g.textBaseline = 'middle'
  g.font = 'bold ' + size + 'px Consolas, "Microsoft YaHei", monospace'
  g.fillText(s, x, y)
}
function circle(g, x, y, r, color) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = color
  g.fill()
}
function chromeBar(g, w, title) {
  rect(g, 0, 0, w, 34, '#414482')
  for (let i = 0; i < 3; i++) circle(g, 16 + i * 16, 17, 4.6, ['#ff6886', '#ffcf57', '#5ef2ce'][i])
  rect(g, 66, 6, w - 80, 22, '#222752')
  label(g, title, w / 2 + 15, 17, 13, '#c1ccff')
}

function webPage(game, photo) {
  const w = game.w - 28,
    c = surface(w * 2, 452)
  const g = c.getContext('2d')
  g.scale(2, 2)
  g.imageSmoothingEnabled = false
  if (photo) {
    g.imageSmoothingEnabled = true
    const scale = Math.max(w / photo.width, 226 / photo.height)
    const sw = w / scale,
      sh = 226 / scale
    g.drawImage(
      photo,
      (photo.width - sw) / 2,
      ((photo.height - sh) * (game.level - 1)) / 2,
      sw,
      sh,
      0,
      0,
      w,
      226
    )
    return c
  }
  const l = game.level
  rect(g, 0, 0, w, 226, ['', '#e6eeff', '#cdc7ff', '#131837'][l])
  chromeBar(g, w, ['', 'orbit.search', 'pixel.social', 'system.log'][l])
  if (l === 1) {
    blit(g, art.crab, w / 2 - 77, 85, 46)
    label(g, 'Orbit', w / 2 + 24, 86, 42, '#4b47b2')
    rect(g, w * 0.14, 122, w * 0.72, 36, '#b7c2ed')
    rect(g, w * 0.14 + 2, 124, w * 0.72 - 4, 32, '#fff')
    label(g, 'Page Battle_', w * 0.14 + 14, 141, 16, '#424e97', 'left')
    rect(g, w * 0.86 - 48, 122, 48, 36, '#7066de')
    label(g, '➜', w * 0.86 - 24, 140, 20)
    for (let i = -1; i <= 1; i++) {
      rect(g, w * (0.4 + i * 0.24), 180, w * 0.2, 23, '#bfcdf8')
      rect(g, w * (0.44 + i * 0.24), 189, w * 0.12, 5, '#8599e4')
    }
  } else if (l === 2) {
    const a = (w - 16) / 3
    for (let i = 0; i < 3; i++) {
      const x = 12 + i * a
      rect(g, x, 47, a - 8, 165, '#fcf8ff')
      rect(g, x + 5, 52, a - 18, 95, ['#ef90b1', '#73d5db', '#9a91ea'][i])
      blit(g, [art.squid, art.crab, art.drone][i], x + a * 0.5 - 4, 99, Math.min(84, a - 24))
      rect(g, x + 8, 162, a * 0.6, 8, '#7261ab')
      rect(g, x + 8, 181, a * 0.49, 6, '#bbb4de')
      blit(g, art.heart, x + a - 26, 184, 17)
    }
  } else {
    for (let i = 0; i < 7; i++) {
      const y = 55 + i * 24
      label(g, '0' + (i + 1), 21, y, 14, '#8a88d6')
      rect(g, 46 + (i % 3) * 14, y - 5, w * 0.15, 9, '#fe7fb0')
      rect(g, 54 + (i % 3) * 14 + w * 0.15, y - 5, w * (0.07 + 0.06 * (i % 4)), 9, '#66e5df')
    }
    label(g, '404', w * 0.78, 115, Math.min(80, w * 0.15), '#ffa04e')
    label(g, 'NOT FOUND', w * 0.78, 169, Math.min(19, w * 0.043), '#ff8b99')
  }
  return c
}

export class View {
  constructor(screen, sky) {
    this.screen = screen
    this.sky = sky
    this.g = screen.getContext('2d')
    this.particles = []
    this.shake = 0
    this.resize()
  }
  resize() {
    const w = (this.w = window.innerWidth),
      h = (this.h = window.innerHeight)
    const unit = Math.max(1, Math.min(w / 290, h / 236))
    this.sky.width = Math.round(w / unit)
    this.sky.height = Math.round(h / unit)
    this.sky.getContext('2d').drawImage(landscape(this.sky.width, this.sky.height), 0, 0)
    const dpr = Math.min(devicePixelRatio, 2)
    this.screen.width = w * dpr
    this.screen.height = h * dpr
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.g.imageSmoothingEnabled = false
    this.layout()
  }
  layout(game = this.game) {
    this.game = game
    if (!game) return
    this.scale = Math.min(this.w / game.w, this.h / HEIGHT)
    this.ox = (this.w - game.w * this.scale) / 2
    this.oy = (this.h - HEIGHT * this.scale) / 2
  }
  world(x, y) {
    return { x: (x - this.ox) / this.scale, y: (y - this.oy) / this.scale }
  }
  begin(game, photo) {
    this.layout(game)
    this.photo = photo
    this.particles = []
    this.shake = 0
    this.page = null
    this.pageIndex = 0
  }
  space(t) {
    const { g, w, h } = this
    const unit = Math.min(h, w * 1.25)
    g.clearRect(0, 0, w, h)
    for (let i = 1; i <= 33; i++) {
      g.globalAlpha = 0.5 + 0.43 * Math.sin(t * 2 + i * 4)
      sparkle(
        g,
        (((i * 173) % 101) / 101) * w,
        (((i * 79) % 103) / 133) * h,
        unit * (0.003 + (i % 4) * 0.0013),
        i % 2 ? '#fff6ce' : '#95dcff'
      )
    }
    g.globalAlpha = 1
    for (let i = 0; i < 4; i++) {
      const u = (t * 0.15 + i * 0.258) % 1
      const x = w * (0.24 + (i % 2) * 0.68) - u * unit * 0.45
      const y = h * (0.04 + Math.floor(i / 2) * 0.33) + u * unit * 0.235
      for (let j = 0; j < 19; j++) {
        g.globalAlpha = (1 - j / 19) * Math.sin(u * Math.PI)
        rect(
          g,
          x + j * unit * 0.004,
          y - j * unit * 0.002,
          unit * 0.005,
          unit * 0.0025,
          j < 2 ? '#fff' : '#9595ff'
        )
      }
    }
    g.globalAlpha = 1
    const mobile = w < h * 0.94
    blit(
      g,
      art.saturn,
      w * (mobile ? 0.155 : 0.085),
      h * (mobile ? 0.175 : 0.295) + Math.sin(t * 0.56) * 3,
      Math.min(w * (mobile ? 0.246 : 0.172), h * 0.32)
    )
    blit(
      g,
      art.moon,
      w * 0.882,
      h * (mobile ? 0.155 : 0.19) - Math.sin(t * 0.4) * 3,
      Math.min(w * 0.15, h * 0.21)
    )
  }
  menu(t) {
    this.space(t)
    const { w, h, g } = this
    const mobile = w < h * 0.94
    const size = Math.min(w * (mobile ? 0.91 : 0.64), h * 1.13)
    const cy = h * (mobile ? 0.295 : 0.292)
    const logoY = cy + Math.sin(t * 1.45) * 3
    blit(g, art.logo, w * 0.5, logoY, size)
    for (const [x, y, z] of [
      [-0.433, -0.052, 0],
      [0.15, 0.035, 2],
      [0.46, -0.068, 4]
    ]) {
      sparkle(
        g,
        w * 0.5 + size * x,
        logoY + y * size,
        (0.011 + 0.006 * Math.sin(3 * t + z)) * size,
        '#fffde7'
      )
    }
    const ship = Math.min(h * 0.158, w * 0.235)
    const y = h * (mobile ? 0.462 : 0.472) + Math.sin(3 * t) * h * 0.006
    engines(g, w * 0.5, y, ship, t, false)
    blit(g, art.ship, w * 0.5, y, ship)
    for (let i = 0; i < 12; i++) {
      const u = (i / 12 + t * 1.6) % 1
      g.globalAlpha = 1 - u
      rect(
        g,
        w * 0.5 + (((i * 17) % 13) - 6) * ship * 0.019,
        y + ship * (0.45 + 0.47 * u),
        ship * 0.026,
        ship * 0.055,
        '#ffbb54'
      )
    }
    g.globalAlpha = 1
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const x = w * 0.5 + side * Math.min(w * (0.228 + i * 0.164), h * (0.245 + i * 0.159))
        const ey = h * (0.483 - i * 0.046) + Math.sin(t * 2 + side + i * 1.1) * h * 0.011
        blit(g, i ? art.crab : art.squid, x, ey, ship * (i ? 0.39 : 0.51))
      }
    }
  }
  effect(e) {
    const big = e.type === 'break' || e.type === 'hurt'
    if (big) this.shake = e.kind === 'tile' ? 2 : e.kind === 'boss' ? 12 : 6
    const colors =
      e.type === 'hurt'
        ? ['#ff3057', '#ff9564']
        : e.type === 'dash' || e.type === 'pickup'
        ? ['#64efff', '#dbfff8']
        : ['#fff6c7', '#ffca53', '#ff657c', '#90ccff']
    if (e.type === 'fire') return
    const count = big ? 19 : e.type === 'spark' ? 4 : 10
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2,
        v = 25 + Math.random() * (big ? 235 : 110)
      const life = (big ? 0.32 : 0.11) + Math.random() * 0.22
      this.particles.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life,
        max: life,
        size: big ? 3 + Math.random() * 6 : 3,
        color: colors[i % colors.length]
      })
    }
    // Break a tile into six rotating pieces of the actual page texture.
    if (e.kind === 'tile' && this.page) {
      const w = e.width / 3,
        h = e.height / 2
      for (let row = 0; row < 2; row++)
        for (let col = 0; col < 3; col++) {
          const x = e.x + w * (col - 1),
            y = e.y + h * (row - 0.5)
          const life = 0.28 + Math.random() * 0.19
          this.particles.push({
            x,
            y,
            vx: (col - 1) * 129 + Math.random() * 70 - 35,
            vy: row * 140 - Math.random() * 155,
            life,
            max: life,
            sx: (x - w / 2 - 14) * 2,
            sy: (y - h / 2 - 94) * 2,
            w,
            h,
            spin: Math.random() * 14 - 7,
            texture: this.page
          })
        }
    }
    if (big)
      this.particles.push({
        x: e.x,
        y: e.y,
        vx: 0,
        vy: 0,
        life: 0.25,
        max: 0.25,
        radius: e.kind === 'boss' ? 160 : 45
      })
    if (e.points)
      this.particles.push({
        x: e.x,
        y: e.y,
        vx: 0,
        vy: -58,
        life: 0.6,
        max: 0.6,
        text: '+' + e.points
      })
    if (this.particles.length > 500) this.particles.splice(0, this.particles.length - 500)
  }
  render(dt) {
    const { g, game: q, scale, ox, oy } = this
    const p = q.player,
      t = q.time,
      w = q.w
    this.space(t)
    rect(g, 0, 0, this.w, this.h, '#0609228a')
    g.save()
    g.translate(ox, oy)
    g.scale(scale, scale)
    if (ox > 10) {
      rect(g, 0, 0, w, HEIGHT, '#0b0e2e5c')
      for (const x of [0, w]) rect(g, x, 0, 1.5, HEIGHT, '#606bb566')
    }
    if (this.shake > 0.1) {
      g.translate(this.shake * Math.sin(120 * t), this.shake * Math.cos(131 * t))
      this.shake *= Math.exp(-13 * dt)
    }
    if (this.pageIndex !== q.level && !q.boss) {
      this.pageIndex = q.level
      this.page = webPage(q, this.photo)
    }
    g.save()
    // Let a new page snap into place just before the first shot arrives.
    const enter = limit(q.age / 0.22, 0, 1)
    g.translate(0, -120 * (1 - enter) ** 3)
    g.globalAlpha = enter
    for (const obj of q.targets) {
      const { x, y, w: a, h: b, flash } = obj
      const left = x - a * 0.5,
        top = y - b * 0.5
      if (obj.type === 'tile') {
        g.drawImage(
          this.page,
          (left - 14) * 2,
          (top - 94) * 2,
          a * 2,
          b * 2,
          left + 0.65,
          top + 0.65,
          a - 1.3,
          b - 1.3
        )
        if (obj.hp < obj.max) {
          g.strokeStyle = '#151342'
          g.lineWidth = 2
          g.beginPath()
          g.moveTo(x, top)
          g.lineTo(x - 9, y + 4)
          g.lineTo(x + 6, y - 4)
          g.lineTo(x, top + b)
          g.stroke()
        }
      } else if (obj === q.boss) {
        rect(g, left - 3, top - 3, a + 6, b + 6, '#ff568b')
        rect(g, left, top, a, b, '#351b54')
        rect(g, left, top, a, 24, '#bf3371')
        label(g, '404   ×', x, top + 13, 16)
        blit(g, art.squid, x, y + 13, 98 + Math.sin(t * 5) * 9)
        rect(g, left, top - 18, a, 8, '#481a4b')
        rect(g, left, top - 18, (a * obj.hp) / obj.max, 8, '#ff5794')
      } else {
        blit(g, art[obj.type], x, y, a, b)
        if (obj.hp < obj.max) rect(g, left, top - 6, (a * obj.hp) / obj.max, 3, '#ff7795')
      }
      if (flash) rect(g, left, top, a, b, '#ffffff8a')
    }
    g.restore()
    for (const s of q.shots) {
      if (s.y < 80) continue
      rect(g, s.x - 5, s.y, 10, 23, '#36ebff45')
      rect(g, s.x - 3, s.y, 6, 16, '#35f8ff')
      rect(g, s.x - 1.5, s.y, 3, 12, 'white')
    }
    for (const h of q.hazards) {
      circle(g, h.x, h.y, 13, '#ff285b42')
      if (h.wait > 0) {
        sparkle(g, h.x, h.y, 10 + Math.sin(t * 36) * 4, '#ff684c')
        continue
      }
      circle(g, h.x, h.y, 8, '#ff2b5d')
      circle(g, h.x, h.y, 5, '#ffad43')
      circle(g, h.x, h.y, 3, '#fffdd7')
    }
    for (const d of q.drops) {
      const col = { spread: '#ffdd56', shield: '#54ffff', life: '#ff7297' }[d.kind]
      circle(g, d.x, d.y, 17, col)
      circle(g, d.x, d.y, 14, '#171544')
      label(g, { spread: '三', shield: '盾', life: '+' }[d.kind], d.x, d.y, 18, col)
    }
    for (const a of this.particles) {
      a.life -= dt
      a.x += a.vx * dt
      a.y += a.vy * dt
      g.globalAlpha = limit((a.life / a.max) * 2, 0, 1)
      if (a.texture) {
        a.vy += 790 * dt
        g.save()
        g.translate(a.x, a.y)
        g.rotate((a.max - a.life) * a.spin)
        g.scale(a.life / a.max, a.life / a.max)
        g.drawImage(a.texture, a.sx, a.sy, a.w * 2, a.h * 2, -a.w / 2, -a.h / 2, a.w - 1, a.h - 1)
        g.restore()
      } else if (a.radius) {
        g.strokeStyle = '#ffce6e'
        g.lineWidth = (6 * a.life) / a.max
        g.beginPath()
        g.arc(a.x, a.y, a.radius * (1 - (a.life / a.max) ** 2), 0, Math.PI * 2)
        g.stroke()
      } else if (a.text) {
        label(g, a.text, a.x + 1, a.y + 2, 16, '#16102f')
        label(g, a.text, a.x, a.y, 16, '#ffdc62')
      } else {
        a.vy += dt * 320
        rect(g, a.x, a.y, a.size, a.size, a.color)
      }
    }
    this.particles = this.particles.filter((a) => a.life > 0)
    g.globalAlpha = 1
    if (!p.hp) {
      g.restore()
      return
    }
    if (p.shield || p.dash) {
      circle(g, p.x, p.y, 36, '#31ffff33')
      g.strokeStyle = '#6df7ff'
      g.lineWidth = 2
      g.stroke()
    }
    if (p.dash)
      for (let i = 1; i < 5; i++) {
        g.globalAlpha = 0.5 - 0.1 * i
        blit(g, art.ship, p.x - p.vx * 0.012 * i, p.y - p.vy * 0.012 * i, 46)
      }
    g.globalAlpha = p.immune && !p.dash && Math.sin(t * 32) > 0 ? 0.38 : 1
    g.save()
    g.translate(p.x, p.y)
    g.rotate(limit(p.vx * 0.00036, -0.24, 0.24))
    engines(g, 0, 0, 50, t, p.dash || p.vy < -80)
    blit(g, art.ship, 0, 0, 50)
    g.restore()
    g.globalAlpha = 1
    if (q.delay || q.age < 1.55) {
      const txt = q.delay
        ? '页面已清除！'
        : q.boss
        ? '警告  ·  404 入侵'
        : '第 ' +
          q.level +
          ' 关  ·  ' +
          (this.photo ? '自定义页面' : ['', '搜索首页', '像素社区', '错误日志'][q.level])
      g.globalAlpha = q.delay ? 1 : Math.min(1, (1.55 - q.age) * 2)
      rect(g, w / 2 - 142, 456, 284, 52, '#0a0c31e6')
      label(g, txt, w / 2, 483, 22, '#ffe076')
    }
    g.restore()
  }
}
