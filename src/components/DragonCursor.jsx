import { useEffect, useRef, useState } from 'react'
import stampShadow from '../lib/softShadow'

// Three segmented dragons on a canvas (pointer-events-none, so it never blocks clicks).
// - Pick which dragon follows the cursor (or none) from the control panel, bottom-right.
//   Mouse: the chosen dragon coils around the cursor when you stop. Touch: it follows
//   your finger. Whenever the pointer is away or idle on touch, it roams like the others.
// - Every other dragon roams the screen on its own.
// - "Let them play": tag. Each dragon chases the next one and breathes embers on a catch.
// - "Let them fight": everything below becomes real damage. Dragons hunt the nearest
//   rival, show a health bar, and can die and respawn.
//
//   Damage and status effects
//     fire / blast -> burning (damage over time)      poison -> poisoned (damage over time)
//     frost        -> chilled (slow); hit again -> frozen (can't move, takes 50% more)
//     shock        -> stunned (can't move, short)     bite   -> bleeding (damage over time)
//   Skills (every dragon also has breath and a contact bite)
//     Jade:   Fireball, Toxic cloud (poison zone), Regrowth (heal + cleanse)
//     Azure:  Fireball, Frost nova (area chill), Ice shield (absorbs damage)
//     Violet: Fireball, Lightning (chains to a second rival), Surge (sprint)
//   The cursor dragon casts its skills with keys 1 to 3 or the panel buttons, and uses
//   them on its own too. Click / tap: the cursor dragon breathes.
const BASE_LEN = 10.5
const TAU = Math.PI * 2
const STORAGE_KEY = 'dragon-settings'
const POS_KEY = 'dragon-panel-pos'
const MAX_HP = 100
// default spot for the control panel: bottom-left above the mobile nav bar on phones,
// bottom-right on desktop (the floating "Hire me" button moves to the top there)
const DOCK =
  'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 md:bottom-4 md:left-auto md:right-4'
const DAMAGE = { fire: 1, poison: 0.8, frost: 0.8, shock: 1.6 }
const KIND_COLORS = {
  poison: ['rgb(130,255,70)', 'rgb(90,220,60)'],
  frost: ['rgb(170,230,255)', 'rgb(210,245,255)'],
  shock: ['rgb(255,245,110)', 'rgb(255,255,200)'],
}
const FIRE_COLORS = ['rgb(255,190,80)', 'rgb(255,110,50)']
const BLOOD = 'rgb(255,50,70)'

const SKILLS = {
  fireball: { label: 'Fireball', cd: 5000 },
  cloud: { label: 'Toxic cloud', cd: 8000 },
  regrowth: { label: 'Regrowth', cd: 12000 },
  nova: { label: 'Frost nova', cd: 7000 },
  shield: { label: 'Ice shield', cd: 11000 },
  bolt: { label: 'Lightning', cd: 4500 },
  surge: { label: 'Surge', cd: 9000 },
}

const DRAGONS = [
  { id: 'jade', name: 'Jade', element: 'poison', skills: ['fireball', 'cloud', 'regrowth'], segments: 34, speed: 3.2, dot: '#3dff8a', accent: '61,255,138', deep: '12,110,62', dark: '4,40,24', pale: '214,255,232', rim: '220,255,235' },
  { id: 'azure', name: 'Azure', element: 'frost', skills: ['fireball', 'nova', 'shield'], segments: 30, speed: 3.5, dot: '#46beff', accent: '70,190,255', deep: '14,70,130', dark: '4,24,50', pale: '214,238,255', rim: '225,243,255' },
  { id: 'violet', name: 'Violet', element: 'shock', skills: ['fireball', 'bolt', 'surge'], segments: 26, speed: 3.8, dot: '#c86eff', accent: '200,110,255', deep: '90,30,140', dark: '30,8,50', pale: '240,222,255', rim: '245,232,255' },
]

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const loadSettings = () => {
  // collapsed = dragons still fly, but the control panel shrinks to a small pill.
  // Phones start collapsed so the panel doesn't cover the page on first visit.
  // Every page load starts hidden (just the small "Show dragons" pill) so clients see
  // the work first. Other choices (which dragon follows, fighting…) are remembered.
  const fallback = {
    follower: 'azure',
    playing: true,
    fighting: true,
    hidden: true,
    collapsed: typeof window !== 'undefined' && window.innerWidth < 768,
  }
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
    if (!saved) return fallback
    const validFollower = saved.follower === 'none' || DRAGONS.some((d) => d.id === saved.follower)
    const bool = (key) => (typeof saved[key] === 'boolean' ? saved[key] : fallback[key])
    return {
      follower: validFollower ? saved.follower : fallback.follower,
      playing: bool('playing'),
      fighting: bool('fighting'),
      // always start hidden: dragons only appear after the visitor clicks "Show dragons"
      hidden: true,
      collapsed: bool('collapsed'),
    }
  } catch {
    return fallback
  }
}

// saved panel position (top-left in px), or null for the default bottom-right corner
const loadPos = () => {
  try {
    const p = JSON.parse(window.localStorage.getItem(POS_KEY))
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y } : null
  } catch {
    return null
  }
}

// keep the panel fully on screen
const clampTo = (el, x, y) => {
  const rw = el ? el.offsetWidth : 0
  const rh = el ? el.offsetHeight : 0
  return {
    x: Math.min(Math.max(0, x), Math.max(0, window.innerWidth - rw)),
    y: Math.min(Math.max(0, y), Math.max(0, window.innerHeight - rh)),
  }
}

export default function DragonCursor() {
  const canvasRef = useRef(null)
  const apiRef = useRef(null)
  const [reduced] = useState(prefersReducedMotion)
  const [settings, setSettings] = useState(loadSettings)
  const [cooldowns, setCooldowns] = useState([0, 0, 0])
  const settingsRef = useRef(settings)
  const panelRef = useRef(null)
  const dragRef = useRef(null)
  const movedRef = useRef(false)
  const [pos, setPos] = useState(loadPos)
  const placed = pos !== null

  // re-fit the panel when the window or the panel's size changes
  useEffect(() => {
    if (!placed) return undefined
    const fit = () =>
      setPos((p) => {
        if (!p) return p
        const c = clampTo(panelRef.current, p.x, p.y)
        return c.x === p.x && c.y === p.y ? p : c
      })
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [placed, settings.hidden, settings.collapsed, settings.fighting, settings.follower])

  useEffect(() => {
    settingsRef.current = settings
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // storage unavailable, the choice just won't persist
    }
  }, [settings])

  // keep the skill buttons' cooldown readout fresh
  useEffect(() => {
    if (settings.hidden || settings.collapsed || !settings.fighting || settings.follower === 'none') return undefined
    const id = setInterval(() => {
      setCooldowns(apiRef.current ? apiRef.current.cooldowns(settings.follower) : [0, 0, 0])
    }, 250)
    return () => clearInterval(id)
  }, [settings.hidden, settings.collapsed, settings.fighting, settings.follower])

  useEffect(() => {
    if (prefersReducedMotion()) return undefined

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let w = 0
    let h = 0
    let scale = 1
    let dpr = 1
    // offscreen layer the dragons are painted on before being stamped (with shadow) onto the page
    const layer = document.createElement('canvas')
    const lctx = layer.getContext('2d')
    let raf = 0
    let lastT = 0
    let wasFighting = false

    const dragons = DRAGONS.map((cfg, idx) => ({
      cfg,
      n: cfg.segments,
      pts: Array.from({ length: cfg.segments }, () => ({ x: 0, y: 0 })),
      dp: Array.from({ length: cfg.segments }, () => ({ x: 0, y: 0 })),
      ang: new Array(cfg.segments).fill(0),
      alpha: 0,
      heading: 0,
      tx: 0,
      ty: 0,
      next: 0,
      fleeUntil: 0,
      cooldown: 0,
      orbit: idx * 2,
      phase: idx * 1.7,
      // combat state
      hp: MAX_HP,
      dead: false,
      respawnAt: 0,
      invulnUntil: 0,
      lastHurt: -99999,
      burnUntil: 0,
      poisonUntil: 0,
      frostUntil: 0,
      shockUntil: 0,
      shockImmuneUntil: 0,
      bleedUntil: 0,
      frozenUntil: 0,
      frozenImmuneUntil: 0,
      regenUntil: 0,
      dashUntil: 0,
      shieldHp: 0,
      shieldUntil: 0,
      biteCd: 0,
      cd: {},
      gcd: 0,
    }))
    // embers carry damage when they have an owner; owner-less ones are just effects
    const embers = []
    const balls = [] // fireballs
    const clouds = [] // toxic clouds
    const rings = [] // expanding shockwaves
    const bolts = [] // lightning arcs
    const labels = [] // floating skill names
    const pointer = { x: 0, y: 0, type: 'mouse', last: 0, started: false, inside: true }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      layer.width = canvas.width
      layer.height = canvas.height
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      scale = w < 640 ? 0.75 : 1
    }
    resize()

    const snap = (d, x, y, a = 0) => {
      d.pts.forEach((p, i) => {
        p.x = x - Math.cos(a) * i * BASE_LEN * scale
        p.y = y - Math.sin(a) * i * BASE_LEN * scale
      })
    }

    const headAngle = (d) => Math.atan2(d.pts[0].y - d.pts[1].y, d.pts[0].x - d.pts[1].x)
    const angleDiff = (a, b) => ((a - b + Math.PI * 3) % TAU) - Math.PI
    const fireColor = () => FIRE_COLORS[Math.random() > 0.5 ? 0 : 1]
    const immobile = (d, t) => t < d.shockUntil || t < d.frozenUntil
    const widthAt = (i, n) => (1.4 + 11 * Math.min(1, (i + 1) / 5) * Math.pow(1 - i / n, 0.85)) * scale

    const minDist = (o, x, y) => {
      let m = Infinity
      for (let k = 0; k < o.n; k += 2) {
        const dd = Math.hypot(o.pts[k].x - x, o.pts[k].y - y)
        if (dd < m) m = dd
      }
      return m
    }

    const nearestFoe = (d) => {
      let best = null
      let bd = Infinity
      dragons.forEach((o) => {
        if (o === d || o.dead) return
        const dist = Math.hypot(o.pts[0].x - d.pts[0].x, o.pts[0].y - d.pts[0].y)
        if (dist < bd) {
          bd = dist
          best = o
        }
      })
      return best ? { o: best, dist: bd } : null
    }

    const facing = (d, o) =>
      Math.abs(angleDiff(Math.atan2(o.pts[0].y - d.pts[0].y, o.pts[0].x - d.pts[0].x), headAngle(d)))

    const spark = (x, y, vx, vy, life, col, owner = null, kind = 'fire') => {
      embers.push({ x, y, vx, vy, life, col, owner, kind })
      if (embers.length > 480) embers.splice(0, embers.length - 480)
    }

    const ring = (x, y, max, col) => rings.push({ x, y, r: 0, max, col, life: 1 })
    const popup = (d, text, col) =>
      labels.push({ x: d.pts[0].x, y: d.pts[0].y - 44 * scale, text, col, life: 1 })

    // --- roaming: pick a faraway waypoint and steer toward it ---
    const pickWaypoint = (d, t) => {
      const m = 90 * scale
      const head = d.pts[0]
      let x = 0
      let y = 0
      for (let tries = 0; tries < 6; tries += 1) {
        x = m + Math.random() * Math.max(1, w - m * 2)
        y = m + Math.random() * Math.max(1, h - m * 2)
        if (Math.hypot(x - head.x, y - head.y) > 220 * scale) break
      }
      d.tx = x
      d.ty = y
      d.next = t + 4500 + Math.random() * 3500
    }

    const clearStatus = (d) => {
      d.burnUntil = 0
      d.poisonUntil = 0
      d.frostUntil = 0
      d.shockUntil = 0
      d.shockImmuneUntil = 0
      d.bleedUntil = 0
      d.frozenUntil = 0
      d.frozenImmuneUntil = 0
      d.regenUntil = 0
      d.dashUntil = 0
      d.shieldHp = 0
      d.shieldUntil = 0
    }

    const respawn = (d, t) => {
      const a = Math.random() * TAU
      snap(d, w * (0.15 + Math.random() * 0.7), h * (0.15 + Math.random() * 0.7), a)
      d.heading = a
      d.hp = MAX_HP
      d.dead = false
      d.alpha = 0
      d.invulnUntil = t + 2500
      d.lastHurt = -99999
      d.cd = {}
      d.gcd = t + 1500
      clearStatus(d)
      pickWaypoint(d, t)
    }

    // spawn each dragon at a random spot, facing a random way
    const now = performance.now()
    dragons.forEach((d) => {
      const a = Math.random() * TAU
      snap(d, w * (0.15 + Math.random() * 0.7), h * (0.15 + Math.random() * 0.7), a)
      d.heading = a
      d.gcd = now + 1500
      pickWaypoint(d, now)
    })

    // --- damage ---
    const hurt = (d, amount, kind, t) => {
      if (d.dead || t < d.invulnUntil) return
      let dmg = amount
      if (t < d.frozenUntil) dmg *= 1.5 // frozen targets shatter
      if (d.shieldHp > 0) {
        const absorbed = Math.min(d.shieldHp, dmg)
        d.shieldHp -= absorbed
        dmg -= absorbed
        if (d.shieldHp <= 0) {
          d.shieldUntil = 0
          ring(d.pts[0].x, d.pts[0].y, 50 * scale, '170,225,255')
        }
        if (dmg <= 0) return
      }
      d.hp -= dmg
      d.lastHurt = t
      if (kind === 'fire' || kind === 'blast') d.burnUntil = t + 3000
      else if (kind === 'poison') d.poisonUntil = t + 5000
      else if (kind === 'bite') d.bleedUntil = t + 4000
      else if (kind === 'frost') {
        if (t < d.frostUntil && t > d.frozenImmuneUntil) {
          d.frozenUntil = t + 1200
          d.frozenImmuneUntil = t + 4500
          d.frostUntil = 0
        } else {
          d.frostUntil = t + 3000
        }
      } else if (kind === 'shock' && t > d.shockImmuneUntil) {
        d.shockUntil = t + 700
        d.shockImmuneUntil = t + 2500
      }
    }

    const kill = (d, t) => {
      d.dead = true
      d.respawnAt = t + 4000
      for (let k = 0; k < d.n; k += 2) {
        const p = d.pts[k]
        for (let j = 0; j < 3; j += 1) {
          spark(p.x, p.y, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5 - 1, 0.9, fireColor())
        }
      }
    }

    // push a whole dragon away from a point (explosions, novas)
    const shove = (o, cx, cy, dist) => {
      const head = o.pts[0]
      let dx = head.x - cx
      let dy = head.y - cy
      const l = Math.hypot(dx, dy) || 1
      dx /= l
      dy /= l
      o.pts.forEach((p) => {
        p.x += dx * dist
        p.y += dy * dist
      })
    }

    const explode = (x, y, owner, t) => {
      const R = 95 * scale
      ring(x, y, R, '255,150,60')
      for (let i = 0; i < 40; i += 1) {
        const a = Math.random() * TAU
        const sp = 1 + Math.random() * 5
        spark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.9, fireColor())
      }
      dragons.forEach((o) => {
        if (o === owner || o.dead) return
        const dist = minDist(o, x, y)
        if (dist < R) {
          hurt(o, 16 * (1 - (dist / R) * 0.5), 'blast', t)
          shove(o, x, y, 36 * scale * (1 - dist / R))
        }
      })
    }

    // damage over time, status particles, slow regeneration
    const tickStatus = (d, t, dt) => {
      const burning = t < d.burnUntil
      const poisoned = t < d.poisonUntil
      const bleeding = t < d.bleedUntil
      const chilled = t < d.frostUntil
      const stunned = t < d.shockUntil
      const frozen = t < d.frozenUntil
      if (burning) d.hp -= 4 * dt
      if (poisoned) d.hp -= 2.5 * dt
      if (bleeding) d.hp -= 3 * dt
      if (t < d.regenUntil) d.hp = Math.min(MAX_HP, d.hp + 10 * dt)
      else if (!burning && !poisoned && !bleeding && t - d.lastHurt > 5000 && d.hp < MAX_HP) d.hp = Math.min(MAX_HP, d.hp + 2 * dt)
      if (d.shieldHp > 0 && t > d.shieldUntil) d.shieldHp = 0

      const p = d.pts[Math.floor(Math.random() * d.n)]
      if (burning && Math.random() < 0.4) spark(p.x, p.y, (Math.random() - 0.5) * 1.2, -0.4 - Math.random() * 1.2, 0.6, fireColor())
      if (poisoned && Math.random() < 0.25) spark(p.x, p.y, (Math.random() - 0.5) * 0.6, -0.3, 0.7, KIND_COLORS.poison[0])
      if (bleeding && Math.random() < 0.35) spark(p.x, p.y, (Math.random() - 0.5) * 0.6, 1.4, 0.6, BLOOD)
      if (chilled && Math.random() < 0.2) spark(p.x, p.y, (Math.random() - 0.5) * 0.5, 0.2, 0.7, KIND_COLORS.frost[0])
      if (frozen && Math.random() < 0.3) spark(p.x, p.y, (Math.random() - 0.5) * 0.8, 0.4, 0.8, 'rgb(235,250,255)')
      if (stunned && Math.random() < 0.6) spark(p.x, p.y, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 0.35, KIND_COLORS.shock[0])
      if (t < d.regenUntil && Math.random() < 0.4) spark(p.x, p.y, (Math.random() - 0.5) * 0.6, -0.8, 0.8, 'rgb(150,255,190)')
      if (t < d.dashUntil) spark(d.pts[0].x, d.pts[0].y, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.5, KIND_COLORS.shock[0])
    }

    const breathe = (d, a, t) => {
      const fight = settingsRef.current.fighting
      const kind = fight && Math.random() < 0.4 ? d.cfg.element : 'fire'
      const head = d.pts[0]
      for (let i = 0; i < 28; i += 1) {
        const speed = 2 + Math.random() * 5
        const dir = a + (Math.random() - 0.5) * 0.7
        const col = kind === 'fire' ? fireColor() : KIND_COLORS[kind][Math.random() > 0.5 ? 0 : 1]
        spark(
          head.x + Math.cos(a) * 16 * scale,
          head.y + Math.sin(a) * 16 * scale,
          Math.cos(dir) * speed,
          Math.sin(dir) * speed,
          1,
          col,
          fight ? d : null,
          kind,
        )
      }
      d.cooldown = t + 1200 + Math.random() * 900
      d.mouthUntil = t + 550
    }

    // in a fight, breathe at the nearest rival that is in range and roughly in front
    const autoAttack = (d, t) => {
      if (t < d.cooldown || immobile(d, t)) return
      const foe = nearestFoe(d)
      if (!foe || foe.dist > 140 * scale || facing(d, foe.o) > 0.9) return
      breathe(d, Math.atan2(foe.o.pts[0].y - d.pts[0].y, foe.o.pts[0].x - d.pts[0].x), t)
    }

    // contact bite: head touching a rival's body, then hit and run
    const biteCheck = (d, t) => {
      if (t < d.biteCd || immobile(d, t)) return
      const head = d.pts[0]
      for (let di = 0; di < dragons.length; di += 1) {
        const o = dragons[di]
        if (o === d || o.dead || t < o.invulnUntil) continue
        for (let k = 0; k < o.n; k += 1) {
          if (Math.hypot(o.pts[k].x - head.x, o.pts[k].y - head.y) < widthAt(k, o.n) + 9 * scale) {
            hurt(o, 6, 'bite', t)
            d.biteCd = t + 1000
            d.fleeUntil = t + 1500 + Math.random() * 1000
            pickWaypoint(d, t)
            for (let j = 0; j < 8; j += 1) spark(o.pts[k].x, o.pts[k].y, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 0.6, BLOOD)
            return
          }
        }
      }
    }

    // --- skills ---
    const jag = (x1, y1, x2, y2) => {
      const out = [[x1, y1]]
      const steps = 8
      const nx = -(y2 - y1)
      const ny = x2 - x1
      const l = Math.hypot(nx, ny) || 1
      for (let i = 1; i < steps; i += 1) {
        const f = i / steps
        const off = (Math.random() - 0.5) * 22 * scale
        out.push([x1 + (x2 - x1) * f + (nx / l) * off, y1 + (y2 - y1) * f + (ny / l) * off])
      }
      out.push([x2, y2])
      return out
    }

    const zap = (d, t) => {
      const head = d.pts[0]
      let first = null
      let best = 340 * scale
      dragons.forEach((o) => {
        if (o === d || o.dead) return
        const dist = Math.hypot(o.pts[0].x - head.x, o.pts[0].y - head.y)
        if (dist < best) {
          best = dist
          first = o
        }
      })
      if (!first) return false
      const strike = (from, o, dmg) => {
        const p = o.pts[Math.min(2, o.n - 1)]
        bolts.push({ pts: jag(from.x, from.y, p.x, p.y), life: 1 })
        hurt(o, dmg, 'shock', t)
        for (let j = 0; j < 6; j += 1) spark(p.x, p.y, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 0.4, KIND_COLORS.shock[0])
      }
      strike(head, first, 12)
      let second = null
      let best2 = 220 * scale
      dragons.forEach((o) => {
        if (o === d || o === first || o.dead) return
        const dist = Math.hypot(o.pts[0].x - first.pts[0].x, o.pts[0].y - first.pts[0].y)
        if (dist < best2) {
          best2 = dist
          second = o
        }
      })
      if (second) strike(first.pts[0], second, 6)
      return true
    }

    const cast = (d, name, t, foe) => {
      const head = d.pts[0]
      let ok = true
      if (name === 'fireball') {
        d.mouthUntil = t + 450
        const a = foe ? Math.atan2(foe.o.pts[0].y - head.y, foe.o.pts[0].x - head.x) : headAngle(d)
        const sp = 5.5 * scale
        balls.push({
          x: head.x + Math.cos(a) * 20 * scale,
          y: head.y + Math.sin(a) * 20 * scale,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          until: t + 2200,
          owner: d,
          target: foe ? foe.o : null,
        })
      } else if (name === 'cloud') {
        const ha = headAngle(d)
        const p = foe
          ? foe.o.pts[Math.min(3, foe.o.n - 1)]
          : { x: head.x + Math.cos(ha) * 120 * scale, y: head.y + Math.sin(ha) * 120 * scale }
        clouds.push({ x: p.x, y: p.y, r: 75 * scale, born: t, until: t + 5500, owner: d })
      } else if (name === 'regrowth') {
        d.regenUntil = t + 3000
        d.burnUntil = 0
        d.poisonUntil = 0
        d.bleedUntil = 0
        ring(head.x, head.y, 70 * scale, '150,255,190')
      } else if (name === 'nova') {
        ring(head.x, head.y, 130 * scale, '170,225,255')
        dragons.forEach((o) => {
          if (o === d || o.dead) return
          if (minDist(o, head.x, head.y) < 130 * scale) {
            hurt(o, 6, 'frost', t)
            shove(o, head.x, head.y, 24 * scale)
          }
        })
      } else if (name === 'shield') {
        d.shieldHp = 30
        d.shieldUntil = t + 5000
        ring(head.x, head.y, 60 * scale, '170,225,255')
      } else if (name === 'bolt') {
        ok = zap(d, t)
      } else if (name === 'surge') {
        d.dashUntil = t + 700
      }
      if (!ok) return false
      d.cd[name] = t + SKILLS[name].cd * (0.85 + Math.random() * 0.3)
      d.gcd = t + 600
      popup(d, SKILLS[name].label, `rgb(${d.cfg.accent})`)
      return true
    }

    const shouldCast = (d, name, t, foe) => {
      const dist = foe ? foe.dist : Infinity
      switch (name) {
        case 'fireball':
          return !!foe && dist > 110 * scale && dist < 380 * scale && facing(d, foe.o) < 0.5
        case 'cloud':
          return !!foe && dist < 280 * scale
        case 'regrowth':
          return d.hp < 55 || ((t < d.burnUntil || t < d.poisonUntil || t < d.bleedUntil) && d.hp < 80)
        case 'nova':
          return !!foe && dist < 115 * scale
        case 'shield':
          return d.shieldHp <= 0 && !!foe && (dist < 260 * scale || t - d.lastHurt < 1500)
        case 'bolt':
          return !!foe && dist < 340 * scale
        case 'surge':
          return !!foe && ((d.hp < 30 && dist < 220 * scale) || (d.hp >= 30 && dist > 170 * scale && dist < 420 * scale))
        default:
          return false
      }
    }

    const castSkills = (d, t) => {
      if (t < d.gcd || immobile(d, t)) return
      const foe = nearestFoe(d)
      for (let i = 0; i < d.cfg.skills.length; i += 1) {
        const name = d.cfg.skills[i]
        if ((d.cd[name] || 0) > t) continue
        if (shouldCast(d, name, t, foe) && cast(d, name, t, foe)) return
      }
    }

    const resetAll = (t) => {
      dragons.forEach((d) => {
        const wasDead = d.dead
        d.hp = MAX_HP
        d.lastHurt = -99999
        d.cd = {}
        clearStatus(d)
        if (wasDead) respawn(d, t)
      })
      balls.length = 0
      clouds.length = 0
      rings.length = 0
      bolts.length = 0
      labels.length = 0
    }

    // used by the panel buttons and the 1 to 3 keys
    apiRef.current = {
      cast: (idx) => {
        const S = settingsRef.current
        if (!S.fighting) return
        const d = dragons.find((x) => x.cfg.id === S.follower)
        const t = performance.now()
        if (!d || d.dead || immobile(d, t)) return
        const name = d.cfg.skills[idx]
        if (!name || (d.cd[name] || 0) > t) return
        cast(d, name, t, nearestFoe(d))
      },
      cooldowns: (id) => {
        const d = dragons.find((x) => x.cfg.id === id)
        if (!d) return [0, 0, 0]
        const t = performance.now()
        return d.cfg.skills.map((n) => Math.max(0, Math.ceil(((d.cd[n] || 0) - t) / 1000)))
      },
    }

    const movePointer = (x, y, type) => {
      pointer.started = true
      pointer.inside = true
      pointer.x = x
      pointer.y = y
      pointer.type = type
      pointer.last = performance.now()
    }

    const onPointerMove = (e) => movePointer(e.clientX, e.clientY, e.pointerType || 'mouse')
    const onPointerDown = (e) => {
      if (e.target instanceof Element && e.target.closest('[data-dragon-controls]')) return
      if (settingsRef.current.hidden) return
      movePointer(e.clientX, e.clientY, e.pointerType || 'mouse')
      const alive = dragons.filter((x) => !x.dead)
      let d = alive.find((x) => x.cfg.id === settingsRef.current.follower)
      if (!d && alive.length) {
        d = alive.reduce((best, x) => {
          const dist = Math.hypot(x.pts[0].x - e.clientX, x.pts[0].y - e.clientY)
          return dist < best.dist ? { d: x, dist } : best
        }, { d: alive[0], dist: Infinity }).d
      }
      const t = performance.now()
      if (d && !immobile(d, t)) breathe(d, headAngle(d), t)
    }
    const onTouch = (e) => {
      const t = e.touches[0]
      if (t) movePointer(t.clientX, t.clientY, 'touch')
    }
    const onLeave = () => {
      pointer.inside = false
    }
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target
      if (el instanceof Element && el.closest('input, textarea, select, [contenteditable="true"]')) return
      if (settingsRef.current.hidden) return
      const idx = ['1', '2', '3'].indexOf(e.key)
      if (idx >= 0) apiRef.current.cast(idx)
    }

    // who this dragon is after: the nearest living rival in a fight, otherwise the next in the circle
    const findPrey = (d, i, fighting) => {
      if (fighting) {
        const foe = nearestFoe(d)
        return foe ? foe.o : null
      }
      for (let k = 1; k < dragons.length; k += 1) {
        const o = dragons[(i + k) % dragons.length]
        if (!o.dead) return o
      }
      return null
    }

    const roamStep = (d, i, t, S) => {
      if (immobile(d, t)) return
      const head = d.pts[0]
      const slow = t < d.frostUntil ? 0.5 : 1
      const dash = t < d.dashUntil
      const baseSpeed = d.cfg.speed * scale * slow * (dash ? 2.2 : 1)
      const baseTurn = dash ? 0.09 : 0.045
      const chaseTurn = dash ? 0.1 : 0.07
      const wounded = S.fighting && d.hp < 30
      const hunting = (S.playing || S.fighting) && !wounded

      let speed = baseSpeed
      let turn = baseTurn
      let tx = d.tx
      let ty = d.ty
      let chasing = false

      if (hunting && t > d.fleeUntil) {
        const prey = findPrey(d, i, S.fighting)
        if (prey) {
          tx = prey.pts[0].x
          ty = prey.pts[0].y
          speed = baseSpeed * 1.25
          turn = chaseTurn
          chasing = true
          // tag: peel off after a catch. In a fight the bite does that instead.
          if (!S.fighting && Math.hypot(tx - head.x, ty - head.y) < 90 * scale) {
            breathe(d, headAngle(d), t)
            d.fleeUntil = t + 2200 + Math.random() * 1500
            pickWaypoint(d, t)
            chasing = false
          }
        }
      }

      if (!chasing) {
        if (Math.hypot(d.tx - head.x, d.ty - head.y) < 60 * scale || t > d.next) pickWaypoint(d, t)
        tx = d.tx
        ty = d.ty
        speed = baseSpeed
        turn = baseTurn
      }

      const want = Math.atan2(ty - head.y, tx - head.x)
      d.heading += Math.max(-turn, Math.min(turn, angleDiff(want, d.heading)))
      head.x += Math.cos(d.heading) * speed
      head.y += Math.sin(d.heading) * speed
      if (Math.random() < 0.003) breathe(d, headAngle(d), t)
    }

    const simulate = (d, i, t, leads, S, touch, idle) => {
      const head = d.pts[0]
      const prevX = head.x
      const prevY = head.y
      const stunned = t < d.shockUntil
      const stuck = immobile(d, t)

      if (leads) {
        // head eases toward the pointer; coils around it when a mouse goes idle
        if (!stuck) {
          const slow = t < d.frostUntil ? 0.5 : 1
          const ease = Math.min(1, 0.2 * slow * (t < d.dashUntil ? 1.8 : 1))
          let tx = pointer.x
          let ty = pointer.y
          if (!touch && idle > 1500) {
            d.orbit += 0.045 * slow
            tx += Math.cos(d.orbit) * 70 * scale
            ty += Math.sin(d.orbit * 1.4) * 42 * scale
          }
          head.x += (tx - head.x) * ease
          head.y += (ty - head.y) * ease
        }
        d.heading = headAngle(d)
      } else {
        roamStep(d, i, t, S)
      }

      // each segment keeps its distance from the one in front
      const len = BASE_LEN * scale
      for (let k = 1; k < d.n; k += 1) {
        const a = d.pts[k - 1]
        const b = d.pts[k]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.hypot(dx, dy) || 0.0001
        b.x = a.x + (dx / dist) * len
        b.y = a.y + (dy / dist) * len
      }
      if (Math.hypot(head.x - prevX, head.y - prevY) > 12 && Math.random() < 0.5) {
        spark(head.x, head.y, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5, 0.7, fireColor())
      }

      // per-segment heading + a gentle swimming wobble (twitches while stunned)
      for (let k = 0; k < d.n; k += 1) {
        const a = d.pts[Math.max(k - 1, 0)]
        const b = d.pts[Math.min(k + 1, d.n - 1)]
        d.ang[k] = Math.atan2(a.y - b.y, a.x - b.x)
        const wob = Math.sin(t * 0.006 - k * 0.45 + d.phase) * 2.4 * scale * Math.min(1, k / 4)
        const jx = stunned ? (Math.random() - 0.5) * 5 * scale : 0
        const jy = stunned ? (Math.random() - 0.5) * 5 * scale : 0
        d.dp[k].x = d.pts[k].x - Math.sin(d.ang[k]) * wob + jx
        d.dp[k].y = d.pts[k].y + Math.cos(d.ang[k]) * wob + jy
      }
    }

    // ================= rendering =================
    // Each dragon is painted onto an offscreen layer, then stamped onto the page three
    // times from that layer: a soft dark drop shadow (so it reads as flying *above* the
    // page), a faint elemental glow, then the dragon itself. Light comes from the top-left.
    const toPath = (path, arr, move) => {
      if (move) path.moveTo(arr[0][0], arr[0][1])
      else path.lineTo(arr[0][0], arr[0][1])
      for (let i = 1; i < arr.length - 1; i += 1) {
        path.quadraticCurveTo(arr[i][0], arr[i][1], (arr[i][0] + arr[i + 1][0]) / 2, (arr[i][1] + arr[i + 1][1]) / 2)
      }
      const last = arr[arr.length - 1]
      path.lineTo(last[0], last[1])
    }
    // unit vectors for segment k: forward along the body, and sideways (side = ±1)
    const fwd = (d, k) => [Math.cos(d.ang[k]), Math.sin(d.ang[k])]
    const side = (d, k, s) => [-Math.sin(d.ang[k]) * s, Math.cos(d.ang[k]) * s]

    // flight dynamics for the wings: flap hard when fast, glide with wings spread when cruising
    const updateFlight = (d, t) => {
      const dt = Math.min(0.05, (t - (d.lastDraw || t)) / 1000)
      d.lastDraw = t
      const hx = d.dp[0].x
      const hy = d.dp[0].y
      const v = d.lastHx == null || dt === 0 ? 0 : Math.hypot(hx - d.lastHx, hy - d.lastHy) / (dt * 60)
      d.lastHx = hx
      d.lastHy = hy
      d.spd = (d.spd || 0) + (Math.min(v, 14) - (d.spd || 0)) * 0.08
      const target = d.spd > 2.4 ? 1 : 0.22
      d.flapAmp = (d.flapAmp == null ? 1 : d.flapAmp) + (target - (d.flapAmp == null ? 1 : d.flapAmp)) * 0.04
      d.flap = (d.flap || d.phase) + dt * (4.5 + Math.min(1, d.spd / 7) * 8)
    }

    const wingGeom = (d, s) => {
      const L = 54 * scale
      const i = 5
      const p = d.dp[i]
      const [fx, fy] = fwd(d, i)
      const [lx, ly] = side(d, i, s)
      const lift = Math.sin(d.flap) * d.flapAmp // +1 raised, -1 lowered
      // seen from above, a raised or lowered wing is foreshortened; level = full span
      const span = 1 - 0.58 * Math.abs(lift)
      const sweep = 0.32 * lift // fingers fold back on the upstroke
      const W = (f, l) => [p.x + fx * f + lx * l, p.y + fy * f + ly * l]
      const base = widthAt(i, d.n) * 0.55
      const S = W(2 * scale, base)
      const E = W(-0.2 * L, base + 0.3 * L * span)
      const R = W(0.12 * L, base + 0.6 * L * span)
      const lens = [0.48, 0.62, 0.56, 0.44]
      const angs = [-0.18, 0.42, 0.98, 1.48]
      const tips = lens.map((len, k) => {
        const th = angs[k] + sweep * (0.4 + k * 0.35)
        return [R[0] + (-Math.sin(th) * fx + Math.cos(th) * span * lx) * len * L, R[1] + (-Math.sin(th) * fy + Math.cos(th) * span * ly) * len * L]
      })
      const q = d.dp[Math.min(10, d.n - 1)]
      const [bx, by] = side(d, Math.min(10, d.n - 1), s)
      const bw = widthAt(Math.min(10, d.n - 1), d.n) * 0.7
      const B = [q.x + bx * bw, q.y + by * bw]

      const membrane = new Path2D()
      membrane.moveTo(S[0], S[1])
      membrane.quadraticCurveTo(E[0], E[1], R[0], R[1])
      membrane.lineTo(tips[0][0], tips[0][1])
      for (let k = 1; k < tips.length; k += 1) {
        // scalloped trailing edge: each panel sags in toward the wrist
        const mx = (tips[k - 1][0] + tips[k][0]) / 2
        const my = (tips[k - 1][1] + tips[k][1]) / 2
        membrane.quadraticCurveTo(mx + (R[0] - mx) * 0.28, my + (R[1] - my) * 0.28, tips[k][0], tips[k][1])
      }
      const last = tips[tips.length - 1]
      const mx = (last[0] + B[0]) / 2
      const my = (last[1] + B[1]) / 2
      membrane.quadraticCurveTo(mx + (p.x - mx) * 0.3, my + (p.y - my) * 0.3, B[0], B[1])
      membrane.closePath()
      return { S, E, R, tips, membrane, lift, L }
    }

    const drawWing = (g, d, wg) => {
      const { accent, deep, dark, pale, rim } = d.cfg
      const { S, E, R, tips, membrane, lift, L } = wg
      // membrane: denser near the arm, translucent at the edge; a raised wing catches the light
      const lit = 0.5 + lift * 0.5
      const grad = g.createRadialGradient(R[0], R[1], 0, R[0], R[1], L * 0.95)
      grad.addColorStop(0, `rgba(${deep},${0.9})`)
      grad.addColorStop(0.5, `rgba(${accent},${0.42 + lit * 0.18})`)
      grad.addColorStop(1, `rgba(${accent},${0.14 + lit * 0.1})`)
      g.fillStyle = grad
      g.fill(membrane)
      g.strokeStyle = `rgba(${rim},0.35)`
      g.lineWidth = 0.8
      g.stroke(membrane)
      // finger bones: dark core with a highlight, tapering toward the tips
      g.lineCap = 'round'
      tips.forEach((tp, k) => {
        g.strokeStyle = `rgba(${dark},0.9)`
        g.lineWidth = (2 - k * 0.25) * scale
        g.beginPath()
        g.moveTo(R[0], R[1])
        g.lineTo(tp[0], tp[1])
        g.stroke()
        g.strokeStyle = `rgba(${pale},0.45)`
        g.lineWidth = 0.6 * scale
        g.stroke()
      })
      // arm (shoulder → elbow → wrist)
      g.strokeStyle = `rgba(${dark},0.95)`
      g.lineWidth = 3.6 * scale
      g.beginPath()
      g.moveTo(S[0], S[1])
      g.quadraticCurveTo(E[0], E[1], R[0], R[1])
      g.stroke()
      g.strokeStyle = `rgba(${pale},0.55)`
      g.lineWidth = 1.2 * scale
      g.stroke()
      // wrist claw
      g.fillStyle = `rgba(${rim},0.95)`
      g.beginPath()
      g.arc(R[0], R[1], 1.8 * scale, 0, TAU)
      g.fill()
    }

    const drawLegs = (g, d, t) => {
      const { dark, accent, pale } = d.cfg
      ;[4, Math.round(d.n * 0.4)].forEach((k, li) => {
        const [fx, fy] = fwd(d, k)
        ;[-1, 1].forEach((s) => {
          const [lx, ly] = side(d, k, s)
          const ww = widthAt(k, d.n)
          // legs tuck back in flight and paddle a little
          const pad = Math.sin(t * 0.007 + k + s * 1.3) * 0.35
          const hip = [d.dp[k].x + lx * ww * 0.7, d.dp[k].y + ly * ww * 0.7]
          const knee = [hip[0] + lx * 6 * scale - fx * (2 + pad * 3) * scale, hip[1] + ly * 6 * scale - fy * (2 + pad * 3) * scale]
          const foot = [knee[0] - fx * 8 * scale + lx * 1.5 * scale, knee[1] - fy * 8 * scale + ly * 1.5 * scale]
          g.lineCap = 'round'
          g.lineJoin = 'round'
          g.strokeStyle = `rgba(${dark},0.95)`
          g.lineWidth = (li ? 3.4 : 3) * scale
          g.beginPath()
          g.moveTo(hip[0], hip[1])
          g.lineTo(knee[0], knee[1])
          g.lineTo(foot[0], foot[1])
          g.stroke()
          g.strokeStyle = `rgba(${accent},0.9)`
          g.lineWidth = (li ? 1.8 : 1.6) * scale
          g.stroke()
          // three claws
          g.strokeStyle = `rgba(${pale},0.9)`
          g.lineWidth = 0.8 * scale
          for (let c = -1; c <= 1; c += 1) {
            g.beginPath()
            g.moveTo(foot[0], foot[1])
            g.lineTo(foot[0] - fx * 3 * scale + lx * c * 1.6 * scale, foot[1] - fy * 3 * scale + ly * c * 1.6 * scale)
            g.stroke()
          }
        })
      })
    }

    const bodyPath = (d) => {
      const left = []
      const right = []
      for (let i = 0; i < d.n; i += 1) {
        const nx = -Math.sin(d.ang[i])
        const ny = Math.cos(d.ang[i])
        const ww = widthAt(i, d.n)
        left.push([d.dp[i].x + nx * ww, d.dp[i].y + ny * ww])
        right.push([d.dp[i].x - nx * ww, d.dp[i].y - ny * ww])
      }
      const path = new Path2D()
      toPath(path, left, true)
      toPath(path, right.slice().reverse(), false)
      path.closePath()
      return path
    }

    const drawBody = (g, d, body, t) => {
      const { accent, deep, dark, pale, rim } = d.cfg
      const { dp, ang, n } = d
      const grad = g.createLinearGradient(dp[0].x, dp[0].y, dp[n - 1].x, dp[n - 1].y)
      grad.addColorStop(0, `rgba(${accent},1)`)
      grad.addColorStop(0.55, `rgba(${deep},0.95)`)
      grad.addColorStop(1, `rgba(${dark},0.85)`)
      g.fillStyle = grad
      g.fill(body)

      g.save()
      g.clip(body)
      // inner shadow along the flanks: makes the body read as round, not flat
      g.strokeStyle = `rgba(${dark},0.6)`
      g.lineWidth = 7 * scale
      g.stroke(body)
      // scales: staggered rows of small arcs opening toward the tail
      g.strokeStyle = `rgba(${dark},0.38)`
      g.lineWidth = 0.75
      for (let k = 2; k < n - 2; k += 1) {
        const ww = widthAt(k, n)
        const r = ww * 0.36
        const off = k % 2 ? 0.5 : 0
        for (let j = -1.5; j <= 1.5; j += 1) {
          const lat = (j + off) * ww * 0.55
          if (Math.abs(lat) > ww * 0.95) continue
          const cx = dp[k].x - Math.sin(ang[k]) * lat
          const cy = dp[k].y + Math.cos(ang[k]) * lat
          g.beginPath()
          g.arc(cx, cy, r, ang[k] + Math.PI - 1.15, ang[k] + Math.PI + 1.15)
          g.stroke()
        }
      }
      // spine highlight: a broad soft sheen and a crisp ridge, tapering with the body
      g.lineCap = 'round'
      for (let k = 0; k < n - 1; k += 1) {
        const ww = widthAt(k, n)
        g.strokeStyle = `rgba(${pale},0.2)`
        g.lineWidth = ww * 0.9
        g.beginPath()
        g.moveTo(dp[k].x - 1.2 * scale, dp[k].y - 1.2 * scale)
        g.lineTo(dp[k + 1].x - 1.2 * scale, dp[k + 1].y - 1.2 * scale)
        g.stroke()
      }
      g.restore()

      // status tints over the body
      const tint = (col) => {
        g.fillStyle = col
        g.fill(body)
      }
      if (t < d.burnUntil) tint('rgba(255,120,40,0.32)')
      if (t < d.poisonUntil) tint('rgba(130,255,70,0.28)')
      if (t < d.frostUntil) tint('rgba(170,225,255,0.4)')
      if (t < d.frozenUntil) tint('rgba(215,245,255,0.6)')
      if (t < d.shockUntil) tint(`rgba(255,240,90,${0.25 + Math.random() * 0.4})`)
      if (t < d.regenUntil) tint('rgba(150,255,190,0.25)')

      g.strokeStyle = `rgba(${rim},0.45)`
      g.lineWidth = 0.8
      g.stroke(body)
      if (d.shieldHp > 0) {
        g.save()
        g.strokeStyle = 'rgba(170,225,255,0.85)'
        g.lineWidth = 3
        g.shadowColor = 'rgba(170,225,255,0.9)'
        g.shadowBlur = 10
        g.stroke(body)
        g.restore()
      }

      // dorsal spines down the back, alternating heights, shrinking toward the tail
      for (let k = 1; k < n - 3; k += 1) {
        const ww = widthAt(k, n)
        const sz = ww * (k % 2 ? 0.5 : 0.75)
        const [fx, fy] = fwd(d, k)
        const nx = -fy
        const ny = fx
        const x = dp[k].x
        const y = dp[k].y
        g.beginPath()
        g.moveTo(x + fx * sz * 0.5, y + fy * sz * 0.5)
        g.lineTo(x + nx * sz * 0.38, y + ny * sz * 0.38)
        g.lineTo(x - fx * sz * 1.5, y - fy * sz * 1.5)
        g.lineTo(x - nx * sz * 0.38, y - ny * sz * 0.38)
        g.closePath()
        g.fillStyle = `rgba(${pale},0.92)`
        g.fill()
        g.strokeStyle = `rgba(${dark},0.6)`
        g.lineWidth = 0.6
        g.stroke()
      }

      // spade at the tip of the tail
      const tp = dp[n - 1]
      const [fx, fy] = fwd(d, n - 1)
      const nx = -fy
      const ny = fx
      const Ls = 15 * scale
      const Ws = 7 * scale
      g.beginPath()
      g.moveTo(tp.x + fx * 2 * scale, tp.y + fy * 2 * scale)
      g.quadraticCurveTo(tp.x + nx * Ws - fx * Ls * 0.2, tp.y + ny * Ws - fy * Ls * 0.2, tp.x - fx * Ls, tp.y - fy * Ls)
      g.quadraticCurveTo(tp.x - nx * Ws - fx * Ls * 0.2, tp.y - ny * Ws - fy * Ls * 0.2, tp.x + fx * 2 * scale, tp.y + fy * 2 * scale)
      g.fillStyle = `rgba(${accent},0.95)`
      g.fill()
      g.strokeStyle = `rgba(${rim},0.7)`
      g.lineWidth = 0.8
      g.stroke()
    }

    const drawHead = (g, d, t) => {
      const { accent, deep, pale, rim, dark } = d.cfg
      const open = Math.max(0, Math.min(1, ((d.mouthUntil || 0) - t) / 250))
      g.save()
      g.translate(d.dp[0].x, d.dp[0].y)
      g.rotate(d.ang[0])
      g.scale(scale * 1.38, scale * 1.38)
      g.lineJoin = 'round'
      g.lineCap = 'round'

      // whiskers trailing from the snout, rippling as it flies
      g.strokeStyle = `rgba(${pale},0.7)`
      g.lineWidth = 0.7
      ;[-1, 1].forEach((s) => {
        g.beginPath()
        g.moveTo(19, s * 2.2)
        for (let j = 1; j <= 9; j += 1) {
          g.lineTo(19 - j * 4.4, s * (3 + j * 1.25 + Math.sin(t * 0.006 - j * 0.65 + d.phase) * j * 0.45))
        }
        g.stroke()
      })

      // swept-back horns with ridges
      ;[-1, 1].forEach((s) => {
        const hg = g.createLinearGradient(0, s * 4, -22, s * 13)
        hg.addColorStop(0, `rgba(${pale},1)`)
        hg.addColorStop(1, `rgba(${rim},0.85)`)
        g.fillStyle = hg
        g.beginPath()
        g.moveTo(1, s * 3.6)
        g.quadraticCurveTo(-9, s * 5.5, -23, s * 13.5)
        g.quadraticCurveTo(-12, s * 8.4, -3, s * 7.6)
        g.closePath()
        g.fill()
        g.strokeStyle = `rgba(${dark},0.45)`
        g.lineWidth = 0.5
        for (let r = 1; r <= 4; r += 1) {
          const x = -3 - r * 4
          g.beginPath()
          g.moveTo(x, s * (5 + r * 1.3))
          g.lineTo(x - 1.2, s * (6.6 + r * 1.5))
          g.stroke()
        }
        // cheek frill
        g.fillStyle = `rgba(${accent},0.75)`
        g.beginPath()
        g.moveTo(-3, s * 6.2)
        g.lineTo(-12, s * 12)
        g.lineTo(-9, s * 8.2)
        g.lineTo(-16, s * 9.6)
        g.lineTo(-7, s * 5.6)
        g.closePath()
        g.fill()
      })

      // skull
      const skull = new Path2D()
      skull.moveTo(-8, -6.5)
      skull.bezierCurveTo(-2, -9.2, 6, -8.6, 12, -5.4)
      skull.bezierCurveTo(16, -4, 20, -2.7, 23.5, -1.7)
      skull.quadraticCurveTo(26, 0, 23.5, 1.7)
      skull.bezierCurveTo(20, 2.7, 16, 4, 12, 5.4)
      skull.bezierCurveTo(6, 8.6, -2, 9.2, -8, 6.5)
      skull.quadraticCurveTo(-11, 0, -8, -6.5)
      skull.closePath()
      const sg = g.createLinearGradient(0, -9, 0, 9)
      sg.addColorStop(0, `rgba(${pale},1)`)
      sg.addColorStop(0.35, `rgba(${accent},1)`)
      sg.addColorStop(1, `rgba(${deep},1)`)
      g.fillStyle = sg
      g.fill(skull)
      g.strokeStyle = `rgba(${dark},0.7)`
      g.lineWidth = 0.7
      g.stroke(skull)

      // brow ridges and snout ridge
      g.strokeStyle = `rgba(${dark},0.55)`
      g.lineWidth = 0.9
      ;[-1, 1].forEach((s) => {
        g.beginPath()
        g.moveTo(2, s * 5.2)
        g.quadraticCurveTo(7, s * 6.6, 11, s * 4.4)
        g.stroke()
      })
      g.beginPath()
      g.moveTo(12, 0)
      g.lineTo(22, 0)
      g.strokeStyle = `rgba(${dark},0.3)`
      g.stroke()

      // open jaws: a dark wedge with fire glowing inside
      if (open > 0.01) {
        const fg = g.createRadialGradient(24, 0, 0, 24, 0, 9)
        fg.addColorStop(0, `rgba(255,240,200,${open})`)
        fg.addColorStop(0.4, `rgba(255,150,50,${0.8 * open})`)
        fg.addColorStop(1, 'rgba(255,90,30,0)')
        g.fillStyle = `rgba(20,4,0,${0.9 * open})`
        g.beginPath()
        g.moveTo(9, 0)
        g.lineTo(26, -3.4 * open)
        g.lineTo(26, 3.4 * open)
        g.closePath()
        g.fill()
        g.fillStyle = fg
        g.beginPath()
        g.arc(24, 0, 9, 0, TAU)
        g.fill()
      }

      // nostrils
      g.fillStyle = `rgba(${dark},0.85)`
      ;[-1, 1].forEach((s) => {
        g.beginPath()
        g.ellipse(21.2, s * 1.4, 1.1, 0.55, s * 0.4, 0, TAU)
        g.fill()
      })

      // glowing eyes with slit pupils
      ;[-1, 1].forEach((s) => {
        g.save()
        g.translate(7.5, s * 4.4)
        g.rotate(s * 0.25)
        const eg = g.createRadialGradient(0, 0, 0, 0, 0, 2.8)
        eg.addColorStop(0, '#fff6c4')
        eg.addColorStop(0.45, '#ffc247')
        eg.addColorStop(1, '#ff6a00')
        g.shadowColor = 'rgba(255,170,60,0.9)'
        g.shadowBlur = 6
        g.fillStyle = eg
        g.beginPath()
        g.ellipse(0, 0, 2.8, 1.5, 0, 0, TAU)
        g.fill()
        g.shadowBlur = 0
        g.fillStyle = '#1a0600'
        g.beginPath()
        g.ellipse(0.3, 0, 0.45, 1.25, 0, 0, TAU)
        g.fill()
        g.fillStyle = 'rgba(255,255,255,0.85)'
        g.beginPath()
        g.arc(-0.8, -0.5, 0.4, 0, TAU)
        g.fill()
        g.restore()
      })

      // specular glint on the skull
      g.fillStyle = 'rgba(255,255,255,0.16)'
      g.beginPath()
      g.ellipse(4, -3.4, 6, 1.8, -0.1, 0, TAU)
      g.fill()
      g.restore()

      // the odd wisp of smoke from the nostrils
      if (open < 0.01 && Math.random() < 0.035) {
        const [fx, fy] = fwd(d, 0)
        const x = d.dp[0].x + fx * 22 * scale
        const y = d.dp[0].y + fy * 22 * scale
        spark(x, y, -fx * 0.6 + (Math.random() - 0.5) * 0.3, -fy * 0.6 - 0.25, 0.8, 'rgba(200,210,230,0.45)')
      }
    }

    // health bar and status pips above the head
    const drawBar = (d, t) => {
      const x = d.dp[0].x
      const y = d.dp[0].y - 28 * scale
      const bw = 44 * scale
      const bh = 4 * scale
      const ratio = Math.max(0, d.hp) / MAX_HP
      ctx.fillStyle = 'rgba(0,0,0,0.6)'
      ctx.fillRect(x - bw / 2 - 1, y - 1, bw + 2, bh + 2)
      ctx.fillStyle = ratio < 0.3 ? 'rgb(255,80,70)' : `rgb(${d.cfg.accent})`
      ctx.fillRect(x - bw / 2, y, bw * ratio, bh)
      if (d.shieldHp > 0) {
        ctx.fillStyle = 'rgba(170,225,255,0.9)'
        ctx.fillRect(x - bw / 2, y - 3 * scale, bw * (d.shieldHp / 30), 2 * scale)
      }

      const pips = []
      if (t < d.burnUntil) pips.push('rgb(255,120,40)')
      if (t < d.poisonUntil) pips.push('rgb(130,255,70)')
      if (t < d.bleedUntil) pips.push(BLOOD)
      if (t < d.frostUntil) pips.push('rgb(170,225,255)')
      if (t < d.frozenUntil) pips.push('rgb(255,255,255)')
      if (t < d.shockUntil) pips.push('rgb(255,240,90)')
      if (t < d.regenUntil) pips.push('rgb(150,255,190)')
      pips.forEach((c, k) => {
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.arc(x - ((pips.length - 1) * 7 * scale) / 2 + k * 7 * scale, y + bh + 6 * scale, 2.4 * scale, 0, TAU)
        ctx.fill()
      })
    }

    const drawDragon = (d, t, fighting) => {
      updateFlight(d, t)
      // bounding box of everything this dragon draws, in CSS px
      let x0 = Infinity
      let y0 = Infinity
      let x1 = -Infinity
      let y1 = -Infinity
      d.dp.forEach((p) => {
        if (p.x < x0) x0 = p.x
        if (p.y < y0) y0 = p.y
        if (p.x > x1) x1 = p.x
        if (p.y > y1) y1 = p.y
      })
      const m = 90 * scale
      x0 = Math.max(0, Math.floor(x0 - m))
      y0 = Math.max(0, Math.floor(y0 - m))
      x1 = Math.min(w, Math.ceil(x1 + m))
      y1 = Math.min(h, Math.ceil(y1 + m))
      if (x1 <= x0 || y1 <= y0) return

      const g = lctx
      g.clearRect(x0, y0, x1 - x0, y1 - y0)
      const body = bodyPath(d)
      const wings = [-1, 1].map((s) => wingGeom(d, s))
      wings.forEach((wg) => drawWing(g, d, wg))
      drawLegs(g, d, t)
      drawBody(g, d, body, t)
      drawHead(g, d, t)

      // stamp the layer: shadow, glow, then the dragon (bitmap coordinates)
      const sx = Math.floor(x0 * dpr)
      const sy = Math.floor(y0 * dpr)
      const sw = Math.ceil((x1 - x0) * dpr)
      const sh = Math.ceil((y1 - y0) * dpr)
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = d.alpha
      stampShadow(ctx, layer, sx, sy, sw, sh, { dx: 10 * scale * dpr, dy: 18 * scale * dpr, color: 'rgba(0,4,14,0.45)', down: 7 })
      stampShadow(ctx, layer, sx, sy, sw, sh, { color: `rgba(${d.cfg.accent},0.22)`, down: 8, spread: 1.05 })
      ctx.drawImage(layer, sx, sy, sw, sh, sx, sy, sw, sh)
      ctx.restore()

      ctx.globalAlpha = d.alpha
      if (fighting) drawBar(d, t)
      ctx.globalAlpha = 1
    }

    const frame = (t) => {
      raf = requestAnimationFrame(frame)
      const S = settingsRef.current
      // hidden: draw nothing and pause the simulation until the dragons are shown again
      if (S.hidden) {
        ctx.clearRect(0, 0, w, h)
        lastT = t
        return
      }
      const dt = Math.min(0.05, (t - (lastT || t)) / 1000)
      lastT = t
      const idle = t - pointer.last
      const touch = pointer.type === 'touch'
      const pointerActive = pointer.started && pointer.inside && !(touch && idle > 2200)

      if (wasFighting && !S.fighting) resetAll(t)
      wasFighting = S.fighting

      ctx.clearRect(0, 0, w, h)

      dragons.forEach((d, i) => {
        if (d.dead) {
          if (t >= d.respawnAt) respawn(d, t)
          return
        }
        d.alpha += (1 - d.alpha) * 0.05
        const leads = pointerActive && d.cfg.id === S.follower
        simulate(d, i, t, leads, S, touch, idle)
        if (S.fighting) {
          tickStatus(d, t, dt)
          autoAttack(d, t)
          castSkills(d, t)
          biteCheck(d, t)
          if (d.hp <= 0) kill(d, t)
        }
      })

      // --- toxic clouds: damage rivals standing in them ---
      for (let i = clouds.length - 1; i >= 0; i -= 1) {
        const c = clouds[i]
        if (t > c.until || !S.fighting) {
          clouds.splice(i, 1)
          continue
        }
        if (Math.random() < 0.4) {
          spark(c.x + (Math.random() - 0.5) * c.r * 1.4, c.y + (Math.random() - 0.5) * c.r * 1.4, 0, -0.3, 0.7, KIND_COLORS.poison[0])
        }
        dragons.forEach((o) => {
          if (o === c.owner || o.dead) return
          if (minDist(o, c.x, c.y) < c.r) hurt(o, 5 * dt, 'poison', t)
        })
      }

      // --- fireballs: home in softly, explode on contact ---
      for (let i = balls.length - 1; i >= 0; i -= 1) {
        const b = balls[i]
        if (!S.fighting) {
          balls.splice(i, 1)
          continue
        }
        if (b.target && !b.target.dead) {
          const cur = Math.atan2(b.vy, b.vx)
          const want = Math.atan2(b.target.pts[0].y - b.y, b.target.pts[0].x - b.x)
          const na = cur + Math.max(-0.05, Math.min(0.05, angleDiff(want, cur)))
          const sp = Math.hypot(b.vx, b.vy)
          b.vx = Math.cos(na) * sp
          b.vy = Math.sin(na) * sp
        }
        b.x += b.vx
        b.y += b.vy
        if (Math.random() < 0.8) spark(b.x, b.y, (Math.random() - 0.5), (Math.random() - 0.5), 0.5, fireColor())
        let boom = t > b.until
        if (!boom) {
          for (let di = 0; di < dragons.length; di += 1) {
            const o = dragons[di]
            if (o === b.owner || o.dead) continue
            if (minDist(o, b.x, b.y) < 16 * scale) {
              boom = true
              break
            }
          }
        }
        if (boom) {
          explode(b.x, b.y, b.owner, t)
          balls.splice(i, 1)
        }
      }

      // clouds sit behind the dragons
      clouds.forEach((c) => {
        const life = Math.max(0, Math.min(1, (c.until - t) / 800, (t - c.born) / 400))
        const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r)
        g.addColorStop(0, `rgba(130,255,70,${0.28 * life})`)
        g.addColorStop(1, 'rgba(130,255,70,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(c.x, c.y, c.r, 0, TAU)
        ctx.fill()
      })

      dragons.forEach((d) => {
        if (!d.dead) drawDragon(d, t, S.fighting)
      })

      ctx.globalCompositeOperation = 'lighter'

      // shockwave rings
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const r = rings[i]
        r.r += r.max / 16
        r.life -= 0.06
        if (r.life <= 0) {
          rings.splice(i, 1)
        } else {
          ctx.strokeStyle = `rgba(${r.col},${r.life})`
          ctx.lineWidth = 3 * scale
          ctx.beginPath()
          ctx.arc(r.x, r.y, r.r, 0, TAU)
          ctx.stroke()
        }
      }

      // lightning arcs
      for (let i = bolts.length - 1; i >= 0; i -= 1) {
        const b = bolts[i]
        b.life -= 0.07
        if (b.life <= 0) {
          bolts.splice(i, 1)
        } else {
          ;[[255, 250, 170, 3], [255, 255, 255, 1.2]].forEach(([r, g, bl, lw]) => {
            ctx.strokeStyle = `rgba(${r},${g},${bl},${b.life})`
            ctx.lineWidth = lw * scale
            ctx.beginPath()
            b.pts.forEach((p, k) => (k === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])))
            ctx.stroke()
          })
        }
      }

      // fireballs
      balls.forEach((b) => {
        ctx.globalAlpha = 1
        ctx.fillStyle = 'rgb(255,150,50)'
        ctx.beginPath()
        ctx.arc(b.x, b.y, 7 * scale, 0, TAU)
        ctx.fill()
        ctx.fillStyle = 'rgb(255,240,200)'
        ctx.beginPath()
        ctx.arc(b.x, b.y, 3.2 * scale, 0, TAU)
        ctx.fill()
      })

      // --- embers: move, damage rivals they touch, draw ---
      for (let i = embers.length - 1; i >= 0; i -= 1) {
        const e = embers[i]
        e.x += e.vx
        e.y += e.vy
        e.vx *= 0.96
        e.vy = e.vy * 0.96 - 0.03
        e.life -= 0.022

        if (e.owner && S.fighting && e.life > 0) {
          for (let di = 0; di < dragons.length; di += 1) {
            const o = dragons[di]
            if (o === e.owner || o.dead) continue
            let hit = false
            for (let k = 0; k < o.n; k += 2) {
              if (Math.hypot(o.pts[k].x - e.x, o.pts[k].y - e.y) < widthAt(k, o.n) + 5 * scale) {
                hit = true
                break
              }
            }
            if (hit) {
              hurt(o, DAMAGE[e.kind], e.kind, t)
              e.life = 0
              break
            }
          }
        }

        if (e.life <= 0) {
          embers.splice(i, 1)
        } else {
          ctx.globalAlpha = Math.min(1, e.life)
          ctx.fillStyle = e.col
          ctx.beginPath()
          ctx.arc(e.x, e.y, 1 + e.life * 2.6, 0, TAU)
          ctx.fill()
        }
      }
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1

      // floating skill names
      ctx.textAlign = 'center'
      ctx.font = `600 ${12 * scale}px system-ui, sans-serif`
      for (let i = labels.length - 1; i >= 0; i -= 1) {
        const l = labels[i]
        l.y -= 0.35
        l.life -= 0.018
        if (l.life <= 0) {
          labels.splice(i, 1)
        } else {
          ctx.globalAlpha = Math.min(1, l.life * 1.5)
          ctx.fillStyle = l.col
          ctx.fillText(l.text, l.x, l.y)
        }
      }
      ctx.globalAlpha = 1
    }

    raf = requestAnimationFrame(frame)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('touchstart', onTouch, { passive: true })
    window.addEventListener('touchmove', onTouch, { passive: true })
    window.addEventListener('keydown', onKey)
    document.documentElement.addEventListener('mouseleave', onLeave)

    return () => {
      cancelAnimationFrame(raf)
      apiRef.current = null
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('touchstart', onTouch)
      window.removeEventListener('touchmove', onTouch)
      window.removeEventListener('keydown', onKey)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  const setFollower = (follower) => setSettings((s) => ({ ...s, follower }))
  const togglePlaying = () => setSettings((s) => ({ ...s, playing: !s.playing }))
  const toggleFighting = () => setSettings((s) => ({ ...s, fighting: !s.fighting }))
  const toggleHidden = () => setSettings((s) => ({ ...s, hidden: !s.hidden }))

  // Konami code easter egg summons the dragons
  useEffect(() => {
    const summon = () => setSettings((s) => ({ ...s, hidden: false }))
    window.addEventListener('konami', summon)
    return () => window.removeEventListener('konami', summon)
  }, [])
  const setCollapsed = (collapsed) => setSettings((s) => ({ ...s, collapsed }))

  // drag the panel by its handle (mouse, pen or touch)
  const onDragStart = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    const el = panelRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    dragRef.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY }
    movedRef.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  const onDragMove = (e) => {
    const d = dragRef.current
    if (!d) return
    // small wiggles are still a click, not a drag
    if (!movedRef.current && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return
    movedRef.current = true
    setPos(clampTo(panelRef.current, e.clientX - d.dx, e.clientY - d.dy))
  }
  const onDragEnd = (e) => {
    if (!dragRef.current) return
    dragRef.current = null
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // already released
    }
    const el = panelRef.current
    if (!el || !movedRef.current) return
    const r = el.getBoundingClientRect()
    try {
      window.localStorage.setItem(POS_KEY, JSON.stringify({ x: r.left, y: r.top }))
    } catch {
      // storage unavailable, the position just won't persist
    }
  }
  const resetPos = () => {
    setPos(null)
    try {
      window.localStorage.removeItem(POS_KEY)
    } catch {
      // nothing to clean up
    }
  }
  const panelStyle = pos ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' } : undefined
  const followerCfg = DRAGONS.find((d) => d.id === settings.follower)

  const chip =
    'flex items-center gap-1.5 rounded-full border px-3 py-1.5 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
  const toggleOn = 'border-white bg-white/15 text-white'

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none fixed inset-0 z-[60] h-full w-full ${settings.hidden ? 'invisible' : ''}`} />
      {!reduced && (settings.hidden || settings.collapsed) && (
        <button
          ref={panelRef}
          type="button"
          data-dragon-controls
          style={panelStyle}
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
          onClick={() => {
            // a drag also ends in a click: ignore that one
            if (movedRef.current) {
              movedRef.current = false
              return
            }
            if (settings.hidden) toggleHidden()
            else setCollapsed(false)
          }}
          aria-expanded={settings.hidden ? undefined : false}
          title={settings.hidden ? 'Click to show, drag to move' : 'Click for dragon controls, drag to move'}
          className={`pointer-events-auto fixed ${DOCK} z-[70] cursor-grab touch-none select-none rounded-full active:cursor-grabbing border border-white/20 bg-black/65 px-2.5 py-2 text-xs text-white/85 opacity-80 backdrop-blur transition-[colors,opacity] hover:bg-white/10 hover:opacity-100 md:px-4 md:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
        >
          {/* phones: icon only, so the pill doesn't sit on top of page content */}
          {settings.hidden ? (
            <>
              <span aria-hidden>🐉</span>
              <span className="sr-only md:not-sr-only md:ml-1.5">Show dragons</span>
            </>
          ) : (
            '🐉 Dragons'
          )}
        </button>
      )}
      {!reduced && !settings.hidden && !settings.collapsed && (
        <div
          ref={panelRef}
          data-dragon-controls
          style={panelStyle}
          className={`pointer-events-auto fixed ${DOCK} z-[70] flex max-w-[calc(100vw-2rem)] flex-col gap-2.5 rounded-2xl border border-white/15 bg-black/65 p-3 text-xs text-white/85 backdrop-blur`}
        >
          <div
            onPointerDown={onDragStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
            onDoubleClick={resetPos}
            title="Drag to move, double-click to reset"
            className="-mt-1 flex cursor-grab touch-none select-none items-center justify-center rounded-lg py-1 text-white/40 transition-colors hover:text-white/70 active:cursor-grabbing"
          >
            <svg aria-hidden="true" width="26" height="8" viewBox="0 0 26 8" fill="currentColor">
              {[3, 8.5, 14, 19.5, 25].map((cx) => (
                <g key={cx}>
                  <circle cx={cx - 1} cy="1.5" r="1.3" />
                  <circle cx={cx - 1} cy="6.5" r="1.3" />
                </g>
              ))}
            </svg>
          </div>
          <div role="group" aria-label="Dragon that follows the cursor" className="flex flex-col gap-1.5">
            <span className="text-white/60">Follows the cursor</span>
            <div className="flex flex-wrap gap-1.5">
              {DRAGONS.map((d) => {
                const on = settings.follower === d.id
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setFollower(d.id)}
                    className={`${chip} ${on ? '' : 'border-white/20'}`}
                    style={on ? { borderColor: d.dot, backgroundColor: `${d.dot}26`, color: d.dot } : undefined}
                  >
                    <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: d.dot }} />
                    {d.name}
                  </button>
                )
              })}
              <button
                type="button"
                aria-pressed={settings.follower === 'none'}
                onClick={() => setFollower('none')}
                className={`${chip} ${settings.follower === 'none' ? toggleOn : 'border-white/20'}`}
              >
                None
              </button>
            </div>
          </div>
          {settings.fighting && followerCfg && (
            <div role="group" aria-label={`${followerCfg.name} skills`} className="flex flex-col gap-1.5">
              <span className="text-white/60">{followerCfg.name}&rsquo;s skills (keys 1 to 3)</span>
              <div className="flex flex-wrap gap-1.5">
                {followerCfg.skills.map((name, idx) => {
                  const left = cooldowns[idx] || 0
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-disabled={left > 0}
                      onClick={() => apiRef.current && apiRef.current.cast(idx)}
                      className={`${chip} border-white/20 ${left > 0 ? 'opacity-50' : ''}`}
                      style={{ borderColor: left > 0 ? undefined : followerCfg.dot }}
                    >
                      <span className="text-white/50">{idx + 1}</span>
                      {SKILLS[name].label}
                      {left > 0 && <span className="text-white/60">{left}s</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={settings.playing}
              onClick={togglePlaying}
              className={`${chip} justify-center ${settings.playing ? toggleOn : 'border-white/20'}`}
            >
              {settings.playing ? 'Stop playing' : 'Let them play'}
            </button>
            <button
              type="button"
              aria-pressed={settings.fighting}
              onClick={toggleFighting}
              title="Fire burns, poison drains, frost slows then freezes, shock stuns, bites bleed, fireballs explode"
              className={`${chip} justify-center ${settings.fighting ? toggleOn : 'border-white/20'}`}
            >
              {settings.fighting ? 'Stop fighting' : 'Let them fight'}
            </button>
            <button
              type="button"
              onClick={toggleHidden}
              className={`${chip} justify-center border-white/20`}
            >
              Hide dragons
            </button>
            <button
              type="button"
              aria-expanded
              onClick={() => setCollapsed(true)}
              title="Shrink this panel; the dragons keep flying"
              className={`${chip} justify-center border-white/20`}
            >
              Minimize
            </button>
          </div>
        </div>
      )}
    </>
  )
}