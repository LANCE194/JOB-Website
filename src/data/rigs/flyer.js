import { TAU, rand, lerp, clamp, approach, shade, rgba, ribbon, waveChain, makeParticles, eye, glow, drawWing } from './common.js'

// Winged creatures: phoenix, fenghuang, thunderbird, simurgh, siren, swan maiden.
// They take off when they travel (wings beat in a lagging ripple, legs tuck, tail feathers stream)
// and land when they stop: wings fold, legs plant, head sways, eyes blink.
export function makeFlyer(o) {
  const st = {
    flap: rand(0, 6),
    mv: 0,
    alt: 0,
    open: 0,
    faceF: 1,
    seed: rand(0, 50),
    blinkAt: 0,
    blinkUntil: 0,
    stretchUntil: 0,
    nextStretch: 0,
    boltUntil: 0,
    bolt: [],
    p: makeParticles(),
  }
  const stand = o.stand || 14

  const spawnBolt = (t) => {
    st.boltUntil = t + 170
    let x = -4
    let y = -26
    st.bolt = [[x, y]]
    for (let i = 0; i < 5; i += 1) {
      x += rand(5, 10)
      y += rand(-6, 9) + 3
      st.bolt.push([x, y])
    }
  }

  return {
    kind: 'flyer',
    hit: 28,
    top: 52 + o.alt,
    speed: o.speed || [1.6, 2.4],
    update(s, t, dt, k) {
      const moving = s.v > 0.05
      if (!st.nextStretch) {
        st.nextStretch = t + rand(4000, 11000)
        st.blinkAt = t + rand(900, 3000)
      }
      st.mv = approach(st.mv, clamp(s.v / 1.6, 0, 1), 0.12, dt)
      st.faceF = approach(st.faceF, s.face, 0.2, dt)
      st.alt = approach(st.alt, moving ? o.alt : 0, 0.045, dt)
      const air = clamp(st.alt / o.alt, 0, 1)
      if (!moving && t > st.nextStretch) {
        st.stretchUntil = t + 1500
        st.nextStretch = t + rand(7000, 15000)
      }
      st.open = approach(st.open, air > 0.3 ? 1 : t < st.stretchUntil ? 0.7 : 0, 0.07, dt)
      st.flap += dt * (0.09 + 0.2 * air + 0.05 * st.mv) * (o.flapK || 1)
      if (t > st.blinkAt) {
        st.blinkUntil = t + 140
        st.blinkAt = t + rand(1800, 5500)
      }
      const wx = (lx) => s.x + s.face * k * lx
      const by = s.y - s.jumpY - k * (stand + 6 + st.alt)
      if (o.fx && air > 0.3 && Math.random() < 0.16 * dt) {
        const col = o.fx === 'fire' ? (Math.random() > 0.5 ? '#ffb347' : '#ff5a2a') : o.fxColor
        st.p.emit({ x: wx(rand(-30, -8)), y: by + k * rand(-4, 10), vx: -s.face * rand(0.1, 0.5), vy: o.fx === 'fire' ? rand(-0.8, -0.2) : rand(-0.3, 0.3), g: o.fx === 'fire' ? -0.01 : 0.01, decay: o.fx === 'fire' ? 0.028 : 0.018, r: rand(1.2, 2.8) * k, color: col })
      }
      if (o.bolt && air > 0.3 && t > st.boltUntil && Math.random() < 0.006 * dt) spawnBolt(t)
      st.p.update(dt)
    },

    poke(s, t, k) {
      const col = o.fxColor || o.glow
      for (let i = 0; i < 16; i += 1) {
        const a = rand(0, TAU)
        st.p.emit({ x: s.x, y: s.y - s.jumpY - k * 40, vx: Math.cos(a) * rand(0.8, 2.2), vy: Math.sin(a) * rand(0.8, 2.2) - 0.6, g: 0.02, decay: 0.022, r: rand(1.2, 2.8) * k, color: col })
      }
      if (o.bolt) spawnBolt(t)
      st.blinkUntil = t + 400
    },

    draw(ctx, s, t, k) {
      const f = st.faceF
      const alt = st.alt
      const air = clamp(alt / o.alt, 0, 1)
      const bob = Math.sin(t * 0.0035 + st.seed) * 1.8 * air
      const by = -(stand + 6) - alt - bob
      const lift = s.jumpY

      ctx.save()
      ctx.translate(s.x, s.y)
      const sh = 1 - Math.min(0.6, (alt * k + lift) / 110)
      ctx.globalAlpha = 0.26 * sh
      ctx.fillStyle = '#000'
      ctx.beginPath()
      ctx.ellipse(0, k, 15 * k * sh, 3.6 * k * sh, 0, 0, TAU)
      ctx.fill()
      ctx.restore()

      ctx.save()
      ctx.translate(s.x, s.y - lift)
      ctx.scale(f * k, k)
      const sq = clamp(s.jumpV * 0.012, -0.08, 0.08)
      ctx.scale(1 - sq, 1 + sq)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      // legs (tuck back while flying)
      const tuck = clamp(alt / 8, 0, 1)
      ;[-1.5, 4.5].forEach((lx, i) => {
        const hx = lx
        const hy = by + 6
        const fx = lerp(lx + 1, lx - 8, tuck)
        const fy = lerp(0, by + 11, tuck)
        ctx.strokeStyle = o.leg || '#ffb000'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(hx, hy)
        ctx.lineTo(fx, fy)
        ctx.stroke()
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ;[-0.5, 0.1, 0.7].forEach((a) => {
          ctx.moveTo(fx, fy)
          ctx.lineTo(fx + Math.cos(a - tuck * 1.2) * 3.4, fy + Math.sin(a - tuck * 1.2) * 1.4 + (i ? 0.2 : 0))
        })
        ctx.stroke()
      })

      // body frame: tilt up when perched, level when flying
      const tilt = lerp(-0.5, 0.12, air) + clamp(s.vy * 0.1, -0.2, 0.2) * air
      ctx.save()
      ctx.translate(0, by)
      ctx.rotate(tilt)

      if (o.aura) {
        ctx.globalCompositeOperation = 'lighter'
        glow(ctx, 0, -2, 28, o.aura, 0.22 + 0.08 * Math.sin(t * 0.004))
        ctx.globalCompositeOperation = 'source-over'
      }

      // far wing
      drawWing(ctx, 0, -4, o.wingSpec, st.open, st.flap + 0.8, true)

      // tail feathers streaming back
      o.tails.forEach((c, i) => {
        const base = Math.PI + (i - 1) * 0.42 + air * 0.08
        const pts = waveChain(-10.5, 1 + i * 0.6, 8, o.tailSeg || 4.6, base, 0.06 + 0.05 * air, t, 0.004, 0.55, i * 0.9)
        ribbon(ctx, pts, (u) => 2.7 * (1 - u * 0.55) + 0.4)
        ctx.fillStyle = c
        ctx.fill()
        ctx.strokeStyle = shade(c, -0.4)
        ctx.lineWidth = 0.6
        ctx.stroke()
        if (o.eyeSpot) {
          const tp = pts[pts.length - 1]
          ctx.fillStyle = o.eyeSpot
          ctx.beginPath()
          ctx.arc(tp[0], tp[1], 2.3, 0, TAU)
          ctx.fill()
          ctx.fillStyle = shade(c, -0.5)
          ctx.beginPath()
          ctx.arc(tp[0], tp[1], 0.9, 0, TAU)
          ctx.fill()
        }
      })

      // body
      const g = ctx.createLinearGradient(0, -8, 0, 8)
      g.addColorStop(0, o.body)
      g.addColorStop(1, o.belly || shade(o.body, 0.25))
      ctx.beginPath()
      ctx.ellipse(0, 0, o.long ? 14 : 12.8, o.long ? 8.6 : 8.2, 0, 0, TAU)
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = o.edge
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,.25)'
      ctx.beginPath()
      ctx.ellipse(0, 0, 9, 5, 0, Math.PI * 1.1, Math.PI * 1.7)
      ctx.stroke()

      // neck + head
      const sway = Math.sin(t * 0.0026 + st.seed)
      let hx
      let hy
      if (o.long) {
        hx = 19 + sway * 1.6
        hy = -27 + Math.sin(t * 0.002 + 1) * 1 - air * 3
        ctx.strokeStyle = o.edge
        ctx.lineWidth = 5.4
        ctx.beginPath()
        ctx.moveTo(8, -3)
        ctx.bezierCurveTo(22, -3, 8 + sway * 2, -18, hx, hy + 2)
        ctx.stroke()
        ctx.strokeStyle = o.body
        ctx.lineWidth = 4.2
        ctx.stroke()
      } else {
        hx = 15.5 + sway * 0.7
        hy = -13 - air * 1.5 + Math.sin(t * 0.0021) * 0.8
        ctx.strokeStyle = o.edge
        ctx.lineWidth = 8.4
        ctx.beginPath()
        ctx.moveTo(6, -2)
        ctx.quadraticCurveTo(14, -3, hx, hy)
        ctx.stroke()
        ctx.strokeStyle = o.body
        ctx.lineWidth = 7
        ctx.stroke()
      }
      const blink = t < st.blinkUntil ? 1 : 0
      if (o.human) {
        // hair streams behind the head
        o.hairCols.forEach((hc, i) => {
          const pts = waveChain(hx - 2, hy - 3 + i * 1.4, 8, 4.4, Math.PI + 0.25 - i * 0.18 + air * 0.1, 0.1, t, 0.005, 0.5, i)
          ribbon(ctx, pts, (u) => 2.8 * (1 - u * 0.6) + 0.4)
          ctx.fillStyle = hc
          ctx.fill()
        })
        ctx.fillStyle = '#f2c9a0'
        ctx.strokeStyle = o.edge
        ctx.lineWidth = 0.9
        ctx.beginPath()
        ctx.arc(hx, hy, 5.3, 0, TAU)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = o.hairCols[0]
        ctx.beginPath()
        ctx.moveTo(hx - 6, hy + 0.5)
        ctx.quadraticCurveTo(hx - 6, hy - 8.5, hx + 1.5, hy - 7)
        ctx.quadraticCurveTo(hx + 5, hy - 6, hx + 5.6, hy - 2.5)
        ctx.quadraticCurveTo(hx, hy - 4.6, hx - 2, hy)
        ctx.closePath()
        ctx.fill()
        eye(ctx, hx + 2.2, hy + 0.2, 1.5, blink, '#5a2a6a')
        ctx.strokeStyle = '#b03a4a'
        ctx.lineWidth = 0.9
        ctx.beginPath()
        ctx.moveTo(hx + 2.2, hy + 3.1)
        ctx.quadraticCurveTo(hx + 3.6, hy + 3.6, hx + 4.4, hy + 2.8)
        ctx.stroke()
      } else {
        const hr = o.long ? 4.3 : 5.6
        // crest
        if (o.crest === 'plume') {
          ;[-0.5, 0.05, 0.6].forEach((a, i) => {
            const pts = waveChain(hx - 1, hy - hr + 0.8, 5, 3.4, -Math.PI / 2 - 0.55 + i * 0.5 - air * 0.5, 0.16, t, 0.007, 0.6, i)
            ctx.strokeStyle = o.crestCol
            ctx.lineWidth = 1.7 - i * 0.2
            ctx.beginPath()
            ctx.moveTo(pts[0][0], pts[0][1])
            pts.forEach((q) => ctx.lineTo(q[0], q[1]))
            ctx.stroke()
          })
        } else if (o.crest === 'bolt') {
          ctx.fillStyle = '#9ad7ff'
          ctx.beginPath()
          ctx.moveTo(hx - 3, hy - hr + 1)
          ctx.lineTo(hx - 5.5, hy - hr - 6)
          ctx.lineTo(hx, hy - hr)
          ctx.lineTo(hx + 1.5, hy - hr - 7)
          ctx.lineTo(hx + 3, hy - hr + 0.6)
          ctx.closePath()
          ctx.fill()
        }
        ctx.fillStyle = o.head || o.body
        ctx.strokeStyle = o.edge
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(hx, hy, hr, 0, TAU)
        ctx.fill()
        ctx.stroke()
        // beak
        ctx.fillStyle = o.beak || '#ffb000'
        ctx.strokeStyle = shade(o.beak || '#ffb000', -0.4)
        ctx.lineWidth = 0.8
        ctx.beginPath()
        if (o.long) {
          ctx.moveTo(hx + 3.2, hy - 1.4)
          ctx.lineTo(hx + 10.5, hy + 0.2)
          ctx.lineTo(hx + 3.4, hy + 2.4)
        } else {
          ctx.moveTo(hx + 4.2, hy - 2)
          ctx.quadraticCurveTo(hx + 11.5, hy - 1.2, hx + 11, hy + 3.2)
          ctx.quadraticCurveTo(hx + 8, hy + 1.6, hx + 4.2, hy + 2.6)
        }
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        if (o.long) {
          ctx.fillStyle = '#1a1a22'
          ctx.beginPath()
          ctx.ellipse(hx + 3.6, hy + 0.5, 1.8, 2.2, 0, 0, TAU)
          ctx.fill()
        }
        eye(ctx, hx + 1.4, hy - 0.8, o.long ? 1.3 : 1.7, blink, o.iris || '#2a1a10')
        if (o.crown) {
          ctx.fillStyle = '#ffd24d'
          ctx.strokeStyle = '#ffb000'
          ctx.lineWidth = 0.6
          ctx.beginPath()
          ctx.moveTo(hx - 3.5, hy - hr + 0.6)
          ctx.lineTo(hx - 3.5, hy - hr - 3.4)
          ctx.lineTo(hx - 1.2, hy - hr - 1.2)
          ctx.lineTo(hx + 0.4, hy - hr - 4)
          ctx.lineTo(hx + 2, hy - hr - 1.2)
          ctx.lineTo(hx + 4, hy - hr - 3.4)
          ctx.lineTo(hx + 4, hy - hr + 0.6)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        }
      }

      // near wing
      drawWing(ctx, -1, -4, o.wingSpec, st.open, st.flap, false)

      if (o.bolt && t < st.boltUntil) {
        ctx.globalCompositeOperation = 'lighter'
        ctx.shadowColor = '#4da6ff'
        ctx.shadowBlur = 8
        ctx.strokeStyle = '#fff6a0'
        ctx.lineWidth = 1.8
        ctx.beginPath()
        st.bolt.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])))
        ctx.stroke()
        ctx.shadowBlur = 0
        ctx.globalCompositeOperation = 'source-over'
      }
      ctx.restore()
      ctx.restore()
      st.p.draw(ctx)
    },
  }
}
