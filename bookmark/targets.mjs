// Each frame uses live viewport coordinates. Never dispatch a click to the host page.
export function targetAt(x, y, overlay, cache) {
  let node = document.elementFromPoint(x, y)
  while (node?.shadowRoot?.elementFromPoint) {
    const child = node.shadowRoot.elementFromPoint(x, y)
    if (!child || child === node || child.getRootNode() !== node.shadowRoot) break
    node = child
  }
  if (!node || node === overlay || node === document.body || node === document.documentElement)
    return
  if (node.ownerSVGElement) node = node.ownerSVGElement
  if (cache.has(node)) return cache.get(node)
  cache.set(node, null)
  if (
    !node.style ||
    node.isContentEditable ||
    node.matches('input,textarea,select,option,iframe,object,embed,dialog,[role=textbox]')
  )
    return
  const rect = node.getBoundingClientRect()
  if (!rect.width || !rect.height || rect.width * rect.height > innerWidth * innerHeight * 0.65)
    return
  // Take out visible leaves first. A container becomes a target once its children are gone.
  if (!node.matches('svg,picture,video,canvas,button,a')) {
    for (const child of (node.shadowRoot || node).children) {
      if (child.localName === 'br' || child.localName === 'wbr') continue
      if (child.getClientRects().length || getComputedStyle(child).display === 'contents') return
    }
  }
  const target = { node, rect }
  cache.set(node, target)
  return target
}

export class Damage {
  changes = new Map()
  hide(node) {
    if (this.changes.has(node)) return false
    const { style } = node
    this.changes.set(node, {
      value: style.getPropertyValue('display'),
      priority: style.getPropertyPriority('display'),
      hadStyle: node.hasAttribute('style')
    })
    style.setProperty('display', 'none', 'important')
    return true
  }
  repair() {
    for (const [node, previous] of this.changes) {
      const { style } = node
      // Respect a re-render that changed the element while the game was running.
      if (style.display !== 'none' || style.getPropertyPriority('display') !== 'important') continue
      if (previous.value) style.setProperty('display', previous.value, previous.priority)
      else style.removeProperty('display')
      if (!previous.hadStyle && node.getAttribute('style') === '') node.removeAttribute('style')
    }
    this.changes.clear()
  }
}

// Include both endpoints, even if a slow frame spans a one-pixel rule.
export function trace(shot, dt, lookup) {
  const dx = shot.vx * dt,
    dy = shot.vy * dt
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dy)))
  const x = shot.x,
    y = shot.y
  for (let i = 0; i <= count; i++) {
    shot.x = x + (dx * i) / count
    shot.y = y + (dy * i) / count
    const hit = lookup(shot.x, shot.y)
    if (hit) return hit
  }
}
