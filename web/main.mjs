import { art } from './art.mjs'
import { surface } from './ship.mjs'
import { Game, HEIGHT, STEP, limit } from './game.mjs'
import { View } from './view.mjs'

const $ = (id) => document.getElementById(id)
const view = new View($('screen'), $('sky'))
const modal = $('modal')
const keys = new Set()
let mode = 'menu',
  game,
  photo = null,
  point = null,
  pointer = null,
  lastTap = -1,
  dash = false
let ending = 0
let menuElapsed = 0
let fireTap = false
let elapsed = 0,
  last = performance.now(),
  menuTime = 0
function read(key) {
  try {
    return localStorage.getItem('page-battle:' + key)
  } catch {
    return null
  }
}
function save(key, value) {
  try {
    localStorage.setItem('page-battle:' + key, value)
  } catch {}
}
let best = Number(read('best')) || 0,
  sound = read('sound') !== 'off'
const digits = (n) => String(n).padStart(6, '0')
$('trophy').getContext('2d').drawImage(art.cup, 0, 0)
$('best').textContent = digits(best)
const heart = art.heart.toDataURL()

// Short filtered noise bursts for thrust, impact and debris.
let audioContext, noise
function initAudio() {
  if (!sound || !window.AudioContext) return
  if (!audioContext) {
    audioContext = new AudioContext()
    noise = audioContext.createBuffer(1, audioContext.sampleRate * 0.4, audioContext.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {})
}
function fx(type) {
  if (!audioContext || !sound || type === 'spark') return
  const ctx = audioContext,
    now = ctx.currentTime
  const [freq, end, duration, volume] = {
    fire: [3200, 650, 0.065, 0.048],
    break: [1700, 140, 0.14, 0.13],
    hurt: [600, 65, 0.31, 0.32],
    pickup: [800, 4800, 0.18, 0.12],
    dash: [300, 2400, 0.2, 0.14]
  }[type]
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  src.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(freq, now)
  filter.frequency.exponentialRampToValueAtTime(end, now + duration)
  gain.gain.setValueAtTime(volume, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  src.connect(filter).connect(gain).connect(ctx.destination)
  src.start(now)
  src.stop(now + duration)
}
function updateSound() {
  $('on').style.display = sound ? '' : 'none'
  $('off').style.display = sound ? 'none' : ''
  $('sound').setAttribute('aria-pressed', sound)
  $('sound').title = sound ? '关闭音效' : '开启音效'
}
updateSound()
$('sound').onclick = () => {
  sound = !sound
  save('sound', sound ? 'on' : 'off')
  updateSound()
  initAudio()
  fx('pickup')
  $('sound').blur()
}
$('full').hidden = !document.fullscreenEnabled
$('full').onclick = async () => {
  $('full').blur()
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('full').hidden = true
  }
}
document.addEventListener('fullscreenchange', () => {
  $('full').title = document.fullscreenElement ? '退出全屏 (F)' : '全屏 (F)'
})
function resetInput() {
  keys.clear()
  pointer = point = null
  dash = false
  lastTap = -1
  fireTap = false
  elapsed = menuElapsed = 0
  last = performance.now()
}
function dialog(title, message, accept, action, back = home) {
  resetInput()
  $('title').textContent = title
  $('message').textContent = message
  $('accept').textContent = accept
  $('accept').onclick = action
  $('back').hidden = !back
  $('back').onclick = back
  if (!modal.open) modal.showModal()
  $('accept').focus()
}
function interfaceMode(active) {
  document.body.classList.toggle('active', active)
  for (const id of ['pause', 'stage', 'status', 'powers']) $(id).hidden = !active
  for (const id of ['help', 'menu', 'record']) $(id).hidden = active
  modal.close()
  document.activeElement?.blur()
  resetInput()
}
function home() {
  mode = 'menu'
  $('message').replaceChildren()
  game = photo = null
  view.begin(null, null)
  interfaceMode(false)
  view.menu(menuTime)
}
function start(image = null) {
  initAudio()
  photo = image
  $('message').replaceChildren()
  mode = 'playing'
  game = new Game(Math.round(limit((innerWidth / innerHeight) * HEIGHT, 336, 1050)))
  view.begin(game, photo)
  interfaceMode(true)
  updateHud()
  view.render(0)
}
function resume() {
  mode = 'playing'
  interfaceMode(true)
}
function pause() {
  if (mode !== 'playing') return
  mode = 'paused'
  dialog(
    '游戏暂停',
    '当前得分  ' + digits(game.score) + '\n击碎所有方块和敌机即可过关。',
    '继续游戏',
    resume
  )
}
function finish() {
  mode = 'end'
  const record = game.score > best
  if (record) {
    best = game.score
    save('best', best)
    $('best').textContent = digits(best)
  }
  dialog(
    game.outcome === 'win' ? '通关成功！' : '飞船坠毁',
    (record ? '刷新最高分！\n' : '') +
      '本局得分  ' +
      digits(game.score) +
      '\n最高连击  ×' +
      game.maxCombo +
      '    ·    ' +
      $('stage').textContent,
    '再来一局',
    () => start(photo)
  )
}
$('help').onclick = () => {
  mode = 'help'
  dialog(
    '玩法说明',
    '击碎所有网页方块和敌机，挑战 404 首领。\n连续击破可获得最高 5 倍分数。\n\n方向键或 WASD 移动，按住空格射击。\nShift 冲刺躲避，P 或 Esc 暂停。\n鼠标或手指拖动自动射击，双击冲刺。\n\n接住「三」散射、「盾」护盾和「+」补给。\n导入截图可把自己的图片变成关卡。',
    '知道了',
    home,
    null
  )
}
$('start').onclick = () => start()
$('pause').onclick = pause
modal.oncancel = (e) => {
  e.preventDefault()
  if (mode === 'paused') resume()
  else home()
}
$('custom').onclick = () => $('file').click()
let uploadSequence = 0
$('file').onchange = async () => {
  const file = $('file').files[0]
  if (!file) return
  $('file').value = ''
  const uploadId = ++uploadSequence
  mode = 'upload'
  dialog('导入截图', '正在读取图片…', '取消', home, null)
  const url = URL.createObjectURL(file)
  try {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw Error()
    const img = new Image()
    img.src = url
    await img.decode()
    if (mode !== 'upload' || uploadId !== uploadSequence) return
    const scale = Math.min(1, 2400 / Math.max(img.width, img.height))
    const copy = surface(Math.max(1, img.width * scale), Math.max(1, img.height * scale))
    copy.getContext('2d').drawImage(img, 0, 0, copy.width, copy.height)
    dialog('自定义关卡', '图片会裁切为三关的靶场，只在本机处理。', '开始挑战', () => start(copy))
    const preview = new Image()
    preview.src = copy.toDataURL('image/jpeg', 0.8)
    $('message').prepend(preview)
  } catch {
    if (mode === 'upload' && uploadId === uploadSequence)
      dialog('读取失败', '请选择 PNG、JPEG 或 WebP 图片。', '返回主菜单', home, null)
  } finally {
    URL.revokeObjectURL(url)
  }
}
const moves = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowRight',
  'ArrowLeft',
  'Space',
  'ShiftLeft',
  'ShiftRight'
]
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const c = e.code
  if (mode === 'paused' && c === 'KeyP' && !e.repeat) {
    resume()
    return
  }
  if (modal.open) return
  if (c === 'KeyF' && !e.repeat && !$('full').hidden) {
    $('full').click()
    return
  }
  if (
    mode === 'menu' &&
    (c === 'Enter' || c === 'Space') &&
    document.activeElement.tagName !== 'BUTTON'
  ) {
    e.preventDefault()
    if (!e.repeat) start()
    return
  }
  if (mode !== 'playing') return
  if (c === 'Escape' || c === 'KeyP') {
    e.preventDefault()
    if (!e.repeat) pause()
  } else if (moves.includes(c)) {
    e.preventDefault()
    if (c.startsWith('Shift') && !e.repeat) dash = true
    if (c === 'Space' && !e.repeat) fireTap = true
    keys.add(c)
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.addEventListener('resize', () => {
  view.resize()
  if (game) view.render(0)
  else view.menu(menuTime)
})
const screenEl = $('screen')
function drag(e) {
  if (pointer !== e.pointerId) return
  point = view.world(e.clientX, e.clientY)
  if (e.pointerType === 'touch') point.y -= 52
}
screenEl.onpointerdown = (e) => {
  if (mode !== 'playing' || pointer !== null || e.button !== 0) return
  screenEl.setPointerCapture(e.pointerId)
  pointer = e.pointerId
  fireTap = true
  drag(e)
  const now = performance.now()
  if (lastTap > 0 && now - lastTap < 310) dash = true
  lastTap = now
}
screenEl.onpointermove = drag
screenEl.onlostpointercapture =
  screenEl.onpointercancel =
  screenEl.onpointerup =
    (e) => {
      if (e.pointerId === pointer) pointer = point = null
    }

function updateHud() {
  const p = game.player
  const set = (id, s) => {
    if ($(id).textContent !== s) $(id).textContent = s
  }
  set('score', digits(game.score))
  set('combo', game.combo && game.chain > 1 ? '×' + game.chain : '')
  set('stage', game.boss ? 'BOSS 404' : '第 ' + game.level + ' / 3 关')
  set('dash', p.cool ? '冲刺 ' + p.cool.toFixed(1) + 's' : '冲刺就绪')
  set(
    'bonus',
    [
      p.shield ? '护盾 ' + Math.ceil(p.shield) + 's' : '',
      p.spread ? '散射 ' + Math.ceil(p.spread) + 's' : ''
    ]
      .filter(Boolean)
      .join(' · ')
  )
  if ($('health').childElementCount !== p.hp) {
    $('health').replaceChildren()
    for (let i = 0; i < p.hp; i++) {
      const img = new Image()
      img.src = heart
      img.alt = '生命'
      $('health').append(img)
    }
  }
}
function frame(now) {
  const dt = limit((now - last) / 1000, 0, 0.1)
  last = now
  if (mode === 'playing') {
    elapsed += dt
    // A high-refresh screen may request multiple paints between simulation ticks.
    if (elapsed < STEP) {
      requestAnimationFrame(frame)
      return
    }
    const previousTime = game.time
    const down = (a, b) => Number(keys.has(a) || keys.has(b))
    const input = {
      x: down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
      y: down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp'),
      fire: fireTap || keys.has('Space') || !!point,
      point,
      dash
    }
    while (elapsed >= STEP) {
      game.step(STEP, input)
      elapsed -= STEP
      input.dash = dash = false
    }
    fireTap = false
    for (const e of game.events) {
      view.effect(e)
      fx(e.type)
    }
    game.events.length = 0
    view.render(game.time - previousTime)
    updateHud()
    if (game.outcome) {
      mode = 'ending'
      ending = 0.7
      resetInput()
    }
  } else if (mode === 'ending') {
    ending -= dt
    game.time += dt
    view.render(dt)
    if (ending <= 0) finish()
  } else if (mode === 'menu') {
    menuTime += dt
    menuElapsed += dt
    const interval = 1 / 60
    if (menuElapsed >= interval - 0.0002) {
      menuElapsed -= Math.max(1, Math.floor(menuElapsed / interval)) * interval
      view.menu(menuTime)
    }
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
