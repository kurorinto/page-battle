import { ship, engines, surface } from '../web/ship.mjs'
import { STEP } from '../web/game.mjs'
import { fly, launch, wrap } from './flight.mjs'
import { Damage, targetAt, trace } from './targets.mjs'

const token = Symbol.for('page-battle:session')
if (typeof window[token] === 'function') window[token]()
else if (document.body) play()

function play() {
  const layer = surface(1, 1)
  const ctx = layer.getContext('2d')
  if (!ctx) return
  layer.setAttribute('data-page-battle', '')
  layer.setAttribute('aria-hidden', 'true')
  const style = {
    all: 'initial',
    position: 'fixed',
    top: '0',
    left: '0',
    display: 'block',
    'pointer-events': 'none',
    'z-index': '2147483647',
    width: '100vw',
    height: '100vh',
    background: 'transparent',
    'box-sizing': 'border-box'
  }
  for (const [prop, value] of Object.entries(style))
    layer.style.setProperty(prop, value, 'important')
  const preview = document.getElementById('page-battle-demo-ship')?.getBoundingClientRect()
  const craft = {
    x: preview?.width ? preview.left + preview.width / 2 : innerWidth / 2,
    y: preview?.height ? preview.top + preview.height / 2 : innerHeight * 0.72,
    angle: 0,
    vx: 0,
    vy: 0
  }
  const keys = new Set(),
    damage = new Damage(),
    controller = new AbortController()
  let width,
    height,
    id,
    last = performance.now(),
    acc = 0,
    time = 0,
    next = 0
  let shots = [],
    particles = [],
    score = 0,
    combo = 0,
    deadline = 0,
    paused = false,
    tap = false,
    thrust = false
  let hint = 'W 推进   A D 转向   S 刹车   空格 射击   R 还原   Esc 退出',
    hintEnd = 6
  function resize() {
    width = innerWidth
    height = innerHeight
    const scale = Math.min(devicePixelRatio || 1, 2)
    layer.width = width * scale
    layer.height = height * scale
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.imageSmoothingEnabled = false
    craft.x = wrap(craft.x, width)
    craft.y = wrap(craft.y, height)
    render()
  }
  function release() {
    keys.clear()
    tap = thrust = false
    last = performance.now()
    acc = 0
  }
  function stop() {
    cancelAnimationFrame(id)
    controller.abort()
    layer.remove()
    delete window[token]
    damage.repair()
  }
  function listen(type, handler) {
    window.addEventListener(type, handler, { capture: true, signal: controller.signal })
  }
  const codes = [
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'KeyW',
    'KeyA',
    'KeyD',
    'KeyS',
    'Space',
    'KeyP',
    'KeyR',
    'Escape'
  ]
  function keyboard(e) {
    if (e.type === 'keyup') {
      if (keys.delete(e.code)) {
        e.preventDefault()
        e.stopPropagation()
      }
      return
    }
    if (!codes.includes(e.code) || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code !== 'Escape') {
      const origin = e.composedPath()[0]
      if (origin?.isContentEditable || origin?.closest?.('input,textarea,select,[role=textbox]'))
        return
      if (paused && e.code !== 'KeyP') return
    }
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.repeat) return
    if (e.code === 'Escape') {
      stop()
      return
    }
    if (e.code === 'KeyP') {
      paused = !paused
      release()
      render()
      return
    }
    if (e.code === 'KeyR') {
      damage.repair()
      shots = []
      particles = []
      score = combo = deadline = 0
      hint = '页面已还原 · 可以重新开火'
      hintEnd = time + 1.5
      release()
      return
    }
    keys.add(e.code)
    if (e.code === 'Space') tap = true
  }
  function explode(hit, shot) {
    const { node, rect } = hit
    const css = getComputedStyle(node)
    const palette = ['#ffcb36', '#ff5871', '#58ecff', css.color, css.backgroundColor]
    if (!damage.hide(node)) return
    combo = time < deadline ? combo + 1 : 1
    deadline = time + 1.45
    const points = 100 * Math.min(5, combo)
    score += points
    const x = Math.min(Math.max(shot.x, rect.left), rect.right)
    const y = Math.min(Math.max(shot.y, rect.top), rect.bottom)
    const count = Math.min(40, 12 + Math.ceil(Math.sqrt(rect.width * rect.height) / 6))
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 2 * Math.PI,
        speed = 60 + Math.random() * 290
      const px = rect.left + Math.random() * rect.width
      const py = rect.top + Math.random() * rect.height
      particles.push({
        x: i % 2 ? px : x,
        y: i % 2 ? py : y,
        vx: speed * Math.cos(a),
        vy: Math.sin(a) * speed - 80,
        size: 3 + Math.random() * 8,
        color: palette[i % 5],
        life: 0.32 + Math.random() * 0.35
      })
    }
    particles.push({ x, y, vx: 0, vy: -62, text: '+' + points, life: 0.68 })
    particles.push({ x, y, vx: 0, vy: 0, ring: true, life: 0.21 })
    if (particles.length > 480) particles.splice(0, particles.length - 480)
  }
  function step(lookup) {
    time += STEP
    const down = (a, b) => Number(keys.has(a) || keys.has(b))
    thrust = down('KeyW', 'ArrowUp')
    fly(
      craft,
      {
        thrust,
        brake: down('KeyS', 'ArrowDown'),
        left: down('KeyA', 'ArrowLeft'),
        right: down('KeyD', 'ArrowRight')
      },
      STEP,
      width,
      height
    )
    if ((tap || keys.has('Space')) && time >= next) {
      shots.push(launch(craft))
      next = time + 0.098
    }
    tap = false
    if (shots.length)
      shots = shots.filter((shot) => {
        const hit = trace(shot, STEP, lookup)
        if (hit) {
          explode(hit, shot)
          return false
        }
        return shot.x >= 0 && shot.y >= 0 && shot.x < width && shot.y < height
      })
    if (particles.length)
      particles = particles.filter((p) => {
        p.x += p.vx * STEP
        p.y += p.vy * STEP
        if (p.size) p.vy += 740 * STEP
        p.life -= STEP
        return p.life > 0
      })
  }
  function badge(text, y, small = false) {
    ctx.font = 'bold ' + (small ? 13 : 15) + 'px Consolas, "Microsoft YaHei", sans-serif'
    const w = Math.min(width - 16, Math.ceil(ctx.measureText(text).width) + 32)
    ctx.fillStyle = 'rgba(14,16,45,.92)'
    ctx.beginPath()
    ctx.roundRect((width - w) / 2, y, w, 34, 8)
    ctx.fill()
    ctx.fillStyle = small ? '#fff' : '#ffdf5d'
    ctx.fillText(text, width / 2, y + 18, w - 16)
  }
  function render() {
    ctx.clearRect(0, 0, width, height)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineCap = 'round'
    for (const s of shots) {
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.lineTo(s.x - s.vx * 0.014, s.y - s.vy * 0.014)
      ctx.strokeStyle = '#34185c'
      ctx.lineWidth = 8
      ctx.stroke()
      ctx.strokeStyle = '#ff4e6a'
      ctx.lineWidth = 5
      ctx.stroke()
      ctx.strokeStyle = '#fff8b0'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    for (const p of particles) {
      ctx.globalAlpha = Math.min(1, p.life * 4)
      if (p.text) {
        ctx.font = 'bold 18px Consolas, monospace'
        ctx.strokeStyle = '#171331'
        ctx.lineWidth = 5
        ctx.strokeText(p.text, p.x, p.y)
        ctx.fillStyle = '#ffea61'
        ctx.fillText(p.text, p.x, p.y)
      } else if (p.ring) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, (0.21 - p.life) * 245, 0, Math.PI * 2)
        ctx.strokeStyle = '#ff9f1c'
        ctx.lineWidth = p.life * 25
        ctx.stroke()
      } else {
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.life * 12)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size)
        ctx.restore()
      }
    }
    ctx.globalAlpha = 1
    ctx.save()
    ctx.translate(craft.x, craft.y)
    ctx.rotate(craft.angle)
    engines(ctx, 0, 0, 46, time, thrust)
    ctx.drawImage(ship, -23, -19, 46, 38)
    ctx.restore()
    const streak = time < deadline && combo > 1 ? '  ×' + combo : ''
    badge(
      paused
        ? '暂停   P 继续   Esc 还原并退出'
        : 'PAGE BATTLE   ' +
            String(score).padStart(6, '0') +
            streak +
            '   ·   ' +
            damage.changes.size +
            ' 个元素',
      14
    )
    if (!paused && time < hintEnd) badge(hint, Math.max(58, height - 52), true)
  }
  function frame(now) {
    if (!layer.isConnected) {
      stop()
      return
    }
    const dt = Math.max(0, Math.min(0.08, (now - last) / 1000))
    last = now
    if (!paused) {
      acc += dt
      if (acc >= STEP) {
        const cache = new Map()
        const lookup = (x, y) => targetAt(x, y, layer, cache)
        while (acc >= STEP) {
          step(lookup)
          acc -= STEP
        }
        render()
      }
    }
    id = requestAnimationFrame(frame)
  }
  document.documentElement.appendChild(layer)
  window[token] = stop
  listen('keydown', keyboard)
  listen('keyup', keyboard)
  listen('resize', resize)
  listen('focusin', release)
  listen('blur', release)
  listen('visibilitychange', release)
  listen('pagehide', stop)
  resize()
  id = requestAnimationFrame(frame)
}
