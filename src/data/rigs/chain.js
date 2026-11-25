import { TAU, rand, lerp, clamp, approach, shade, rgba, pathThrough, ribbon, waveChain, makeParticles, eye } from './common.js'

// Segmented creatures, built like DragonCursor: a head that leads, each segment keeps its distance,
// a travelling wobble makes the body swim. They never follow the pointer: when they stop they coil
// around where they are. Dragon, rainbow serpent, naga, lamia, mermaid, selkie.
export function makeChain(o) {
  const N = o.segs
  const pts = Array.from({ length: N }, () => ({ x: 0, y: 0 }))
  const dp = Array.from({ length: N }, () => ({ x: 0, y: 0 }))
  const ang = new Array(N).fill(0)
  const st = {
    inited: false,
    orbit: rand(0, 6),
    mv: 0,
    breatheAt: 0,
    tongueAt: 0,
    blinkAt: 0,
    blinkUntil: 0,
    seed: rand(0, 50),
    p: makeParticles(160),
  }

  return {
    kind: 'chain',
    hit: 26,
    top: 14,
    speed: o.speed || [1.2, 2],
    update(s, t, dt, k) {
      const len = o.len * k
      if (!st.inited) {
        pts.forEach((p, i) => {
          p.x = s.x - Math.cos(s.dir) * i * len
          p.y = s.y - Math.sin(s.dir) * i * len
        })
        st.inited = true
        st.breatheAt = t + rand(3000, 9000)
        st.tongueAt = t + rand(500, 2500)
        st.blinkAt = t + rand(1000, 3000)
      }
      st.mv = approach(st.mv, clamp(s.v / 1.4, 0, 1), 0.1, dt)
      const idleW = 1 - st.mv
      st.orbit += 0.022 * dt
      const tx = s.x + Math.cos(st.orbit) * o.coil * k * idleW
      const ty = s.y + Math.sin(st.orbit * 1.4) * o.coil * 0.6 * k * idleW
      const head = pts[0]
      const e = 1 - Math.pow(0.8, dt)
      head.x += (tx - head.x) * e
      head.y += (ty - head.y) * e
      for (let i = 1; i < N; i += 1) {
        const a = pts[i - 1]
        const b = pts[i]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d = Math.hypot(dx, dy) || 0.0001
        b.x = a.x + (dx / d) * len
        b.y = a.y + (dy / d) * len
      }
      for (let i = 0; i < N; i += 1) {
        const a = pts[Math.max(i - 1, 0)]
        const b = pts[Math.min(i + 1, N - 1)]
        ang[i] = Math.atan2(a.y - b.y, a.x - b.x)
        const wob = Math.sin(t * o.waveSpeed - i * o.waveLag) * o.wave * k * Math.min(1, i / 4) * (0.35 + 0.65 * st.mv)
        dp[i].x = pts[i].x - Math.sin(ang[i]) * wob
        dp[i].y = pts[i].y + Math.cos(ang[i]) * wob
      }
      if (t > st.blinkAt) {
        st.blinkUntil = t + 140
        st.blinkAt = t + rand(2000, 6000)
      }
      if (t > st.tongueAt) st.tongueAt = t + rand(1800, 5000)
      const h = dp[0]
      const a0 = ang[0]
      if (o.breath && t > st.breatheAt) {
        st.breatheAt = t + rand(6000, 13000)
        this.breathe(k)
      }
      if (o.trail && st.mv > 0.5 && Math.random() < 0.3 * dt) {
        const i = Math.floor(rand(2, N))
        st.p.emit({ x: dp[i].x, y: dp[i].y, vx: rand(-0.3, 0.3), vy: rand(-0.4, 0.1), g: o.trail.g || 0, decay: 0.025, r: rand(1, 2.4) * k, color: o.trail.colors[Math.floor(Math.random() * o.trail.colors.length)] })
      }
      if (o.ember && st.mv > 0.7 && Math.random() < 0.25 * dt) {
        st.p.emit({ x: h.x, y: h.y, vx: Math.cos(a0) * 0.4 + rand(-0.6, 0.6), vy: Math.sin(a0) * 0.4 + rand(-0.6, 0.6), decay: 0.035, r: rand(1, 2.4) * k, color: Math.random() > 0.5 ? '#ffbe50' : '#ff6e32' })
      }
      st.p.update(dt)
      st.k = k
    },

    breathe(k = st.k || 1) {
      const a = ang[0]
      for (let i = 0; i < 26; i += 1) {
        const sp = 1.6 + Math.random() * 3.6
        const dir = a + (Math.random() - 0.5) * 0.6
        st.p.emit({ x: dp[0].x + Math.cos(a) * 10 * k, y: dp[0].y + Math.sin(a) * 10 * k, vx: Math.cos(dir) * sp, vy: Math.sin(dir) * sp, decay: 0.026, r: rand(1.4, 3.2) * k, color: Math.random() > 0.5 ? '#ffbe50' : '#ff6e32' })
      }
    },

    poke(s, t, k) {
      if (o.breath) this.breathe(k)
      else {
        const col = (o.trail && o.trail.colors[0]) || '#ffffff'
        for (let i = 0; i < 14; i += 1) {
          const a = rand(0, TAU)
          st.p.emit({ x: dp[0].x, y: dp[0].y, vx: Math.cos(a) * rand(0.5, 1.8), vy: Math.sin(a) * rand(0.5, 1.8), decay: 0.024, r: rand(1.2, 2.6) * k, color: col })
        }
      }
      st.tongueAt = t
      st.blinkUntil = t + 400
    },

    draw(ctx, s, t, k) {
      const mv = st.mv
      const widthAt = (i) => {
        const u = i / (N - 1)
        return k * (o.w0 + o.wm * Math.min(1, (i + 1) / o.peak) * (1 - Math.pow(u, o.taper)))
      }
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      const outline = (from, widths) => {
        const left = []
        const right = []
        for (let i = from; i < N; i += 1) {
          const nx = -Math.sin(ang[i])
          const ny = Math.cos(ang[i])
          const ww = widths(i)
          left.push([dp[i].x + nx * ww, dp[i].y + ny * ww])
          right.push([dp[i].x - nx * ww, dp[i].y - ny * ww])
        }
        ctx.beginPath()
        pathThrough(ctx, left, true)
        pathThrough(ctx, right.slice().reverse(), false)
        ctx.closePath()
      }

      const bodyFill = (from, c1, c2, edge, glowCol) => {
        const grad = ctx.createLinearGradient(dp[from].x, dp[from].y, dp[N - 1].x, dp[N - 1].y)
        grad.addColorStop(0, c1)
        grad.addColorStop(1, c2)
        outline(from, widthAt)
        ctx.fillStyle = grad
        if (glowCol) {
          ctx.shadowColor = glowCol
          ctx.shadowBlur = 12 * k
        }
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.strokeStyle = edge
        ctx.lineWidth = 1
        ctx.stroke()
      }

      const chevrons = (color, from = 2, step = 2) => {
        ctx.fillStyle = color
        for (let i = from; i < N - 2; i += step) {
          const ww = widthAt(i)
          ctx.save()
          ctx.translate(dp[i].x, dp[i].y)
          ctx.rotate(ang[i])
          ctx.beginPath()
          ctx.moveTo(ww * 0.5, 0)
          ctx.lineTo(-ww * 0.4, -ww * 0.75)
          ctx.lineTo(-ww * 0.15, 0)
          ctx.lineTo(-ww * 0.4, ww * 0.75)
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
      }

      const eyesAt = (r, dist, spread, col, slit) => {
        const a = ang[0]
        ;[-1, 1].forEach((sd) => {
          const ex = dp[0].x + Math.cos(a) * dist + -Math.sin(a) * sd * spread
          const ey = dp[0].y + Math.sin(a) * dist + Math.cos(a) * sd * spread
          ctx.save()
          ctx.translate(ex, ey)
          ctx.rotate(a)
          ctx.fillStyle = col
          ctx.beginPath()
          ctx.ellipse(0, 0, r, r * (1 - 0.85 * (t < st.blinkUntil ? 1 : 0)), 0, 0, TAU)
          ctx.fill()
          ctx.fillStyle = '#1a0800'
          ctx.beginPath()
          if (slit) ctx.ellipse(0.2, 0, r * 0.28, r * 0.85, 0, 0, TAU)
          else ctx.arc(r * 0.3, 0, r * 0.45, 0, TAU)
          ctx.fill()
          ctx.restore()
        })
      }

      const tongue = (len, col) => {
        const ph = (t - (st.tongueAt - 500)) / 380
        if (ph < 0 || ph > 1) return
        const a = ang[0]
        const L = len * Math.sin(ph * Math.PI) * k
        const bx = dp[0].x + Math.cos(a) * 9 * k
        const by = dp[0].y + Math.sin(a) * 9 * k
        ctx.strokeStyle = col
        ctx.lineWidth = 0.9 * k
        ctx.beginPath()
        ctx.moveTo(bx, by)
        ctx.lineTo(bx + Math.cos(a) * L, by + Math.sin(a) * L)
        ctx.moveTo(bx + Math.cos(a) * L, by + Math.sin(a) * L)
        ctx.lineTo(bx + Math.cos(a + 0.45) * (L + 2.4 * k), by + Math.sin(a + 0.45) * (L + 2.4 * k))
        ctx.moveTo(bx + Math.cos(a) * L, by + Math.sin(a) * L)
        ctx.lineTo(bx + Math.cos(a - 0.45) * (L + 2.4 * k), by + Math.sin(a - 0.45) * (L + 2.4 * k))
        ctx.stroke()
      }

      // simple snake head: rounded wedge
      const snakeHead = (fill, edge, hs, hornCol) => {
        const a = ang[0]
        ctx.save()
        ctx.translate(dp[0].x, dp[0].y)
        ctx.rotate(a)
        ctx.scale(hs, hs)
        if (hornCol) {
          ctx.strokeStyle = hornCol
          ctx.lineWidth = 1.8
          ctx.beginPath()
          ;[-1, 1].forEach((sd) => {
            ctx.moveTo(-3, 5 * sd)
            ctx.quadraticCurveTo(-8, 8 * sd, -15, 8 * sd)
          })
          ctx.stroke()
        }
        ctx.beginPath()
        ctx.moveTo(-7, -6)
        ctx.quadraticCurveTo(4, -9, 15, -3.5)
        ctx.lineTo(18, 0)
        ctx.lineTo(15, 3.5)
        ctx.quadraticCurveTo(4, 9, -7, 6)
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
        ctx.strokeStyle = edge
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.fillStyle = 'rgba(0,0,0,.45)'
        ;[-1.4, 1.4].forEach((y) => {
          ctx.beginPath()
          ctx.arc(14, y, 0.9, 0, TAU)
          ctx.fill()
        })
        ctx.restore()
      }

      // human upper body for lamia / mermaid (seen from above)
      const bust = (skin, edge, top, hairCol, hs) => {
        const a = ang[1]
        const nx = -Math.sin(a)
        const ny = Math.cos(a)
        const swing = Math.sin(t * 0.008) * 0.5 * mv
        ;[-1, 1].forEach((sd) => {
          const sx = dp[1].x + nx * sd * 5.4 * k
          const sy = dp[1].y + ny * sd * 5.4 * k
          const ex = sx + nx * sd * 3.4 * k + Math.cos(a) * (-5 + swing * sd * 4) * k
          const ey = sy + ny * sd * 3.4 * k + Math.sin(a) * (-5 + swing * sd * 4) * k
          ctx.strokeStyle = edge
          ctx.lineWidth = 3.2 * k
          ctx.beginPath()
          ctx.moveTo(sx, sy)
          ctx.lineTo(ex, ey)
          ctx.stroke()
          ctx.strokeStyle = skin
          ctx.lineWidth = 2.2 * k
          ctx.stroke()
        })
        ctx.save()
        ctx.translate(dp[1].x, dp[1].y)
        ctx.rotate(a)
        ctx.beginPath()
        ctx.ellipse(0, 0, 4 * k, 7 * k, 0, 0, TAU)
        ctx.fillStyle = top
        ctx.fill()
        ctx.strokeStyle = edge
        ctx.lineWidth = 0.9
        ctx.stroke()
        ctx.restore()
        // hair streaming behind
        const hp = waveChain(dp[0].x, dp[0].y, 6, 3.8 * k, a + Math.PI, 0.14, t, 0.007, 0.6)
        ribbon(ctx, hp, (u) => (4.6 * (1 - u * 0.7) + 0.4) * k)
        ctx.fillStyle = hairCol
        ctx.fill()
        ctx.save()
        ctx.translate(dp[0].x, dp[0].y)
        ctx.rotate(a)
        ctx.beginPath()
        ctx.arc(0, 0, 4.4 * k * hs, 0, TAU)
        ctx.fillStyle = skin
        ctx.fill()
        ctx.strokeStyle = edge
        ctx.stroke()
        // hair cap over the back of the head
        ctx.beginPath()
        ctx.arc(0, 0, 4.7 * k * hs, Math.PI * 0.5, Math.PI * 1.5, false)
        ctx.quadraticCurveTo(2.2 * k, 0, 0, 4.7 * k * hs)
        ctx.closePath()
        ctx.fillStyle = hairCol
        ctx.fill()
        ctx.restore()
      }

      // ============ per-creature drawing ============
      if (o.style === 'dragon') {
        const ACC = '61,255,138'
        const wing = (i, side) => {
          const p = dp[i]
          const L = 27 * k
          const flap = Math.sin(t * (0.006 + 0.008 * mv)) * (0.12 + 0.3 * mv)
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(ang[i] + side * (1.75 + flap))
          const f1 = [L, -2 * side]
          const f2 = [L * 0.86, L * 0.34 * side]
          const f3 = [L * 0.55, L * 0.55 * side]
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(f1[0], f1[1])
          ctx.quadraticCurveTo(L * 0.98, L * 0.12 * side, f2[0], f2[1])
          ctx.quadraticCurveTo(L * 0.74, L * 0.34 * side, f3[0], f3[1])
          ctx.quadraticCurveTo(L * 0.32, L * 0.4 * side, L * 0.12, L * 0.36 * side)
          ctx.closePath()
          ctx.fillStyle = `rgba(${ACC},0.22)`
          ctx.fill()
          ctx.strokeStyle = `rgba(${ACC},0.85)`
          ctx.lineWidth = 1
          ctx.stroke()
          ctx.beginPath()
          ;[f1, f2, f3].forEach((f) => {
            ctx.moveTo(0, 0)
            ctx.lineTo(f[0], f[1])
          })
          ctx.stroke()
          ctx.restore()
        }
        const legs = (i, idx) => {
          ;[-1, 1].forEach((sd) => {
            const a = ang[i]
            const nx = -Math.sin(a) * sd
            const ny = Math.cos(a) * sd
            const sw = Math.sin(t * 0.011 * (0.3 + mv) + idx * 2.4 + (sd > 0 ? 0 : Math.PI)) * mv
            const w = widthAt(i)
            const bx = dp[i].x + nx * w * 0.7
            const by = dp[i].y + ny * w * 0.7
            const mx = bx + nx * 4.4 * k + Math.cos(a) * (sw * 3) * k
            const my = by + ny * 4.4 * k + Math.sin(a) * (sw * 3) * k
            const fx = mx + nx * 1.5 * k + Math.cos(a) * (sw * 3.6 - 3) * k
            const fy = my + ny * 1.5 * k + Math.sin(a) * (sw * 3.6 - 3) * k
            ctx.strokeStyle = 'rgba(12,110,62,1)'
            ctx.lineWidth = 3 * k
            ctx.beginPath()
            ctx.moveTo(bx, by)
            ctx.lineTo(mx, my)
            ctx.lineTo(fx, fy)
            ctx.stroke()
            ctx.strokeStyle = `rgba(${ACC},1)`
            ctx.lineWidth = 1.9 * k
            ctx.stroke()
            ctx.strokeStyle = '#ffb347'
            ctx.lineWidth = 0.9
            ctx.beginPath()
            ;[-0.5, 0, 0.5].forEach((o2) => {
              ctx.moveTo(fx, fy)
              ctx.lineTo(fx + Math.cos(Math.atan2(ny, nx) + o2) * 2.8 * k, fy + Math.sin(Math.atan2(ny, nx) + o2) * 2.8 * k)
            })
            ctx.stroke()
          })
        }
        legs(14, 1)
        wing(5, -1)
        wing(5, 1)
        legs(5, 0)
        bodyFill(0, `rgba(${ACC},0.95)`, 'rgba(12,110,62,0.55)', `rgba(${ACC},0.9)`, `rgba(${ACC},0.5)`)
        // dorsal spikes along the back
        ctx.fillStyle = '#ffd24d'
        for (let i = 3; i < N - 3; i += 2) {
          const sc = (1 - i / N) * 1.4
          ctx.save()
          ctx.translate(dp[i].x, dp[i].y)
          ctx.rotate(ang[i])
          ctx.beginPath()
          ctx.moveTo(-1, -sc * 1.1 * k)
          ctx.lineTo(-3.4 * k, 0)
          ctx.lineTo(-1, sc * 1.1 * k)
          ctx.closePath()
          ctx.fillStyle = 'rgba(255,210,77,0.9)'
          ctx.fill()
          ctx.restore()
        }
        chevrons('rgba(4,40,24,0.5)')
        // head (the same one as the cursor dragon)
        ctx.save()
        ctx.translate(dp[0].x, dp[0].y)
        ctx.rotate(ang[0])
        ctx.scale(0.62 * k, 0.62 * k)
        ctx.fillStyle = 'rgba(214,255,232,0.95)'
        ;[-1, 1].forEach((sd) => {
          ctx.beginPath()
          ctx.moveTo(-1, 4 * sd)
          ctx.quadraticCurveTo(-11, 12 * sd, -21, 8 * sd)
          ctx.quadraticCurveTo(-11, 6 * sd, -3, 2 * sd)
          ctx.closePath()
          ctx.fill()
        })
        ctx.beginPath()
        ctx.moveTo(-7, -6)
        ctx.quadraticCurveTo(4, -9, 15, -3.5)
        ctx.lineTo(18, 0)
        ctx.lineTo(15, 3.5)
        ctx.quadraticCurveTo(4, 9, -7, 6)
        ctx.closePath()
        ctx.shadowColor = `rgba(${ACC},0.7)`
        ctx.shadowBlur = 10
        ctx.fillStyle = `rgba(${ACC},1)`
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.strokeStyle = 'rgba(220,255,235,0.9)'
        ctx.lineWidth = 1.2
        ctx.stroke()
        const bl = t < st.blinkUntil ? 0.2 : 1
        ctx.fillStyle = '#ffb347'
        ;[-1, 1].forEach((sd) => {
          ctx.beginPath()
          ctx.ellipse(4, 4.2 * sd, 1.9, 1.9 * bl, 0, 0, TAU)
          ctx.fill()
        })
        ctx.fillStyle = '#2a0d00'
        ;[-1, 1].forEach((sd) => {
          ctx.beginPath()
          ctx.arc(4.6, 4.2 * sd, 0.7, 0, TAU)
          ctx.fill()
        })
        ctx.fillStyle = 'rgba(4,40,24,0.8)'
        ;[-1.4, 1.4].forEach((y) => {
          ctx.beginPath()
          ctx.arc(14, y, 0.9, 0, TAU)
          ctx.fill()
        })
        ctx.restore()
      } else if (o.style === 'rainbow') {
        const hue = (i) => (i * 17 + t * 0.06) % 360
        for (let i = N - 2; i >= 0; i -= 1) {
          const w = widthAt(i)
          ctx.strokeStyle = `hsl(${hue(i)},95%,58%)`
          ctx.lineWidth = w * 2
          ctx.beginPath()
          ctx.moveTo(dp[i + 1].x, dp[i + 1].y)
          ctx.lineTo(dp[i].x, dp[i].y)
          ctx.stroke()
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'
        ctx.lineWidth = 1
        ctx.setLineDash([2, 5])
        ctx.beginPath()
        ctx.moveTo(dp[0].x, dp[0].y)
        for (let i = 1; i < N - 1; i += 1) ctx.lineTo(dp[i].x, dp[i].y)
        ctx.stroke()
        ctx.setLineDash([])
        snakeHead('#b86bff', '#e5ccff', 0.5 * k, '#ffe14d')
        eyesAt(1.7 * k, 5 * k, 2.4 * k, '#ffe14d', true)
        tongue(7, '#ff3d7a')
      } else if (o.style === 'naga') {
        bodyFill(0, '#2fd0b0', '#0e7a66', '#0e6e5a', 'rgba(77,255,210,0.4)')
        ctx.strokeStyle = 'rgba(255,210,77,0.55)'
        ctx.lineWidth = 1
        ctx.setLineDash([1.5, 3.5])
        ctx.beginPath()
        ctx.moveTo(dp[2].x, dp[2].y)
        for (let i = 3; i < N - 1; i += 1) ctx.lineTo(dp[i].x, dp[i].y)
        ctx.stroke()
        ctx.setLineDash([])
        chevrons('rgba(4,60,50,0.45)', 6, 2)
        // hood
        const a = ang[2]
        ctx.save()
        ctx.translate(dp[2].x, dp[2].y)
        ctx.rotate(a)
        const flare = 1 + Math.sin(t * 0.003) * 0.05
        ctx.beginPath()
        ctx.ellipse(1.5 * k, 0, 6 * k, 11.5 * k * flare, 0, 0, TAU)
        const hg = ctx.createRadialGradient(0, 0, 1, 0, 0, 12 * k)
        hg.addColorStop(0, '#ffd24d')
        hg.addColorStop(0.5, '#2fd0b0')
        hg.addColorStop(1, '#0e7a66')
        ctx.fillStyle = hg
        ctx.fill()
        ctx.strokeStyle = '#ffd24d'
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.fillStyle = 'rgba(4,60,50,0.6)'
        ;[-1, 1].forEach((sd) => {
          ctx.beginPath()
          ctx.arc(-0.5 * k, 4.5 * k * sd, 1.5 * k, 0, TAU)
          ctx.fill()
        })
        ctx.restore()
        const nx = -Math.sin(a)
        const ny = Math.cos(a)
        ;[-2, -1, 0, 1, 2].forEach((j) => {
          const sway = Math.sin(t * 0.004 + j) * 0.5
          const hx = dp[2].x + nx * j * 4.6 * k + Math.cos(a) * (6.2 - Math.abs(j) * 1.1) * k
          const hy = dp[2].y + ny * j * 4.6 * k + Math.sin(a) * (6.2 - Math.abs(j) * 1.1) * k
          ctx.save()
          ctx.translate(hx, hy)
          ctx.rotate(a + j * 0.28 + sway * 0.2)
          ctx.beginPath()
          ctx.ellipse(1 * k, 0, 3 * k, 1.9 * k, 0, 0, TAU)
          ctx.fillStyle = '#2fd0b0'
          ctx.fill()
          ctx.strokeStyle = '#ffd24d'
          ctx.lineWidth = 0.8
          ctx.stroke()
          ctx.fillStyle = '#fff'
          ctx.beginPath()
          ctx.arc(1.6 * k, 0, 0.7 * k, 0, TAU)
          ctx.fill()
          ctx.restore()
        })
        snakeHead('#2fd0b0', '#0e7a66', 0.46 * k)
        eyesAt(1.6 * k, 3.8 * k, 2.2 * k, '#ffffff', false)
        tongue(6, '#ff5c7a')
      } else if (o.style === 'lamia') {
        bodyFill(2, '#7dff5a', '#2a7a2a', '#2a7a2a', 'rgba(125,255,90,0.35)')
        chevrons('rgba(20,70,20,0.45)', 4, 2)
        bust('#f2c9a0', '#c9906a', '#2a9a4a', '#2a9a4a', 1)
        eyesAt(1.1 * k, 4.2 * k, 1.9 * k, '#ffe14d', true)
        tongue(5, '#ff4d4d')
      } else if (o.style === 'mermaid') {
        bodyFill(2, '#4dd2ff', '#1a8fb8', '#1a8fb8', 'rgba(77,210,255,0.35)')
        ctx.fillStyle = 'rgba(255,255,255,0.35)'
        for (let i = 3; i < N - 3; i += 2) {
          ctx.beginPath()
          ctx.arc(dp[i].x, dp[i].y, widthAt(i) * 0.35, 0, TAU)
          ctx.fill()
        }
        // fluke
        const ta = ang[N - 1]
        const fl = Math.sin(t * 0.009) * 0.5
        ctx.save()
        ctx.translate(dp[N - 1].x, dp[N - 1].y)
        ctx.rotate(ta + Math.PI)
        ;[-1, 1].forEach((sd) => {
          ctx.save()
          ctx.rotate(sd * (0.5 + fl * sd * 0.4))
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.quadraticCurveTo(7 * k, 1 * k * sd, 11 * k, 5 * k * sd)
          ctx.quadraticCurveTo(5 * k, 0, 0, 0)
          ctx.fillStyle = '#4dd2ff'
          ctx.fill()
          ctx.strokeStyle = '#1a8fb8'
          ctx.lineWidth = 0.9
          ctx.stroke()
          ctx.restore()
        })
        ctx.restore()
        bust('#f2c9a0', '#c9906a', '#ff5cc8', '#ff5c5c', 1)
        eyesAt(1.1 * k, 4.2 * k, 1.9 * k, '#ffffff', false)
      } else if (o.style === 'seal') {
        const a = ang[2]
        const flip = (idx, sd, big) => {
          const p = dp[idx]
          const nx = -Math.sin(ang[idx]) * sd
          const ny = Math.cos(ang[idx]) * sd
          const sw = Math.sin(t * 0.01 + (sd > 0 ? 0 : Math.PI)) * 0.5 * (0.3 + mv)
          ctx.save()
          ctx.translate(p.x + nx * widthAt(idx) * 0.8, p.y + ny * widthAt(idx) * 0.8)
          ctx.rotate(Math.atan2(ny, nx) + (big ? 0.7 : 0.2) * -sd + sw * sd)
          ctx.beginPath()
          ctx.ellipse(big ? 4.2 * k : 3.2 * k, 0, big ? 5.2 * k : 4 * k, 2.2 * k, 0, 0, TAU)
          ctx.fillStyle = '#7d86a8'
          ctx.fill()
          ctx.strokeStyle = '#c4caff'
          ctx.lineWidth = 0.9
          ctx.stroke()
          ctx.restore()
        }
        flip(2, -1, true)
        flip(2, 1, true)
        flip(N - 2, -1, false)
        flip(N - 2, 1, false)
        bodyFill(0, '#aeb7da', '#7d86a8', '#c4caff', 'rgba(168,181,255,0.35)')
        ctx.fillStyle = 'rgba(90,98,140,0.45)'
        for (let i = 2; i < N - 1; i += 1) {
          const w = widthAt(i)
          ;[0.35, -0.4].forEach((off, j) => {
            ctx.beginPath()
            ctx.arc(dp[i].x - Math.sin(ang[i]) * w * off, dp[i].y + Math.cos(ang[i]) * w * off, 0.9 * k + ((i + j) % 2) * 0.5, 0, TAU)
            ctx.fill()
          })
        }
        ctx.save()
        ctx.translate(dp[0].x, dp[0].y)
        ctx.rotate(ang[0])
        ctx.beginPath()
        ctx.ellipse(1 * k, 0, 6.8 * k, 5.4 * k, 0, 0, TAU)
        ctx.fillStyle = '#9aa3c8'
        ctx.fill()
        ctx.strokeStyle = '#c4caff'
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(5.4 * k, 0, 3 * k, 2.6 * k, 0, 0, TAU)
        ctx.fillStyle = '#7d86a8'
        ctx.fill()
        ctx.fillStyle = '#1a1a26'
        ctx.beginPath()
        ctx.arc(7.6 * k, 0, 1.1 * k, 0, TAU)
        ctx.fill()
        ctx.strokeStyle = 'rgba(229,232,255,.9)'
        ctx.lineWidth = 0.7
        ;[-1, 1].forEach((sd) => {
          ctx.beginPath()
          ctx.moveTo(6 * k, 1.2 * k * sd)
          ctx.lineTo(10 * k, 3.2 * k * sd)
          ctx.moveTo(6 * k, 0.6 * k * sd)
          ctx.lineTo(10.4 * k, 1.2 * k * sd)
          ctx.stroke()
        })
        ctx.restore()
        eyesAt(1.6 * k, 3.6 * k, 3.2 * k, '#14141e', false)
        void a
      }
      st.p.draw(ctx)
    },
  }
}
