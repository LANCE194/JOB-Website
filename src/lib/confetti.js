// Tiny confetti engine (no dependency). Paper pieces tumble in 3D (they flip as they
// fall, so they flash light/dark like real paper), flutter side to side, slow down with
// air drag and fade out near the end. The canvas is created on demand and removed once
// the last piece is gone. Skipped entirely for reduced-motion visitors.
//
//   confetti({ x, y })                     burst from a point (CSS px, viewport)
//   confetti({ x, y, count: 160, spread: 90, power: 16 })
//   confettiRain()                         a fuller shower from the top (easter egg)

const COLORS = ['#4f8cff', '#22d3ee', '#7c5cff', '#f1f5fb', '#ffd24d', '#ff7be5']
const TAU = Math.PI * 2

let canvas = null
let ctx = null
let pieces = []
let raf = 0
let dpr = 1

const reduced = () =>
  typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

const ensureCanvas = () => {
  if (canvas) return
  canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '90' })
  document.body.appendChild(canvas)
  ctx = canvas.getContext('2d')
  resize()
  window.addEventListener('resize', resize)
}

function resize() {
  if (!canvas) return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(window.innerWidth * dpr)
  canvas.height = Math.round(window.innerHeight * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

const teardown = () => {
  cancelAnimationFrame(raf)
  raf = 0
  window.removeEventListener('resize', resize)
  canvas?.remove()
  canvas = null
  ctx = null
}

let last = 0
const frame = (t) => {
  const dt = Math.min(2.5, (t - (last || t)) / 16.67)
  last = t
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
  for (let i = pieces.length - 1; i >= 0; i -= 1) {
    const p = pieces[i]
    p.age += dt
    p.vx *= Math.pow(0.985, dt)
    p.vy = p.vy * Math.pow(0.985, dt) + 0.22 * dt
    p.wob += p.wobSpeed * dt
    p.x += (p.vx + Math.sin(p.wob) * p.flutter) * dt
    p.y += p.vy * dt
    p.rot += p.spin * dt
    p.tilt += p.tiltSpeed * dt
    const life = 1 - p.age / p.ttl
    if (life <= 0 || p.y > window.innerHeight + 40) {
      pieces.splice(i, 1)
      continue
    }
    // 3D flip: squash one axis by cos(tilt); the back of the paper is darker
    const flip = Math.cos(p.tilt)
    ctx.save()
    ctx.globalAlpha = Math.min(1, life * 3)
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    ctx.scale(1, flip)
    ctx.fillStyle = p.color
    if (p.shape === 'circle') {
      ctx.beginPath()
      ctx.arc(0, 0, p.size * 0.45, 0, TAU)
      ctx.fill()
    } else if (p.shape === 'ribbon') {
      ctx.fillRect(-p.size * 0.15, -p.size, p.size * 0.3, p.size * 2)
    } else {
      ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64)
    }
    if (flip < 0) {
      ctx.fillStyle = 'rgba(0,0,20,0.28)'
      ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2)
    }
    ctx.restore()
  }
  if (pieces.length) raf = requestAnimationFrame(frame)
  else teardown()
}

const add = (x, y, angle, spread, power, count) => {
  ensureCanvas()
  for (let i = 0; i < count; i += 1) {
    const a = angle + (Math.random() - 0.5) * spread * (Math.PI / 180)
    const v = power * (0.45 + Math.random() * 0.75)
    const r = Math.random()
    pieces.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      size: 6 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: r < 0.6 ? 'rect' : r < 0.85 ? 'ribbon' : 'circle',
      rot: Math.random() * TAU,
      spin: (Math.random() - 0.5) * 0.3,
      tilt: Math.random() * TAU,
      tiltSpeed: 0.08 + Math.random() * 0.2,
      wob: Math.random() * TAU,
      wobSpeed: 0.05 + Math.random() * 0.08,
      flutter: 0.4 + Math.random() * 1.2,
      age: 0,
      ttl: 140 + Math.random() * 90,
    })
  }
  if (pieces.length > 900) pieces.splice(0, pieces.length - 900)
  if (!raf) {
    last = 0
    raf = requestAnimationFrame(frame)
  }
}

export default function confetti({ x, y, count = 90, spread = 70, power = 13, angle = -90 } = {}) {
  if (reduced()) return
  ensureCanvas()
  const cx = x ?? window.innerWidth / 2
  const cy = y ?? window.innerHeight / 2
  add(cx, cy, (angle * Math.PI) / 180, spread, power, count)
}

// burst from the element that was clicked (e.g. a button)
export function confettiFrom(el, opts = {}) {
  const r = el?.getBoundingClientRect?.()
  if (!r) return confetti(opts)
  return confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2, ...opts })
}

// fuller celebration: two side cannons, then a shower from the top
export function confettiRain() {
  if (reduced()) return
  ensureCanvas()
  const W = window.innerWidth
  const H = window.innerHeight
  add(0, H * 0.75, (-60 * Math.PI) / 180, 40, 22, 110)
  add(W, H * 0.75, (-120 * Math.PI) / 180, 40, 22, 110)
  for (let k = 0; k < 5; k += 1) {
    setTimeout(() => add(Math.random() * W, -20, Math.PI / 2, 60, 4, 40), 350 + k * 260)
  }
}
