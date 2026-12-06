// "Drop" easter egg: the hero headline's letters and the profile card fall with gravity,
// bounce, tumble and pile up at the bottom of the screen; then fly back on restore.
//
// How it works
// - Every visible character of `text` is measured where it sits (Range rects) and replaced
//   by an absolutely positioned copy inside `overlay`; the real headline is hidden meanwhile.
// - Letters are Verlet particles (circles) with gravity, bounce, floor friction, wall and
//   letter-letter collisions; they also rest on the fallen card (an oriented box).
// - The card (`body`) is heavier and simpler: it hops, falls, bounces with damping and
//   settles at a slight tilt, driven by a transform on the wrapper element.
// - Moving the pointer through the pile shoves letters around.
// - The loop sleeps once everything is at rest and wakes on interaction.
//
// startDrop(...) returns { restore(): Promise, destroy() }.

const TAU = Math.PI * 2
const G = 2400 // px/s²
const STEP = 1 / 120

const lerpColor = (a, b, t) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16))
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16))
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`
}
const easeOutBack = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2)

export function startDrop({ section, text, body, overlay, gradient = ['#4f8cff', '#22d3ee'] }) {
  const sRect = section.getBoundingClientRect()
  const W = section.clientWidth
  // floor: bottom of the hero, or of the screen if the hero runs past it
  const floorY = Math.min(section.clientHeight, window.innerHeight - sRect.top) - 22

  // ---------- letters ----------
  const letters = []
  const gradRuns = new Map()
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest('.sr-only') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  })
  const range = document.createRange()
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement
    const cs = getComputedStyle(el)
    const gradEl = el.closest('.text-gradient')
    for (let i = 0; i < node.data.length; i += 1) {
      const ch = node.data[i]
      if (!ch.trim()) continue
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const r = range.getBoundingClientRect()
      if (!r.width) continue
      const fs = parseFloat(cs.fontSize)
      const glyphH = fs * 0.72
      const x = r.left - sRect.left + r.width / 2
      const y = r.top - sRect.top + r.height * 0.56
      let color = cs.color
      if (gradEl) {
        const run = gradRuns.get(gradEl) || []
        run.push(letters.length)
        gradRuns.set(gradEl, run)
        color = null
      }
      const span = document.createElement('span')
      span.textContent = ch
      Object.assign(span.style, {
        position: 'absolute',
        left: '0',
        top: '0',
        width: `${r.width}px`,
        height: `${r.height}px`,
        lineHeight: `${r.height}px`,
        textAlign: 'center',
        font: `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`,
        letterSpacing: cs.letterSpacing,
        color,
        willChange: 'transform',
        textShadow: '0 6px 18px rgba(0,4,14,0.55)',
      })
      overlay.appendChild(span)
      letters.push({
        el: span,
        w: r.width,
        h: r.height,
        r: Math.max(5, (r.width * 0.5 + glyphH * 0.5) / 2),
        homeX: x,
        homeY: y,
        x,
        y,
        px: x,
        py: y,
        a: 0,
        av: 0,
        free: false,
        releaseAt: 0,
      })
    }
  }
  // gradient phrase: give each letter its slice of the blue → cyan gradient
  gradRuns.forEach((idxs) => {
    idxs.forEach((li, k) => {
      letters[li].el.style.color = lerpColor(gradient[0], gradient[1], idxs.length > 1 ? k / (idxs.length - 1) : 0)
    })
  })
  text.style.visibility = 'hidden'

  // ---------- card ----------
  const bRect = body.getBoundingClientRect()
  const card = {
    cx: bRect.left - sRect.left + bRect.width / 2,
    cy: bRect.top - sRect.top + bRect.height / 2,
    hw: bRect.width / 2,
    hh: bRect.height / 2,
    dy: 0,
    vy: -320, // a little hop before it falls
    a: 0,
    va: 0,
    ta: (Math.random() < 0.5 ? -1 : 1) * (0.06 + Math.random() * 0.06),
    resting: false,
  }
  const cardFloor = Math.max(floorY, card.cy + card.hh) // never pull a card up that sits below the fold
  body.style.willChange = 'transform'

  // release letters left to right in quick succession, each with a small random kick
  const t0 = performance.now()
  letters.forEach((l, i) => {
    l.releaseAt = t0 + 160 + i * 22 + Math.random() * 40
  })

  // ---------- pointer shove ----------
  const pointer = { x: -1e4, y: -1e4, vx: 0, vy: 0 }
  const onMove = (e) => {
    const r = section.getBoundingClientRect()
    const nx = e.clientX - r.left
    const ny = e.clientY - r.top
    pointer.vx = nx - pointer.x
    pointer.vy = ny - pointer.y
    pointer.x = nx
    pointer.y = ny
    wake()
  }
  section.addEventListener('pointermove', onMove, { passive: true })

  // ---------- simulation ----------
  const collideCard = (l) => {
    const c = Math.cos(-card.a)
    const s = Math.sin(-card.a)
    const ccy = card.cy + card.dy
    const dx = l.x - card.cx
    const dy = l.y - ccy
    const lx = dx * c - dy * s
    const ly = dx * s + dy * c
    const ox = card.hw + l.r - Math.abs(lx)
    const oy = card.hh + l.r - Math.abs(ly)
    if (ox <= 0 || oy <= 0) return
    let nx = lx
    let ny = ly
    if (ox < oy) nx += Math.sign(lx) * ox
    else ny += Math.sign(ly) * oy
    // back to section space
    const c2 = Math.cos(card.a)
    const s2 = Math.sin(card.a)
    l.x = card.cx + nx * c2 - ny * s2
    l.y = ccy + nx * s2 + ny * c2
  }

  const step = (now) => {
    const dt = STEP
    // card: gravity, floor bounce, tilt spring
    if (!card.resting) {
      card.vy += G * 0.9 * dt
      card.dy += card.vy * dt
      const ext = card.hw * Math.abs(Math.sin(card.a)) + card.hh * Math.abs(Math.cos(card.a))
      const bottom = card.cy + card.dy + ext
      if (bottom > cardFloor) {
        card.dy -= bottom - cardFloor
        if (card.vy > 0) {
          card.va += card.vy * 0.00035 * Math.sign(card.ta) // landing knocks it onto a corner
          card.vy = -card.vy * 0.34
          if (Math.abs(card.vy) < 70) card.vy = 0
        }
      }
      card.va += ((card.ta - card.a) * 60 - card.va * 7) * dt
      card.a += card.va * dt
      if (card.vy === 0 && Math.abs(card.va) < 0.01 && Math.abs(card.ta - card.a) < 0.005) card.resting = true
    }

    // letters: Verlet integration
    for (const l of letters) {
      if (!l.free) {
        if (now < l.releaseAt) continue
        l.free = true
        l.px = l.x - (Math.random() - 0.5) * 2.2
        l.py = l.y + 0.8 + Math.random() * 1.6 // small hop
        l.av = (Math.random() - 0.5) * 0.12
      }
      const vx = (l.x - l.px) * 0.996
      const vy = (l.y - l.py) * 0.996
      l.px = l.x
      l.py = l.y
      l.x += vx
      l.y += vy + G * dt * dt
      l.a += l.av
      l.av *= 0.985
      // pointer shove
      const dx = l.x - pointer.x
      const dy = l.y - pointer.y
      const d2 = dx * dx + dy * dy
      if (d2 < 3600) {
        const d = Math.sqrt(d2) || 1
        const f = (1 - d / 60) * 1.6
        l.px -= (dx / d) * f + pointer.vx * 0.04
        l.py -= (dy / d) * f + pointer.vy * 0.04
        l.av += (Math.random() - 0.5) * 0.05
      }
    }

    for (let it = 0; it < 4; it += 1) {
      for (let i = 0; i < letters.length; i += 1) {
        const a = letters[i]
        if (!a.free) continue
        for (let j = i + 1; j < letters.length; j += 1) {
          const b = letters[j]
          if (!b.free) continue
          const dx = b.x - a.x
          const dy = b.y - a.y
          const min = a.r + b.r
          const d2 = dx * dx + dy * dy
          if (d2 >= min * min || d2 === 0) continue
          const d = Math.sqrt(d2)
          const push = (min - d) / 2
          const ux = dx / d
          const uy = dy / d
          a.x -= ux * push
          a.y -= uy * push
          b.x += ux * push
          b.y += uy * push
        }
        collideCard(a)
        // walls
        if (a.x < a.r + 6) a.x = a.r + 6
        if (a.x > W - a.r - 6) a.x = W - a.r - 6
        // floor: bounce on impact, friction while resting
        if (a.y + a.r > floorY) {
          const vy = a.y - a.py
          a.y = floorY - a.r
          if (it === 0 && vy > 1.5) a.py = a.y + vy * 0.38
          a.px += (a.x - a.px) * 0.12
          // rolling turns the letter; settle flat-ish on a side when slow
          const vx = a.x - a.px
          a.av = a.av * 0.8 + (vx / a.r) * 0.2
          if (Math.abs(vx) < 0.2) {
            const flat = Math.round(a.a / (Math.PI / 2)) * (Math.PI / 2)
            a.a += (flat - a.a) * 0.06
          }
        }
      }
    }
  }

  // ---------- render loop ----------
  let raf = 0
  let acc = 0
  let last = 0
  let still = 0
  let mode = 'drop'
  const render = () => {
    body.style.transform = `translate3d(0, ${card.dy.toFixed(2)}px, 0) rotate(${card.a.toFixed(4)}rad)`
    for (const l of letters) {
      l.el.style.transform = `translate3d(${(l.x - l.w / 2).toFixed(2)}px, ${(l.y - l.h * 0.56).toFixed(2)}px, 0) rotate(${(l.a % TAU).toFixed(4)}rad)`
    }
  }
  const loop = (now) => {
    raf = 0
    if (mode !== 'drop') return
    acc += Math.min(0.05, (now - (last || now)) / 1000)
    last = now
    while (acc >= STEP) {
      step(now)
      acc -= STEP
    }
    render()
    // sleep once everything has come to rest (wakes on pointer movement)
    const moving = letters.some((l) => !l.free || Math.abs(l.x - l.px) + Math.abs(l.y - l.py) > 0.08)
    still = moving || !card.resting ? 0 : still + 1
    pointer.vx *= 0.5
    pointer.vy *= 0.5
    if (still < 30) raf = requestAnimationFrame(loop)
  }
  function wake() {
    if (mode !== 'drop' || raf) return
    still = 0
    last = 0
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)

  const cleanup = () => {
    cancelAnimationFrame(raf)
    raf = 0
    section.removeEventListener('pointermove', onMove)
    overlay.replaceChildren()
    text.style.visibility = ''
    body.style.transform = ''
    body.style.willChange = ''
  }

  // fly everything home: letters in reverse order with a springy overshoot
  const restore = () =>
    new Promise((resolve) => {
      if (mode !== 'drop') return resolve()
      mode = 'restore'
      cancelAnimationFrame(raf)
      const start = performance.now()
      const from = letters.map((l) => ({ x: l.x, y: l.y, a: ((l.a % TAU) + TAU + Math.PI) % TAU - Math.PI }))
      const cardFrom = { dy: card.dy, a: card.a }
      const n = letters.length
      const DUR = 650
      const tick = (now) => {
        let done = true
        letters.forEach((l, i) => {
          const delay = (n - 1 - i) * 12
          const p = Math.min(1, Math.max(0, (now - start - delay) / DUR))
          if (p < 1) done = false
          const e = easeOutBack(p)
          l.x = from[i].x + (l.homeX - from[i].x) * e
          l.y = from[i].y + (l.homeY - from[i].y) * e
          l.a = from[i].a * (1 - Math.min(1, p * 1.2))
        })
        const pc = Math.min(1, (now - start) / 750)
        const ec = easeOutBack(pc)
        card.dy = cardFrom.dy * (1 - ec)
        card.a = cardFrom.a * (1 - ec)
        if (pc < 1) done = false
        render()
        if (done) {
          mode = 'done'
          cleanup()
          resolve()
        } else raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    })

  const destroy = () => {
    mode = 'done'
    cleanup()
  }

  return { restore, destroy }
}
