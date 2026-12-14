import Rocket from "./Rocket"

const controls = [
  "ArrowUp",
  "KeyW",
  "ArrowLeft",
  "KeyA",
  "ArrowRight",
  "KeyD",
  "Space"
]

class Battle {
  canvas = document.createElement("canvas")
  ctx = this.canvas.getContext("2d")
  rocket = new Rocket({ x: 100, y: 100, w: 30, h: 30 })
  keys = new Set<string>()
  animationId: number
  maxFps = 60
  rocketAccelerated = 1200
  private last = performance.now()
  private due = this.last

  constructor(container: HTMLElement) {
    container.appendChild(this.canvas)
    this.resizeCanvas()
    window.addEventListener("resize", this.resizeCanvas)
    window.addEventListener("keydown", this.keydownHandler)
    window.addEventListener("keyup", this.keyupHandler)
    window.addEventListener("blur", this.reset)
    document.addEventListener("visibilitychange", this.reset)
    this.animationId = requestAnimationFrame(this.animate)
  }

  keydownHandler = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !controls.includes(e.code)) return
    if (
      e.target instanceof HTMLElement &&
      (e.target.isContentEditable ||
        e.target.closest("input, textarea, select"))
    )
      return
    this.keys.add(e.code)
    e.preventDefault()
    e.stopPropagation()
  }

  keyupHandler = (e: KeyboardEvent) => {
    if (!this.keys.delete(e.code)) return
    e.preventDefault()
    e.stopPropagation()
  }

  reset = () => {
    this.keys.clear()
    this.last = this.due = performance.now()
  }

  resizeCanvas = () => {
    const ratio = window.devicePixelRatio || 1
    this.canvas.style.width = window.innerWidth + "px"
    this.canvas.style.height = window.innerHeight + "px"
    this.canvas.width = window.innerWidth * ratio
    this.canvas.height = window.innerHeight * ratio
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  animate = (now: number) => {
    if (now >= this.due - 0.5 && now > this.last) {
      const dt = Math.min((now - this.last) / 1000, 0.1)
      const interval = 1000 / Math.max(1, this.maxFps)
      this.last = now
      this.due = Math.max(this.due + interval, now + interval * 0.5)
      this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      const down = (a: string, b: string) =>
        Number(this.keys.has(a) || this.keys.has(b))
      const turn = down("ArrowRight", "KeyD") - down("ArrowLeft", "KeyA")
      if (turn) this.rocket.rotate(turn * this.rocket.degSpeed * dt)
      this.rocket.accelerated = down("ArrowUp", "KeyW") * this.rocketAccelerated
      if (this.keys.has("Space")) this.rocket.fire()
      this.rocket.draw(this.ctx, dt)
    }
    this.animationId = requestAnimationFrame(this.animate)
  }

  destroy() {
    this.canvas.remove()
    window.removeEventListener("resize", this.resizeCanvas)
    window.removeEventListener("keydown", this.keydownHandler)
    window.removeEventListener("keyup", this.keyupHandler)
    window.removeEventListener("blur", this.reset)
    document.removeEventListener("visibilitychange", this.reset)
    cancelAnimationFrame(this.animationId)
  }
}

export default Battle
