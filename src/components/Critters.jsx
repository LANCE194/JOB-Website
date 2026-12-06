import { useEffect, useRef } from 'react'
import { makeRig } from '../data/rigs'
import { CRITTERS_BY_ID } from '../data/critters'
import stampShadow from '../lib/softShadow'

// Mythical animals that wander the whole viewport (fixed canvas layer, so they follow you as you scroll).
// Every animal is drawn procedurally by a "rig" (src/data/rigs): legs with a real gait, flapping feathered
// wings, flowing tails and hair, segmented bodies like the dragon cursor. They live their own lives:
// walk or fly to random spots, rest, graze, blink, chase each other (tag!) and jump when you click them.
// They never follow the pointer. The canvas is pointer-events-none, so it never blocks the page.
const HEARTS = ['💚', '✨', '⭐', '🔥', '💫']
const TAU = Math.PI * 2
const rand = (a, b) => a + Math.random() * (b - a)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.pow(1 - rate, dt))
const wrap = (a) => {
  let r = a
  while (r > Math.PI) r -= TAU
  while (r < -Math.PI) r += TAU
  return r
}

export default function Critters({ selected }) {
  const states = useRef(new Map())
  const canvasRef = useRef(null)

  // keep the state map in sync with the chosen animals
  useEffect(() => {
    const W = window.innerWidth
    const H = window.innerHeight
    selected.forEach((id) => {
      if (states.current.has(id)) return
      const rig = makeRig(id)
      if (!rig) return
      states.current.set(id, {
        rig,
        glow: CRITTERS_BY_ID[id]?.glow,
        x: rand(120, Math.max(180, W - 100)),
        y: rand(140, Math.max(200, H - 120)),
        tx: 0,
        ty: 0,
        mode: 'idle',
        until: 0,
        v: 0,
        dir: rand(0, TAU),
        face: Math.random() < 0.5 ? 1 : -1,
        vx: 0,
        vy: 0,
        speed: rand(rig.speed[0], rig.speed[1]),
        jumpY: 0,
        jumpV: 0,
        chase: null,
        cool: 0,
        emote: '',
        emoteUntil: 0,
      })
    })
    states.current.forEach((_, id) => {
      if (!selected.includes(id)) states.current.delete(id)
    })
  }, [selected])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 0
    let H = 0
    let dpr = 1
    let raf = 0
    let last = performance.now()
    // each animal is painted on this offscreen layer first, lit, then stamped onto
    // the page with a soft drop shadow (see `render`)
    const layer = document.createElement('canvas')
    const lctx = layer.getContext('2d')
    const quality = { shadow: true, light: true, avg: 16.7, next: performance.now() + 2500 }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = window.innerWidth
      H = window.innerHeight
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      layer.width = canvas.width
      layer.height = canvas.height
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize() // resizing also clears the canvas

    // nothing picked: don't keep an empty animation loop running
    if (!selected.length) return undefined

    const scale = () => (W < 640 ? 0.8 : 1.08)
    const bounds = (rig, k) => {
      const desktop = W >= 768
      const margin = rig.kind === 'chain' ? 30 : 34
      const top = rig.kind === 'chain' ? 30 : rig.top * k + 10
      return { minX: (desktop ? 96 : 12) + margin, maxX: W - margin - 20, minY: top, maxY: H - (desktop ? 40 : 100) }
    }

    const pickTarget = (s, k) => {
      const b = bounds(s.rig, k)
      s.tx = rand(b.minX, b.maxX)
      s.ty = rand(b.minY, b.maxY)
    }
    const emote = (s, text, t) => {
      s.emote = text
      s.emoteUntil = t + 1300
    }
    const jump = (s, power = 6) => {
      if (s.rig.kind === 'chain') return
      if (s.jumpY === 0) s.jumpV = power
    }

    const step = (id, s, t, dt, k, entries) => {
      const rig = s.rig
      const chain = rig.kind === 'chain'
      const b = bounds(rig, k)
      s.x = clamp(s.x, b.minX, b.maxX)
      s.y = clamp(s.y, b.minY, b.maxY)

      if (s.mode === 'idle' && t > s.until) {
        if (Math.random() < 0.22 && entries.length > 1) {
          const others = entries.filter(([oid]) => oid !== id)
          s.chase = others[Math.floor(Math.random() * others.length)][0]
        } else {
          s.chase = null
          pickTarget(s, k)
        }
        s.speed = rand(rig.speed[0], rig.speed[1])
        s.mode = 'walk'
      }

      let tx = s.tx
      let ty = s.ty
      let chasing = false
      if (s.mode === 'walk' && s.chase) {
        const o = states.current.get(s.chase)
        if (o) {
          tx = o.x
          ty = o.y
          chasing = true
        } else s.chase = null
      }
      const dx = tx - s.x
      const dy = ty - s.y
      const d = Math.hypot(dx, dy) || 0.001
      let vt = 0
      if (s.mode === 'walk') {
        vt = s.speed * (chasing ? 1.5 : 1) * (chasing ? 1 : clamp(d / 50, 0.3, 1))
        if (d < (chain ? 26 : 8) && !chasing) {
          s.mode = 'idle'
          s.until = t + rand(1800, 6000)
          if (Math.random() < 0.3) jump(s, 5)
        }
      }
      s.v = approach(s.v, vt, 0.08, dt)

      if (chain) {
        if (s.mode === 'walk') s.dir += clamp(wrap(Math.atan2(dy, dx) - s.dir), -0.07 * dt, 0.07 * dt)
      } else if (s.mode === 'walk' && d > 0.5) {
        s.dir = Math.atan2(dy, dx)
        if (Math.abs(dx) > 3) s.face = dx > 0 ? 1 : -1
      }
      s.vx = Math.cos(s.dir) * s.v
      s.vy = Math.sin(s.dir) * s.v
      s.x += s.vx * dt
      s.y += s.vy * dt

      // tag! the chaser catches its target
      if (chasing && t > s.cool) {
        const o = states.current.get(s.chase)
        if (o && Math.hypot(o.x - s.x, o.y - s.y) < 46 * k) {
          jump(s, 7)
          jump(o, 7)
          emote(s, '😆', t)
          emote(o, '✨', t)
          s.cool = t + 4000
          o.cool = t + 2500
          s.chase = null
          s.mode = 'idle'
          s.until = t + 700
          o.mode = 'walk'
          o.chase = null
          o.speed = rand(rig.speed[1], rig.speed[1] * 1.4)
          pickTarget(o, k)
        }
      }

      if (s.jumpV !== 0 || s.jumpY > 0) {
        s.jumpY += s.jumpV * dt
        s.jumpV -= 0.55 * dt
        if (s.jumpY <= 0) {
          s.jumpY = 0
          s.jumpV = 0
        }
      }
      rig.update(s, t, dt, k)
    }

    // Premium pass, shared by every rig: draw the animal on the layer, add top-left key
    // light and bottom-right shade (only where it has pixels), then stamp it onto the
    // page with a soft drop shadow so it reads as a solid creature, not a flat sticker.
    const drawLit = (s, t, k) => {
      const rig = s.rig
      const chain = rig.kind === 'chain'
      // box around everything the rig may draw (serpents are long; walkers/flyers tall)
      const size = (chain ? 125 : rig.top + 34) * k
      const cx = s.x
      const cy = chain ? s.y : s.y - s.jumpY - rig.top * k * 0.5
      const x0 = Math.max(0, Math.floor(cx - size))
      const y0 = Math.max(0, Math.floor(cy - size))
      const x1 = Math.min(W, Math.ceil(cx + size))
      const y1 = Math.min(H, Math.ceil(cy + size))
      if (x1 <= x0 || y1 <= y0) return

      lctx.clearRect(x0, y0, x1 - x0, y1 - y0)
      if (chain) {
        rig.draw(lctx, s, t, k)
      } else {
        // body language shared by every walker/flyer: lean into the movement, stretch
        // while airborne, squash on landing, and breathe gently when standing still
        const air = s.jumpY > 0
        if (s.wasAir && !air) s.squash = 0.16
        s.wasAir = air
        s.squash = (s.squash || 0) * 0.86
        s.lean = (s.lean || 0) + (clamp(s.vx * 0.045, -0.15, 0.15) - (s.lean || 0)) * 0.12
        const stretch = air ? Math.min(0.1, Math.abs(s.jumpV) * 0.014) : 0
        const breathe = s.v < 0.2 ? Math.sin(t * 0.0032 + s.x * 0.01) * 0.018 : 0
        const sy = 1 + stretch - s.squash + breathe
        const sx = 1 / (1 + stretch) + s.squash * 0.7 - breathe * 0.4
        const px = s.x
        const py = s.y - s.jumpY // feet
        lctx.save()
        lctx.translate(px, py)
        lctx.rotate(s.lean)
        lctx.scale(sx, sy)
        lctx.translate(-px, -py)
        rig.draw(lctx, s, t, k)
        lctx.restore()
      }

      if (!chain && quality.light) {
        const r = rig.top * k * 0.75
        lctx.save()
        lctx.globalCompositeOperation = 'source-atop'
        const lg = lctx.createLinearGradient(cx - r * 0.7, cy - r, cx + r * 0.7, cy + r)
        lg.addColorStop(0, s.glow ? `${s.glow}66` : 'rgba(255,255,255,0.26)')
        lg.addColorStop(0.42, 'rgba(255,255,255,0)')
        lg.addColorStop(0.62, 'rgba(0,6,24,0)')
        lg.addColorStop(1, 'rgba(0,6,24,0.42)')
        lctx.fillStyle = lg
        lctx.fillRect(x0, y0, x1 - x0, y1 - y0)
        lctx.restore()
      }

      const sx = Math.floor(x0 * dpr)
      const sy = Math.floor(y0 * dpr)
      const sw = Math.ceil((x1 - x0) * dpr)
      const sh = Math.ceil((y1 - y0) * dpr)
      // things in the air throw their shadow further away than things on the ground
      const lift = chain ? 1 : Math.min(1.6, 0.45 + (s.jumpY + (rig.kind === 'flyer' || rig.kind === 'sprite' ? 18 : 0)) / 30)
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      if (quality.shadow) {
        stampShadow(ctx, layer, sx, sy, sw, sh, { dx: 7 * k * lift * dpr, dy: 12 * k * lift * dpr, color: 'rgba(0,4,14,0.42)' })
      }
      ctx.drawImage(layer, sx, sy, sw, sh, sx, sy, sw, sh)
      ctx.restore()
    }

    const render = (t, k) => {
      ctx.clearRect(0, 0, W, H)
      // far-to-near so lower animals overlap higher ones
      const list = [...states.current.values()].sort((a, c) => a.y - c.y)
      list.forEach((s) => {
        drawLit(s, t, k)
        if (t < s.emoteUntil) {
          const left = s.emoteUntil - t
          ctx.save()
          ctx.globalAlpha = clamp(left / 300, 0, 1)
          ctx.font = `${Math.round(18 * k)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`
          ctx.textAlign = 'center'
          ctx.fillText(s.emote, s.x, s.y - s.jumpY - s.rig.top * k - 4 - (1300 - left) * 0.012)
          ctx.restore()
        }
      })
    }

    const frame = (t) => {
      raf = requestAnimationFrame(frame)
      const ms = t - last
      const dt = Math.min(40, ms) / 16.67
      last = t
      // adaptive quality: if frames get slow, drop shadows first, then lighting
      // (and bring them back once things are smooth again)
      quality.avg = quality.avg * 0.95 + Math.min(100, ms) * 0.05
      if (t > quality.next) {
        quality.next = t + 1500
        if (quality.avg > 24) {
          if (quality.shadow) quality.shadow = false
          else quality.light = false
        } else if (quality.avg < 18) {
          if (!quality.light) quality.light = true
          else quality.shadow = true
        }
      }
      const k = scale()
      const entries = [...states.current.entries()]
      entries.forEach(([id, s]) => step(id, s, t, dt, k, entries))
      render(t, k)
    }

    // click / tap an animal: it hops, shows a little emote and does its party trick
    const onDown = (e) => {
      const k = scale()
      let best = null
      let bestD = Infinity
      states.current.forEach((s) => {
        const cy = s.y - s.jumpY - (s.rig.kind === 'chain' ? 0 : s.rig.top * k * 0.45)
        const d = Math.hypot(e.clientX - s.x, e.clientY - cy)
        if (d < s.rig.hit * k * 1.3 && d < bestD) {
          best = s
          bestD = d
        }
      })
      if (!best) return
      const t = performance.now()
      if (best.rig.kind !== 'chain') best.jumpV = 7
      best.mode = 'idle'
      best.until = t + 900
      emote(best, HEARTS[Math.floor(Math.random() * HEARTS.length)], t)
      best.rig.poke(best, t, k)
    }

    if (reduce) {
      // no motion: park them where they were placed
      const id = requestAnimationFrame((t) => {
        const k = scale()
        states.current.forEach((s) => s.rig.update(s, t, 1, k))
        render(t, k)
      })
      return () => cancelAnimationFrame(id)
    }

    raf = requestAnimationFrame(frame)
    window.addEventListener('resize', resize)
    window.addEventListener('pointerdown', onDown, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [selected])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[45] h-full w-full" />
}
