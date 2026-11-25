import { useEffect, useRef, useState } from 'react'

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
  const fallback = {
    follower: 'jade',
    playing: true,
    fighting: true,
    hidden: false,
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
      hidden: bool('hidden'),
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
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
    const widthAt = (i, n) => (1.2 + 8.5 * Math.min(1, (i + 1) / 6) * (1 - i / n)) * scale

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

    // smooth path through a list of [x, y] points
    const trace = (arr, move) => {
      if (move) ctx.moveTo(arr[0][0], arr[0][1])
      else ctx.lineTo(arr[0][0], arr[0][1])
      for (let i = 1; i < arr.length - 1; i += 1) {
        ctx.quadraticCurveTo(arr[i][0], arr[i][1], (arr[i][0] + arr[i + 1][0]) / 2, (arr[i][1] + arr[i + 1][1]) / 2)
      }
      const last = arr[arr.length - 1]
      ctx.lineTo(last[0], last[1])
    }

    const drawWing = (d, i, side, t) => {
      const p = d.dp[i]
      const { accent } = d.cfg
      const L = 36 * scale
      const s = side
      const flap = Math.sin(t * 0.011 + d.phase) * 0.3
      const f1 = [L, -2 * s]
      const f2 = [L * 0.86, L * 0.34 * s]
      const f3 = [L * 0.55, L * 0.55 * s]
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(d.ang[i] + side * (1.75 + flap))
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(f1[0], f1[1])
      ctx.quadraticCurveTo(L * 0.98, L * 0.12 * s, f2[0], f2[1])
      ctx.quadraticCurveTo(L * 0.74, L * 0.34 * s, f3[0], f3[1])
      ctx.quadraticCurveTo(L * 0.32, L * 0.4 * s, L * 0.12, L * 0.36 * s)
      ctx.closePath()
      ctx.fillStyle = `rgba(${accent},0.2)`
      ctx.fill()
      ctx.strokeStyle = `rgba(${accent},0.85)`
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

    const drawHead = (d) => {
      const { accent, pale, rim, dark } = d.cfg
      ctx.save()
      ctx.translate(d.dp[0].x, d.dp[0].y)
      ctx.rotate(d.ang[0])
      ctx.scale(scale, scale)

      ctx.fillStyle = `rgba(${pale},0.95)`
      ;[-1, 1].forEach((s) => {
        ctx.beginPath()
        ctx.moveTo(-1, 4 * s)
        ctx.quadraticCurveTo(-11, 12 * s, -21, 8 * s)
        ctx.quadraticCurveTo(-11, 6 * s, -3, 2 * s)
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
      ctx.shadowColor = `rgba(${accent},0.7)`
      ctx.shadowBlur = 12
      ctx.fillStyle = `rgba(${accent},1)`
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.strokeStyle = `rgba(${rim},0.9)`
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.fillStyle = '#ffb347'
      ;[-1, 1].forEach((s) => {
        ctx.beginPath()
        ctx.arc(4, 4.2 * s, 1.9, 0, TAU)
        ctx.fill()
      })
      ctx.fillStyle = '#2a0d00'
      ;[-1, 1].forEach((s) => {
        ctx.beginPath()
        ctx.arc(4.6, 4.2 * s, 0.7, 0, TAU)
        ctx.fill()
      })
      ctx.fillStyle = `rgba(${dark},0.8)`
      ;[-1.4, 1.4].forEach((y) => {
        ctx.beginPath()
        ctx.arc(14, y, 0.9, 0, TAU)
        ctx.fill()
      })
      ctx.restore()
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
      const { accent, deep, dark } = d.cfg
      const { dp, ang, n } = d
      ctx.globalAlpha = d.alpha
      drawWing(d, 6, -1, t)
      drawWing(d, 6, 1, t)

      const left = []
      const right = []
      for (let i = 0; i < n; i += 1) {
        const nx = -Math.sin(ang[i])
        const ny = Math.cos(ang[i])
        const ww = widthAt(i, n)
        left.push([dp[i].x + nx * ww, dp[i].y + ny * ww])
        right.push([dp[i].x - nx * ww, dp[i].y - ny * ww])
      }
      const grad = ctx.createLinearGradient(dp[0].x, dp[0].y, dp[n - 1].x, dp[n - 1].y)
      grad.addColorStop(0, `rgba(${accent},0.95)`)
      grad.addColorStop(1, `rgba(${deep},0.55)`)
      ctx.beginPath()
      trace(left, true)
      trace(right.slice().reverse(), false)
      ctx.closePath()
      ctx.fillStyle = grad
      ctx.shadowColor = `rgba(${accent},0.55)`
      ctx.shadowBlur = 14
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.strokeStyle = `rgba(${accent},0.9)`
      ctx.lineWidth = 1
      ctx.stroke()

      // status tints over the body
      if (t < d.burnUntil) {
        ctx.fillStyle = 'rgba(255,120,40,0.32)'
        ctx.fill()
      }
      if (t < d.poisonUntil) {
        ctx.fillStyle = 'rgba(130,255,70,0.28)'
        ctx.fill()
      }
      if (t < d.frostUntil) {
        ctx.fillStyle = 'rgba(170,225,255,0.4)'
        ctx.fill()
      }
      if (t < d.frozenUntil) {
        ctx.fillStyle = 'rgba(215,245,255,0.6)'
        ctx.fill()
      }
      if (t < d.shockUntil) {
        ctx.fillStyle = `rgba(255,240,90,${0.25 + Math.random() * 0.4})`
        ctx.fill()
      }
      if (t < d.regenUntil) {
        ctx.fillStyle = 'rgba(150,255,190,0.25)'
        ctx.fill()
      }
      if (d.shieldHp > 0) {
        ctx.strokeStyle = 'rgba(170,225,255,0.85)'
        ctx.lineWidth = 3
        ctx.shadowColor = 'rgba(170,225,255,0.9)'
        ctx.shadowBlur = 10
        ctx.stroke()
        ctx.shadowBlur = 0
        ctx.lineWidth = 1
      }

      // scale chevrons down the back
      ctx.fillStyle = `rgba(${dark},0.55)`
      for (let i = 2; i < n - 2; i += 2) {
        const ww = widthAt(i, n)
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

      drawHead(d)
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
          className={`pointer-events-auto fixed ${DOCK} z-[70] cursor-grab touch-none select-none rounded-full active:cursor-grabbing border border-white/20 bg-black/65 px-4 py-2 text-xs text-white/85 backdrop-blur transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
        >
          {settings.hidden ? 'Show dragons' : '🐉 Dragons'}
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