import { TAU, rand, lerp, clamp, approach, shade, rgba, ribbon, waveChain, makeParticles, eye, glow, drawWing } from './common.js'

// Four-legged walkers: unicorn, pegasus, qilin, kitsune, griffin, sphinx.
// Legs use 2-bone IK on a real trot cycle (feet stay planted while the body moves),
// the body bobs, the head nods, the mane/tails ripple, and idle animals blink, flick ears and graze.
// Drawing space: 64-unit art units, origin on the ground under the body, facing +x.
const LEGS = [
  // x factor, phase offset, front?, far side?
  [0.5, 0.5, true, true],
  [-0.78, 0, false, true],
  [0.8, 0, true, false],
  [-0.48, 0.5, false, false],
]

function ik(hx, hy, fx0, fy0, l1, l2, bend) {
  let fx = fx0
  let fy = fy0
  let dx = fx - hx
  let dy = fy - hy
  let d = Math.hypot(dx, dy)
  const max = l1 + l2 - 0.02
  if (d > max) {
    fx = hx + (dx / d) * max
    fy = hy + (dy / d) * max
    dx = fx - hx
    dy = fy - hy
    d = max
  }
  d = Math.max(d, 0.5)
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a))
  const ux = dx / d
  const uy = dy / d
  return [hx + ux * a - uy * h * bend, hy + uy * a + ux * h * bend, fx, fy]
}

function footPath(p, stride, lift) {
  if (p < 0.5) return [stride * (1 - 4 * p), 0] // stance: foot slides back at ground speed
  const q = (p - 0.5) * 2
  const e = q * q * (3 - 2 * q)
  return [-stride + 2 * stride * e, -lift * Math.sin(Math.PI * q)] // swing: arc forward
}

const earShape = (ctx, o, dx, dy, rot, col, h = 9.5, w = 2.5) => {
  ctx.save()
  ctx.translate(dx, dy)
  ctx.rotate(rot)
  ctx.beginPath()
  ctx.moveTo(-w, 0)
  ctx.lineTo(-w * 0.5, -h)
  ctx.lineTo(w + 0.2, 0)
  ctx.closePath()
  ctx.fillStyle = col
  ctx.fill()
  ctx.strokeStyle = o.edge
  ctx.lineWidth = 0.8
  ctx.stroke()
  ctx.restore()
}

const HEADS = {
  horse(ctx, o, v) {
    ctx.lineJoin = 'round'
    if (o.antlers) {
      ctx.strokeStyle = '#ffd24d'
      ctx.lineWidth = 1.5
      ctx.lineCap = 'round'
      ctx.beginPath()
      ;[-1, 3].forEach((x) => {
        ctx.moveTo(x, -6)
        ctx.quadraticCurveTo(x - 3, -12, x - 2, -18)
        ctx.moveTo(x - 2.4, -11.5)
        ctx.lineTo(x - 6.4, -13.5)
        ctx.moveTo(x - 2.2, -14.6)
        ctx.lineTo(x + 1.2, -18.2)
      })
      ctx.stroke()
    }
    earShape(ctx, o, -1.5, -5.5, 0.05, shade(o.body, -0.2))
    ctx.beginPath()
    ctx.moveTo(-6, -4)
    ctx.bezierCurveTo(-2, -8, 8, -6.5, 14, -2.2)
    ctx.bezierCurveTo(17.5, 0, 17.5, 4, 14.5, 5.6)
    ctx.bezierCurveTo(11, 6.6, 7, 5, 3, 7.6)
    ctx.bezierCurveTo(-2, 10.5, -7, 6.5, -6.5, 0)
    ctx.closePath()
    ctx.fillStyle = o.body
    ctx.fill()
    ctx.strokeStyle = o.edge
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = rgba(o.edge, 0.22)
    ctx.beginPath()
    ctx.ellipse(14, 2.8, 3.6, 3.1, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = o.edge
    ctx.beginPath()
    ctx.ellipse(15.3, 0.9, 0.8, 1.2, 0.3, 0, TAU)
    ctx.fill()
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(11.5, 5.1)
    ctx.quadraticCurveTo(14.5, 5.4, 16, 3.6)
    ctx.stroke()
    earShape(ctx, o, 0.8, -6, -0.12 - v.ear * 0.6, o.body)
    ctx.fillStyle = o.mane
    ctx.beginPath()
    ctx.moveTo(-5, -4.5)
    ctx.quadraticCurveTo(2, -13, 7.5, -4)
    ctx.quadraticCurveTo(2, -6.5, -1.5, 0)
    ctx.closePath()
    ctx.fill()
    eye(ctx, 3.4, -1.3, 1.9, v.blink, o.iris || '#3a2412')
    if (o.horn) {
      const g = ctx.createLinearGradient(4, -6, 15, -20)
      g.addColorStop(0, '#ffd24d')
      g.addColorStop(1, '#fff6c2')
      ctx.beginPath()
      ctx.moveTo(2.4, -6.2)
      ctx.lineTo(6.4, -5.6)
      ctx.lineTo(15.5, -21)
      ctx.closePath()
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = '#d9a21c'
      ctx.lineWidth = 0.7
      ctx.stroke()
      ctx.strokeStyle = 'rgba(170,110,0,.7)'
      for (let i = 1; i <= 4; i += 1) {
        const u = i / 5
        const px = lerp(4.4, 15.5, u)
        const py = lerp(-5.9, -21, u)
        const hw = 1.9 * (1 - u)
        ctx.beginPath()
        ctx.moveTo(px - hw, py + hw * 0.8)
        ctx.lineTo(px + hw, py - hw * 0.8)
        ctx.stroke()
      }
    }
    if (o.whiskers) {
      ctx.strokeStyle = '#ffd24d'
      ctx.lineWidth = 1
      ctx.lineCap = 'round'
      ;[0, 1].forEach((i) => {
        const sw = Math.sin(v.t * 0.005 + i) * 1.6
        ctx.beginPath()
        ctx.moveTo(14.5, 4.5 + i)
        ctx.quadraticCurveTo(10, 11 + sw, 2, 10 + i * 2 + sw)
        ctx.stroke()
      })
    }
  },

  fox(ctx, o, v) {
    ctx.lineJoin = 'round'
    const ear = (dx, rot, col, h) => {
      ctx.save()
      ctx.translate(dx, -3.5)
      ctx.rotate(rot)
      ctx.beginPath()
      ctx.moveTo(-3.6, 0)
      ctx.lineTo(-0.5, -h)
      ctx.lineTo(4, 0)
      ctx.closePath()
      ctx.fillStyle = col
      ctx.fill()
      ctx.strokeStyle = o.edge
      ctx.lineWidth = 0.8
      ctx.stroke()
      ctx.fillStyle = '#3a1a10'
      ctx.beginPath()
      ctx.moveTo(-1.8, -0.4)
      ctx.lineTo(-0.4, -h * 0.72)
      ctx.lineTo(2, -0.4)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    ear(-3.4, -0.3, shade(o.body, -0.2), 10.5)
    ctx.beginPath()
    ctx.moveTo(-6, -3)
    ctx.bezierCurveTo(-2, -7.5, 6, -5.5, 10, -1.5)
    ctx.lineTo(16.6, 2.2)
    ctx.bezierCurveTo(15.6, 4.6, 12, 5, 9.5, 5)
    ctx.bezierCurveTo(6, 8.5, -2, 8.5, -6, 4)
    ctx.closePath()
    ctx.fillStyle = o.body
    ctx.fill()
    ctx.strokeStyle = o.edge
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.moveTo(-1, 7.7)
    ctx.bezierCurveTo(4, 8.8, 9, 6.8, 15.8, 3.4)
    ctx.bezierCurveTo(12.5, 5, 9.8, 5.2, 9.2, 5)
    ctx.bezierCurveTo(6, 8, 2, 8.4, -1, 7.7)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-6, 3.6)
    ctx.lineTo(-9.5, 7.8)
    ctx.lineTo(-2.5, 6.8)
    ctx.closePath()
    ctx.fill()
    ear(0.8, -0.02 - v.ear * 0.5, o.body, 11.5)
    ctx.fillStyle = '#201010'
    ctx.beginPath()
    ctx.arc(16.4, 2.4, 1.5, 0, TAU)
    ctx.fill()
    const ey = Math.max(0.15, 1.2 * (1 - v.blink))
    ctx.fillStyle = '#ffcf5a'
    ctx.beginPath()
    ctx.ellipse(3.8, -1.1, 1.9, ey, 0.15, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#201010'
    ctx.beginPath()
    ctx.ellipse(4.2, -1.1, 0.55, ey * 0.9, 0, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = '#201010'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(1, -1.3)
    ctx.quadraticCurveTo(3.8, -3.2, 6.8, -1.2)
    ctx.stroke()
  },

  eagle(ctx, o, v) {
    ctx.lineJoin = 'round'
    ctx.fillStyle = o.body
    ctx.strokeStyle = o.edge
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(-3, -5)
    ctx.lineTo(-9, -11)
    ctx.lineTo(-1, -8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = o.neckCol
    ctx.beginPath()
    ctx.arc(0, 0, 6.3, 0, TAU)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-5, 2)
    ctx.quadraticCurveTo(-9, 8, -3, 8.5)
    ctx.quadraticCurveTo(0, 7, -1, 4)
    ctx.fill()
    ctx.fillStyle = '#ffb000'
    ctx.strokeStyle = '#a9760a'
    ctx.beginPath()
    ctx.moveTo(4.8, -2.6)
    ctx.quadraticCurveTo(14, -2, 13.4, 5.8)
    ctx.quadraticCurveTo(10, 3.6, 5.2, 3.4)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#7a5008'
    ctx.beginPath()
    ctx.arc(8.6, -0.8, 0.7, 0, TAU)
    ctx.fill()
    eye(ctx, 2, -1.8, 1.8, v.blink, '#e0a020', '#fff6c8')
    ctx.strokeStyle = o.edge
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(-1.4, -4.4)
    ctx.lineTo(5.2, -2.3)
    ctx.stroke()
  },

  human(ctx, o, v) {
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#2f6fd6'
    ctx.strokeStyle = '#ffd24d'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(-3, -9)
    ctx.quadraticCurveTo(-12, -5, -14, 11)
    ctx.lineTo(-4.5, 12.5)
    ctx.quadraticCurveTo(-3, 4, -2, 0)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,210,77,.8)'
    ctx.lineWidth = 0.7
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath()
      ctx.moveTo(-5 - i * 2.4, -2 + i * 4)
      ctx.lineTo(-12 + i * 0.8 - i, -1 + i * 4)
      ctx.stroke()
    }
    ctx.fillStyle = '#e8b98a'
    ctx.strokeStyle = '#a9792b'
    ctx.lineWidth = 0.9
    ctx.beginPath()
    ctx.moveTo(2, -8)
    ctx.quadraticCurveTo(6.5, -8, 7.6, -3)
    ctx.quadraticCurveTo(8.6, -1, 9.2, 0.6)
    ctx.quadraticCurveTo(7.6, 1.6, 8, 3.2)
    ctx.quadraticCurveTo(8.4, 5.2, 6.2, 6.6)
    ctx.quadraticCurveTo(4.4, 9.4, 0, 9.2)
    ctx.quadraticCurveTo(-4.4, 7.4, -4.4, 0)
    ctx.quadraticCurveTo(-4.4, -6.4, 2, -8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#2f6fd6'
    ctx.strokeStyle = '#ffd24d'
    ctx.beginPath()
    ctx.moveTo(-5.4, -3.6)
    ctx.quadraticCurveTo(-3.4, -11.6, 4, -10.4)
    ctx.quadraticCurveTo(8.4, -9.4, 8.4, -6)
    ctx.quadraticCurveTo(2, -8, -2.6, -1.6)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffd24d'
    ctx.beginPath()
    ctx.arc(6.8, -7.4, 1.1, 0, TAU)
    ctx.fill()
    ctx.fillRect(4.4, 8.4, 2, 4)
    eye(ctx, 3.6, -0.6, 1.5, v.blink, '#3a2412')
    ctx.strokeStyle = '#1a1210'
    ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.moveTo(1, -1.5)
    ctx.lineTo(7.4, -2.4)
    ctx.stroke()
    ctx.strokeStyle = '#a9392b'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(6.2, 4.4)
    ctx.quadraticCurveTo(7.4, 4.6, 7.8, 3.9)
    ctx.stroke()
  },
}

export function makeWalker(o) {
  const L1 = o.legs[0]
  const L2 = o.legs[1]
  const legW = o.legW || 4
  const st = {
    ph: Math.random(),
    mv: 0,
    crouch: 0,
    dip: 0,
    dipTo: 0,
    dipAt: 0,
    nextDip: 0,
    faceF: 1,
    open: 0,
    alt: 0,
    flap: rand(0, 6),
    blinkAt: 0,
    blinkUntil: 0,
    earAt: 0,
    earUntil: 0,
    stretchUntil: 0,
    nextStretch: 0,
    seed: rand(0, 50),
    p: makeParticles(),
  }

  return {
    kind: 'walker',
    hit: 30,
    top: 60,
    speed: o.speed || [0.9, 1.6],
    update(s, t, dt, k) {
      const moving = s.v > 0.05
      if (!st.nextDip) {
        st.nextDip = t + rand(2500, 9000)
        st.nextStretch = t + rand(4000, 12000)
        st.blinkAt = t + rand(800, 3000)
        st.earAt = t + rand(800, 4000)
      }
      st.mv = approach(st.mv, clamp(s.v / 1.1, 0, 1), 0.15, dt)
      if (moving) st.ph = (st.ph + (s.v * dt) / (4 * o.stride * k)) % 1
      st.faceF = approach(st.faceF, s.face, 0.22, dt)
      st.crouch = approach(st.crouch, o.sit && !moving ? 1 : 0, 0.05, dt)
      if (o.graze && !moving && t > st.nextDip) {
        st.dipTo = 1
        st.dipAt = t + rand(1600, 3400)
        st.nextDip = t + rand(7000, 15000)
      }
      if (moving || t > st.dipAt) st.dipTo = 0
      st.dip = approach(st.dip, st.dipTo, 0.04, dt)
      if (t > st.blinkAt) {
        st.blinkUntil = t + 140
        st.blinkAt = t + rand(1800, 5500)
      }
      if (t > st.earAt) {
        st.earUntil = t + 240
        st.earAt = t + rand(1500, 6500)
      }
      if (o.wings && !moving && t > st.nextStretch) {
        st.stretchUntil = t + 1400
        st.nextStretch = t + rand(7000, 16000)
      }
      st.alt = approach(st.alt, o.hover && moving ? o.hover : 0, 0.05, dt)
      const airborne = st.alt > 3
      st.open = approach(st.open, o.wings ? (airborne ? 1 : t < st.stretchUntil ? 0.75 : 0) : 0, 0.07, dt)
      st.flap += dt * (airborne ? 0.3 : st.open > 0.3 ? 0.14 : 0.05)

      const wx = (lx) => s.x + s.face * k * lx
      if (o.sparkle && Math.random() < 0.07 * dt * (0.4 + st.mv)) {
        st.p.emit({ x: wx(o.horn ? 14 : -10) + rand(-3, 3), y: s.y - s.jumpY - k * (50 + st.alt) + rand(-4, 4), vx: rand(-0.3, 0.3), vy: rand(-0.5, 0), g: 0.012, decay: 0.017, r: rand(1, 2.2) * k, color: o.sparkle })
      }
      if (o.embers && st.mv > 0.3 && Math.random() < 0.18 * dt) {
        st.p.emit({ x: wx(rand(-12, 14)), y: s.y - s.jumpY - st.alt * k - 1, vx: rand(-0.3, 0.3), vy: rand(-0.7, -0.2), g: -0.008, decay: 0.03, r: rand(1, 2.2) * k, color: Math.random() > 0.5 ? '#ffb347' : '#ff6a2a' })
      }
      st.p.update(dt)
    },

    poke(s, t, k) {
      for (let i = 0; i < 14; i += 1) {
        const a = rand(0, TAU)
        st.p.emit({ x: s.x, y: s.y - s.jumpY - k * 30, vx: Math.cos(a) * rand(0.6, 1.8), vy: Math.sin(a) * rand(0.6, 1.8) - 0.8, g: 0.03, decay: 0.022, r: rand(1.2, 2.6) * k, color: o.glow })
      }
      st.blinkUntil = t + 400
    },

    draw(ctx, s, t, k) {
      const f = st.faceF
      const air = s.jumpY + st.alt * k
      const mv = st.mv
      const c = st.crouch
      const lw = legW

      // soft ground shadow
      const sh = 1 - Math.min(0.55, air / 100)
      ctx.save()
      ctx.translate(s.x, s.y)
      ctx.globalAlpha = 0.28 * sh
      ctx.fillStyle = '#000'
      ctx.beginPath()
      ctx.ellipse(0, k, o.bw * 1.2 * k * sh, 3.6 * k * sh, 0, 0, TAU)
      ctx.fill()
      ctx.restore()

      ctx.save()
      ctx.translate(s.x, s.y - air)
      ctx.scale(f * k, k)
      const sq = clamp(s.jumpV * 0.012, -0.08, 0.08)
      ctx.scale(1 - sq, 1 + sq)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      // ---- pose ----
      const hipH = (L1 + L2) * 0.93
      const bobP = 4 * Math.PI * st.ph
      const bob = mv * (0.5 - 0.5 * Math.cos(bobP)) * 1.5
      const breath = Math.sin(t * 0.002 + st.seed) * 0.35 * (1 - mv)
      const cy = -(hipH + 3) + c * (o.sitDrop || 0) - bob
      const { bw, bh } = o

      const legs = (far) => {
        LEGS.forEach(([lf, off, front, isFar]) => {
          if (isFar !== far) return
          const p = (st.ph + off) % 1
          const stride = o.stride * mv * (1 - c)
          const [fx0, fy0] = footPath(p, stride, o.lift * mv)
          const hx = bw * lf
          const hy = cy + 3
          const tuckY = st.alt * 0.55
          const [kx, ky, ex, ey] = ik(hx, hy, hx + fx0 + (front ? 9 * c : 2 * c), fy0 - tuckY, L1, L2, front ? -1 : 1)
          const col = far ? shade(o.body, -0.3) : o.body
          const edge = far ? shade(o.edge, -0.3) : o.edge
          const seg = (cc, w1, w2) => {
            ctx.strokeStyle = cc
            ctx.lineWidth = w1
            ctx.beginPath()
            ctx.moveTo(hx, hy)
            ctx.lineTo(kx, ky)
            ctx.stroke()
            ctx.lineWidth = w2
            ctx.beginPath()
            ctx.moveTo(kx, ky)
            ctx.lineTo(ex, ey)
            ctx.stroke()
          }
          seg(edge, lw * 1.3 + 1.6, lw * 0.85 + 1.6)
          seg(col, lw * 1.3, lw * 0.85)
          if (o.foot === 'hoof') {
            const d = Math.hypot(ex - kx, ey - ky) || 1
            const ux = (ex - kx) / d
            const uy = (ey - ky) / d
            ctx.strokeStyle = far ? shade(o.hoof, -0.3) : o.hoof
            ctx.lineWidth = lw * 0.85 + 0.6
            ctx.beginPath()
            ctx.moveTo(ex - ux * 3, ey - uy * 3)
            ctx.lineTo(ex + ux * 0.4, ey + uy * 0.4)
            ctx.stroke()
          } else {
            ctx.fillStyle = col
            ctx.strokeStyle = edge
            ctx.lineWidth = 0.8
            ctx.beginPath()
            ctx.ellipse(ex + 1.3, ey - 0.6, 3.4, 2.1, 0, 0, TAU)
            ctx.fill()
            ctx.stroke()
          }
        })
      }

      const wingAt = [bw * 0.02, cy - 5]
      const wingP = st.flap

      // ---- back layer ----
      legs(true)
      if (o.wings) drawWing(ctx, wingAt[0] - 2, wingAt[1], o.wings, st.open, wingP + 0.9, true)

      if (o.tail === 'fox') {
        for (let i = 0; i < 9; i += 1) {
          const e = Math.abs(i - 4) / 4
          const base = Math.PI + 0.72 + (i - 4) * 0.16
          const pts = waveChain(-bw * 0.8, cy - 2, 6, 4.4, base, 0.07 + 0.05 * mv, t, 0.0032, 0.55, i * 0.7)
          ribbon(ctx, pts, (u) => 1.6 + 3.4 * Math.sin(Math.PI * (0.12 + 0.8 * u)))
          ctx.fillStyle = shade(o.body, -0.22 * e)
          ctx.fill()
          ctx.strokeStyle = o.edge
          ctx.lineWidth = 0.7
          ctx.stroke()
          const tp = pts[pts.length - 1]
          ctx.fillStyle = '#fff'
          ctx.beginPath()
          ctx.arc(tp[0], tp[1], 2.7, 0, TAU)
          ctx.fill()
        }
      } else if (o.tail === 'lion') {
        const pts = waveChain(-bw * 0.95, cy - 1, 6, 4.2, 2.9 - c * 0.5, 0.1 + 0.08 * mv, t, 0.0035, 0.7)
        ctx.strokeStyle = o.edge
        ctx.lineWidth = 3.2
        ctx.beginPath()
        ctx.moveTo(pts[0][0], pts[0][1])
        pts.forEach((q) => ctx.lineTo(q[0], q[1]))
        ctx.stroke()
        ctx.strokeStyle = o.body
        ctx.lineWidth = 1.8
        ctx.stroke()
        const tp = pts[pts.length - 1]
        ctx.fillStyle = o.tuft || '#8a4a1a'
        ctx.beginPath()
        ctx.ellipse(tp[0] - 1, tp[1] + 1, 3.4, 2.4, 0.6, 0, TAU)
        ctx.fill()
      } else if (o.tail === 'flame') {
        const pts = waveChain(-bw * 0.95, cy - 2, 8, 3.4, 2.6, 0.13 + 0.1 * mv, t, 0.006, 0.6)
        ribbon(ctx, pts, (u) => 3.4 * (1 - u * 0.8) + 0.5)
        const g = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[8][0], pts[8][1])
        g.addColorStop(0, '#ff8a3d')
        g.addColorStop(1, '#ffe14d')
        ctx.fillStyle = g
        ctx.fill()
        ctx.strokeStyle = '#d9501a'
        ctx.lineWidth = 0.7
        ctx.stroke()
      } else {
        const pts = waveChain(-bw * 0.95, cy - 2, 8, 3.5, 2.5, 0.08 + 0.1 * mv, t, 0.0045, 0.6, st.seed)
        ribbon(ctx, pts, (u) => 3.4 * (1 - u * 0.75) + 0.5)
        ctx.fillStyle = o.mane
        ctx.fill()
        ctx.strokeStyle = shade(o.mane, -0.35)
        ctx.lineWidth = 0.6
        ctx.stroke()
      }

      // ---- body ----
      const by = cy + breath
      ctx.beginPath()
      ctx.moveTo(bw * 0.85, by - 2)
      ctx.bezierCurveTo(bw * 1.18, by - 1, bw * 1.1, by + bh * 0.9, bw * 0.55, by + bh)
      ctx.quadraticCurveTo(0, by + bh * 0.72, -bw * 0.6, by + bh * 0.95)
      ctx.bezierCurveTo(-bw * 1.1, by + bh * 0.8, -bw * 1.18, by - bh * 0.6, -bw * 0.7, by - bh * 0.95)
      ctx.quadraticCurveTo(0, by - bh * 1.12, bw * 0.6, by - bh)
      ctx.quadraticCurveTo(bw * 0.8, by - bh, bw * 0.85, by - 2)
      ctx.closePath()
      const g = ctx.createLinearGradient(0, by - bh, 0, by + bh)
      g.addColorStop(0, o.body)
      g.addColorStop(0.7, o.body)
      g.addColorStop(1, o.belly)
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = o.edge
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,.28)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(-bw * 0.5, by - bh * 0.8)
      ctx.quadraticCurveTo(0, by - bh * 0.98, bw * 0.45, by - bh * 0.82)
      ctx.stroke()
      if (o.scales) {
        ctx.fillStyle = shade(o.edge, 0.05)
        ;[[-5, -2], [1, 2], [7, -1], [-1, -4], [-9, 2], [11, 3]].forEach(([dx, dy]) => {
          ctx.beginPath()
          ctx.arc(dx, by + dy, 1.5, 0, TAU)
          ctx.fill()
        })
      }
      if (o.chest) {
        ctx.fillStyle = o.chest
        ctx.beginPath()
        ctx.moveTo(bw * 0.9, by - 1)
        ctx.quadraticCurveTo(bw * 1.1, by + bh * 0.9, bw * 0.55, by + bh * 0.98)
        ctx.quadraticCurveTo(bw * 0.7, by + bh * 0.3, bw * 0.9, by - 1)
        ctx.fill()
      }
      if (o.collar) {
        ctx.strokeStyle = '#ffd24d'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(bw * 0.6, by - bh * 0.95)
        ctx.quadraticCurveTo(bw * 0.8, by, bw * 0.55, by + bh)
        ctx.stroke()
      }

      // ---- front layer: near legs ----
      legs(false)

      // ---- neck, mane, head ----
      const [nl, nw] = o.neck
      const nx0 = bw * 0.72
      const ny0 = by - 3
      const th =
        o.neckAng + st.dip * (o.dipAng || 1.35) - c * (o.sitLift || 0) + Math.sin(bobP) * 0.04 * mv + Math.sin(t * 0.0012 + st.seed) * 0.02
      const hx = nx0 + Math.cos(th) * nl
      const hy = ny0 + Math.sin(th) * nl
      const dx = hx - nx0
      const dy = hy - ny0
      const dl = Math.hypot(dx, dy) || 1
      const upx = dy / dl
      const upy = -dx / dl
      const cx = (nx0 + hx) / 2 + upx * (o.arch ?? 3)
      const cyy = (ny0 + hy) / 2 + upy * (o.arch ?? 3)
      const neck = []
      for (let i = 0; i <= 6; i += 1) {
        const u = i / 6
        neck.push([(1 - u) * (1 - u) * nx0 + 2 * u * (1 - u) * cx + u * u * hx, (1 - u) * (1 - u) * ny0 + 2 * u * (1 - u) * cyy + u * u * hy])
      }
      ribbon(ctx, neck, (u) => nw * (1.1 - 0.4 * u))
      ctx.fillStyle = o.neckCol || o.body
      ctx.fill()
      ctx.strokeStyle = o.edge
      ctx.lineWidth = 1
      ctx.stroke()

      if (o.maneStyle) {
        ctx.fillStyle = o.mane
        for (let j = 0; j <= 6; j += 1) {
          const q = neck[j]
          const w = nw * (1.1 - 0.4 * (j / 6))
          const bx = q[0] + upx * w * 0.85
          const byy = q[1] + upy * w * 0.85
          const tx = bx - 5.2 - mv * 3.5 + Math.sin(t * 0.004 + j * 0.9) * 1.3
          const ty = byy + 2.6 + mv * 1.2 + Math.cos(t * 0.005 + j * 0.7) * 1.3
          ctx.beginPath()
          ctx.moveTo(bx + 1.5, byy - 1)
          ctx.quadraticCurveTo(bx - 2.5, byy - 2.5, tx, ty)
          ctx.quadraticCurveTo(bx - 1.2, byy + 3.6, bx + 1.5, byy + 2.4)
          ctx.closePath()
          ctx.fill()
        }
      }

      ctx.save()
      ctx.translate(hx, hy)
      ctx.rotate(th + o.headTilt - st.dip * 0.15)
      HEADS[o.head](ctx, o, { blink: t < st.blinkUntil ? 1 : 0, ear: t < st.earUntil ? 1 : 0, t, mv })
      ctx.restore()

      if (o.wings) drawWing(ctx, wingAt[0], wingAt[1], o.wings, st.open, wingP, false)

      if (o.orbs) {
        ;[0, 1].forEach((j) => {
          const a = t * 0.0021 + j * Math.PI
          const ox = bw * 0.7 + Math.cos(a) * 13
          const oy = by - 30 + Math.sin(a * 1.3) * 5
          ctx.globalCompositeOperation = 'lighter'
          glow(ctx, ox, oy, 8, o.orbs, 0.85)
          glow(ctx, ox, oy, 2.5, '#ffffff', 1)
          ctx.globalCompositeOperation = 'source-over'
        })
      }
      ctx.restore()
      st.p.draw(ctx)
    },
  }
}
