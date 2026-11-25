// Shared helpers for the procedural critter rigs.
export const TAU = Math.PI * 2
export const rand = (a, b) => a + Math.random() * (b - a)
export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
// frame-rate independent easing: `rate` = fraction covered per 60fps frame
export const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.pow(1 - rate, dt))
export const wrapAngle = (a) => {
  let r = a
  while (r > Math.PI) r -= TAU
  while (r < -Math.PI) r += TAU
  return r
}

const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
// amt: -1 (black) .. 0 .. +1 (white)
export function shade(hex, amt) {
  const c = rgb(hex).map((v) => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}
export function rgba(hex, a) {
  const c = rgb(hex)
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`
}

// smooth path through [x, y] points (same trick as DragonCursor)
export function pathThrough(ctx, arr, move = true) {
  if (move) ctx.moveTo(arr[0][0], arr[0][1])
  else ctx.lineTo(arr[0][0], arr[0][1])
  for (let i = 1; i < arr.length - 1; i += 1) {
    ctx.quadraticCurveTo(arr[i][0], arr[i][1], (arr[i][0] + arr[i + 1][0]) / 2, (arr[i][1] + arr[i + 1][1]) / 2)
  }
  const last = arr[arr.length - 1]
  ctx.lineTo(last[0], last[1])
}

// closed tapered shape around a polyline; wf(u) = half width at u in 0..1. Caller fills/strokes.
export function ribbon(ctx, pts, wf) {
  const n = pts.length
  const L = []
  const R = []
  for (let i = 0; i < n; i += 1) {
    const a = pts[Math.max(i - 1, 0)]
    const b = pts[Math.min(i + 1, n - 1)]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const d = Math.hypot(dx, dy) || 1
    const w = wf(i / (n - 1))
    L.push([pts[i][0] - (dy / d) * w, pts[i][1] + (dx / d) * w])
    R.push([pts[i][0] + (dy / d) * w, pts[i][1] - (dx / d) * w])
  }
  ctx.beginPath()
  pathThrough(ctx, L, true)
  pathThrough(ctx, R.reverse(), false)
  ctx.closePath()
}

// a flexible limb/tail/hair: every joint bends by a travelling sine wave -> flowing motion
export function waveChain(ox, oy, n, seg, base, amp, t, speed, lag, phase = 0) {
  const pts = [[ox, oy]]
  let x = ox
  let y = oy
  let a = base
  for (let i = 1; i <= n; i += 1) {
    a += amp * Math.sin(t * speed - i * lag + phase)
    x += Math.cos(a) * seg
    y += Math.sin(a) * seg
    pts.push([x, y])
  }
  return pts
}

export function glow(ctx, x, y, r, hex, a = 0.8) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, rgba(hex, a))
  g.addColorStop(1, rgba(hex, 0))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}

export function eye(ctx, x, y, r, blink = 0, iris = '#3a2412', white = '#fbfbf6') {
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(x, y, r, Math.max(r * (1 - 0.92 * blink), 0.2), 0, 0, TAU)
  ctx.fillStyle = white
  ctx.fill()
  ctx.clip()
  ctx.fillStyle = iris
  ctx.beginPath()
  ctx.arc(x + r * 0.25, y, r * 0.8, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#0a0806'
  ctx.beginPath()
  ctx.arc(x + r * 0.32, y, r * 0.42, 0, TAU)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.beginPath()
  ctx.arc(x + r * 0.02, y - r * 0.32, r * 0.22, 0, TAU)
  ctx.fill()
  ctx.restore()
}

// world-space particles (sparkles, embers...) owned by one rig
export function makeParticles(max = 70) {
  const list = []
  return {
    list,
    emit(p) {
      if (list.length < max) list.push({ g: 0, decay: 0.02, r: 1.5, vx: 0, vy: 0, life: 1, ...p })
    },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const p = list[i]
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vx *= 0.99
        p.vy += p.g * dt
        p.life -= p.decay * dt
        if (p.life <= 0) list.splice(i, 1)
      }
    },
    draw(ctx) {
      if (!list.length) return
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      list.forEach((p) => {
        ctx.globalAlpha = clamp(p.life, 0, 1)
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * (0.35 + p.life * 0.65), 0, TAU)
        ctx.fill()
      })
      ctx.restore()
    },
  }
}

// Feathered wing seen from the side. open: 0 folded .. 1 spread. ph: flap phase (radians).
// Feathers lag behind each other so the wing ripples as it beats.
export function drawWing(ctx, ox, oy, w, open, ph, far = false) {
  const n = w.n || 8
  const col = far ? shade(w.col, -0.14) : w.col
  const edge = far ? shade(w.edge, -0.2) : w.edge
  const cov = far ? shade(w.cov || w.col, -0.14) : w.cov || shade(w.col, 0.22)
  ctx.save()
  ctx.translate(ox, oy)
  ctx.lineJoin = 'round'
  ctx.lineWidth = 0.7
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = n - 1; i >= 0; i -= 1) {
      const u = i / (n - 1)
      const lag = Math.sin(ph - u * 0.9)
      const openA = -1.8 + 0.85 * lag + (0.5 - u) * 0.9
      const foldA = -2.95 + u * 0.32
      const a = lerp(foldA, openA, open)
      const L = w.len * (1 - u * 0.4) * lerp(0.62, 1, open) * (pass ? 0.56 : 1)
      const W = (w.width || 3.4) * (pass ? 1.2 : 1)
      ctx.save()
      ctx.rotate(a)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(L * 0.3, -W, L * 0.78, -W * 0.8, L, 0)
      ctx.bezierCurveTo(L * 0.78, W * 0.8, L * 0.3, W, 0, 0)
      ctx.fillStyle = pass ? cov : col
      ctx.fill()
      ctx.strokeStyle = edge
      ctx.stroke()
      ctx.restore()
    }
  }
  ctx.restore()
}
