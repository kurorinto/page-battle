import { integrate } from '../web/game.mjs'

export function wrap(v, size) {
  return size > 0 ? ((v % size) + size) % size : 0
}
export function fly(ship, input, dt, w, h) {
  const steering = input.right - input.left
  ship.angle += steering * 4.65 * dt
  const k = input.brake ? 8 : 2.15
  const top = (input.thrust ? 1190 : 0) / k
  ;[ship.x, ship.vx] = integrate(ship.x, ship.vx, Math.sin(ship.angle) * top, k, dt)
  ;[ship.y, ship.vy] = integrate(ship.y, ship.vy, -Math.cos(ship.angle) * top, k, dt)
  ship.x = wrap(ship.x, w)
  ship.y = wrap(ship.y, h)
}

export function launch(ship) {
  const dx = Math.sin(ship.angle),
    dy = -Math.cos(ship.angle)
  return { x: ship.x + dx * 19, y: ship.y + dy * 19, vx: dx * 940, vy: dy * 940 }
}
