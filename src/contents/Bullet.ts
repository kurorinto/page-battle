import BattleObject from "./BattleObject"
import Firework from "./Firework"
import type Point from "./Point"

class Bullet extends BattleObject {
  /** 子弹发射方向 */
  angle: number
  /** 是否存在 */
  existed = true
  /** 击中火焰 */
  firework: Firework
  /** 速度 */
  speed: number

  constructor({
    x,
    y,
    r,
    angle,
    speed
  }: {
    x: number
    y: number
    r: number
    angle: number
    speed: number
  }) {
    super({ x, y, w: r, h: r })
    this.angle = angle
    this.existed = true
    this.speed = speed
  }

  draw(ctx: CanvasRenderingContext2D, dt = 1 / 60) {
    // 渲染子弹
    ctx.save()
    ctx.fillStyle = "red"
    ctx.beginPath()
    ctx.arc(this.x, this.y, this.w / 2, 0, 2 * Math.PI)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    this.move(this.speed * dt)
  }

  move(delta: number) {
    const hitPoint = this.firstContact(delta)
    if (hitPoint) {
      this.hit(hitPoint)
    } else {
      ;({ x: this.x, y: this.y } = Bullet.movePointFromAngle(
        { x: this.x, y: this.y },
        this.angle,
        delta
      ))
      this.existed = Bullet.boundaryLimit({ x: this.x, y: this.y })
    }
  }

  hit(point: Point) {
    // 子弹消失
    this.existed = false
    // 创建击中焰火
    const { x, y } = point
    const { w, h } = this
    this.firework = new Firework({ x, y, w, h })
  }

  private firstContact(delta: number) {
    const steps = Math.ceil(delta)
    for (let i = 0; i <= steps; i++) {
      const point = Bullet.movePointFromAngle(
        this,
        this.angle,
        Math.min(i, delta)
      )
      const el = BattleObject.getElementFromPoint(point)
      if (el) {
        el.remove()
        return point
      }
    }
  }
}

export default Bullet
