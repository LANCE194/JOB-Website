import { TAU, rand, lerp, clamp, approach, shade, rgba, ribbon, waveChain, makeParticles, eye, glow } from './common.js'

// Tiny airborne spirits: fairy (blurred dragonfly wings, glitter trail, glowing wand)
// and sylph (a wind spirit made of flowing scarves and a trailing wisp).
export function makeSprite(o) {
  const st = {
    mv: 0,
    faceF: 1,
    seed: rand(0, 50),
    flap: rand(0, 6),
    blinkAt: 0,
    blinkUntil: 0,
    vx: 0,
    p: makeParticles(90),
  }

  return {
    kind: 'sprite',
    hit: 26,
    top: 62,
    speed: o.speed || [1.7, 2.6],
    update(s, t, dt, k) {
      if (!st.blinkAt) st.blinkAt = t + rand(800, 3000)
      st.mv = approach(st.mv, clamp(s.v / 1.8, 0, 1), 0.1, dt)
      st.faceF = approach(st.faceF, s.face, 0.2, dt)
      st.vx = approach(st.vx, s.v * s.face, 0.1, dt)
      st.flap += dt * (o.id === 'fairy' ? 0.85 : 0.22 + 0.12 * st.mv)
      if (t > st.blinkAt) {
        st.blinkUntil = t + 140
        st.blinkAt = t + rand(1800, 5500)
      }
      const by = s.y - s.jumpY - k * (o.hover + 22)
      if (Math.random() < (0.12 + 0.3 * st.mv) * dt) {
        st.p.emit({ x: s.x + rand(-8, 8) * k, y: by + rand(0, 22) * k, vx: -s.face * rand(0, 0.5) * st.mv + rand(-0.15, 0.15), vy: rand(0.05, 0.4), g: 0.004, decay: 0.014, r: rand(0.9, 2.1) * k, color: o.dust[Math.floor(Math.random() * o.dust.length)] })
      }
      st.p.update(dt)
    },
    poke(s, t, k) {
      for (let i = 0; i < 18; i += 1) {
        const a = rand(0, TAU)
        st.p.emit({ x: s.x, y: s.y - s.jumpY - k * 55, vx: Math.cos(a) * rand(0.6, 2), vy: Math.sin(a) * rand(0.6, 2), g: 0.02, decay: 0.02, r: rand(1.2, 2.8) * k, color: o.dust[0] })
      }
      st.blinkUntil = t + 400
    },

    draw(ctx, s, t, k) {
      const f = st.faceF
      const bob = Math.sin(t * 0.0032 + st.seed) * 3
      const lean = clamp(st.vx * 0.12, -0.3, 0.3) * (f >= 0 ? 1 : 1)
      const hoverH = o.hover + 22 + bob

      ctx.save()
      ctx.translate(s.x, s.y)
      const sh = 1 - Math.min(0.6, (hoverH * k + s.jumpY) / 120)
      ctx.globalAlpha = 0.2 * sh
      ctx.fillStyle = '#000'
      ctx.beginPath()
      ctx.ellipse(0, k, 10 * k * sh, 3 * k * sh, 0, 0, TAU)
      ctx.fill()
      ctx.restore()

      ctx.save()
      ctx.translate(s.x, s.y - s.jumpY - hoverH * k)
      ctx.scale(f * k, k)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.rotate(lean)
      const blink = t < st.blinkUntil ? 1 : 0

      if (o.id === 'fairy') {
        glow(ctx, 0, 2, 30, o.aura, 0.18)
        // wings: two pairs, beating fast
        const beat = Math.sin(st.flap)
        const wing = (rot, len, wd, alpha) => {
          ctx.save()
          ctx.translate(-2, -6)
          ctx.rotate(rot)
          ctx.scale(1, 0.35 + 0.65 * Math.abs(beat))
          ctx.beginPath()
          ctx.ellipse(len / 2, 0, len / 2, wd, 0, 0, TAU)
          ctx.fillStyle = rgba('#dff7ff', alpha)
          ctx.fill()
          ctx.strokeStyle = rgba('#9ad7ff', 0.9)
          ctx.lineWidth = 0.7
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(len * 0.9, 0)
          ctx.moveTo(len * 0.3, 0)
          ctx.lineTo(len * 0.6, -wd * 0.7)
          ctx.moveTo(len * 0.3, 0)
          ctx.lineTo(len * 0.6, wd * 0.7)
          ctx.stroke()
          ctx.restore()
        }
        wing(-2.45 + beat * 0.35, 17, 5.4, 0.55)
        wing(2.55 - beat * 0.3, 13, 4.2, 0.5)
        wing(-2.1 - beat * 0.25, 20, 6, 0.65)
        wing(2.2 + beat * 0.3, 15, 4.6, 0.6)
        // hair
        const hp = waveChain(-1, -17, 7, 3.4, Math.PI + 0.1, 0.13, t, 0.006, 0.6)
        ribbon(ctx, hp, (u) => 3.6 * (1 - u * 0.65) + 0.4)
        ctx.fillStyle = '#7a4ac8'
        ctx.fill()
        // legs
        ctx.strokeStyle = '#c9906a'
        ctx.lineWidth = 2.2
        ;[-1, 1].forEach((sd) => {
          const sw = Math.sin(t * 0.004 + sd) * 1.6
          ctx.beginPath()
          ctx.moveTo(sd * 1.6, 10)
          ctx.lineTo(sd * 2 - 1 + sw, 19)
          ctx.stroke()
        })
        // dress with a swaying hem
        ctx.beginPath()
        ctx.moveTo(-3, -4)
        ctx.lineTo(3, -4)
        ctx.lineTo(7.4, 12)
        for (let i = 0; i <= 5; i += 1) {
          const u = i / 5
          ctx.lineTo(lerp(7.4, -7.4, u), 12 + Math.sin(t * 0.006 + i * 1.3) * 1.2 + (i % 2) * 1.6)
        }
        ctx.closePath()
        const dg = ctx.createLinearGradient(0, -4, 0, 14)
        dg.addColorStop(0, '#ffffff')
        dg.addColorStop(1, '#c4b8ff')
        ctx.fillStyle = dg
        ctx.fill()
        ctx.strokeStyle = '#a99cf0'
        ctx.lineWidth = 0.8
        ctx.stroke()
        // arm + wand
        const wandA = -0.9 + Math.sin(t * 0.005) * 0.25
        const ax = 3 + Math.cos(wandA) * 10
        const ay = -3 + Math.sin(wandA) * 10
        ctx.strokeStyle = '#c9906a'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(2, -3)
        ctx.lineTo(ax, ay)
        ctx.stroke()
        ctx.strokeStyle = '#ffe9a0'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(ax, ay)
        ctx.lineTo(ax + Math.cos(wandA) * 7, ay + Math.sin(wandA) * 7)
        ctx.stroke()
        ctx.globalCompositeOperation = 'lighter'
        glow(ctx, ax + Math.cos(wandA) * 8, ay + Math.sin(wandA) * 8, 9 + Math.sin(t * 0.01) * 2, '#ffe14d', 0.9)
        ctx.globalCompositeOperation = 'source-over'
        // head
        ctx.fillStyle = '#f2c9a0'
        ctx.strokeStyle = '#c9906a'
        ctx.lineWidth = 0.9
        ctx.beginPath()
        ctx.arc(1, -11, 6, 0, TAU)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#7a4ac8'
        ctx.beginPath()
        ctx.moveTo(-5.4, -10)
        ctx.quadraticCurveTo(-6.6, -18.6, 2.6, -17.6)
        ctx.quadraticCurveTo(7.4, -16.4, 7, -11.4)
        ctx.quadraticCurveTo(2, -14.6, -1, -10)
        ctx.closePath()
        ctx.fill()
        eye(ctx, 3.4, -10.4, 1.6, blink, '#5a2a9a')
        ctx.fillStyle = 'rgba(255,140,170,.45)'
        ctx.beginPath()
        ctx.arc(2.2, -7.4, 1.4, 0, TAU)
        ctx.fill()
      } else {
        // ---- sylph ----
        ctx.globalCompositeOperation = 'lighter'
        glow(ctx, 0, 0, 32, '#9ad7ff', 0.2)
        ctx.globalCompositeOperation = 'source-over'
        // orbiting wind rings
        ctx.lineWidth = 1.1
        ;[0, 1, 2].forEach((j) => {
          const a0 = t * 0.0021 * (1 + j * 0.35) + j * 2.1
          ctx.strokeStyle = rgba('#cfe8ff', 0.5 - j * 0.1)
          ctx.beginPath()
          ctx.ellipse(0, 2 + j * 3, 17 + j * 6, 6 + j * 2.4, 0, a0, a0 + 1.9)
          ctx.stroke()
        })
        // scarves from the shoulders
        ;[0, 1].forEach((i) => {
          const pts = waveChain(-1, -4 + i * 1.6, 10, 3.9, Math.PI + 0.3 - i * 0.55, 0.14, t, 0.0052, 0.55, i * 1.5)
          ribbon(ctx, pts, (u) => 1.8 * (1 - u * 0.7) + 0.2)
          ctx.fillStyle = rgba(i ? '#9ad7ff' : '#ffffff', 0.7)
          ctx.fill()
        })
        // wing
        const beat = Math.sin(st.flap)
        ctx.save()
        ctx.translate(-2, -7)
        ctx.rotate(-2.2 + beat * 0.45)
        ctx.scale(1, 0.55 + 0.45 * Math.abs(beat))
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(10, -9, 20, -2)
        ctx.quadraticCurveTo(10, 4, 0, 0)
        ctx.fillStyle = rgba('#cfe8ff', 0.6)
        ctx.fill()
        ctx.strokeStyle = rgba('#9ad7ff', 0.9)
        ctx.lineWidth = 0.7
        ctx.stroke()
        ctx.restore()
        // flowing gown that tapers into a wisp
        const wp = waveChain(0, -2, 9, 4.4, Math.PI / 2 + 0.25 + Math.sin(t * 0.003) * 0.1, 0.12, t, 0.0055, 0.6)
        ribbon(ctx, wp, (u) => 6.2 * (1 - u) * (1 - u * 0.2) + 0.2)
        const gg = ctx.createLinearGradient(0, -2, 0, 36)
        gg.addColorStop(0, 'rgba(232,244,255,0.95)')
        gg.addColorStop(1, 'rgba(154,215,255,0.1)')
        ctx.fillStyle = gg
        ctx.fill()
        ctx.strokeStyle = rgba('#9ad7ff', 0.7)
        ctx.lineWidth = 0.7
        ctx.stroke()
        // head + hair
        const hp = waveChain(-1, -12, 8, 3.6, Math.PI + 0.1, 0.15, t, 0.0065, 0.5)
        ribbon(ctx, hp, (u) => 3.6 * (1 - u * 0.65) + 0.4)
        ctx.fillStyle = '#9ad7ff'
        ctx.fill()
        ctx.fillStyle = '#f2c9a0'
        ctx.strokeStyle = '#c9906a'
        ctx.lineWidth = 0.9
        ctx.beginPath()
        ctx.arc(1, -11, 5.6, 0, TAU)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#9ad7ff'
        ctx.beginPath()
        ctx.moveTo(-4.6, -10.4)
        ctx.quadraticCurveTo(-5.6, -17.6, 2.4, -16.6)
        ctx.quadraticCurveTo(6.6, -15.6, 6.4, -11)
        ctx.quadraticCurveTo(1.6, -13.8, -1, -10)
        ctx.closePath()
        ctx.fill()
        eye(ctx, 3.2, -10.4, 1.5, blink, '#3a6aa8')
      }
      ctx.restore()
      st.p.draw(ctx)
    },
  }
}
