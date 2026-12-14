import { ship, engines } from '../web/ship.mjs'
document.querySelector('.mini').getContext('2d').drawImage(ship, 0, 0)
const preview = document.getElementById('page-battle-demo-ship')
const g = preview.getContext('2d')
function draw(t) {
  g.clearRect(0, 0, 48, 52)
  engines(g, 24, 19, 36, t / 1000, false)
  g.drawImage(ship, 6, 5)
}
draw(0)
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  setInterval(() => {
    if (!document.hidden && !document.querySelector('canvas[data-page-battle]'))
      draw(performance.now())
  }, 90)
}
