import { makeWalker } from './walker.js'
import { makeFlyer } from './flyer.js'
import { makeChain } from './chain.js'
import { makeSprite } from './sprite.js'

// One recipe per creature. Colours come from the original artwork in data/critters.js.
const HORSE = { legs: [11, 12], bw: 15, bh: 8.5, stride: 7, lift: 5, neck: [17, 4.8], neckAng: -1.0, headTilt: 1.45, head: 'horse', foot: 'hoof', maneStyle: true, graze: true, arch: 3, tail: 'flow' }
const CAT = { legs: [9, 9], bw: 14, bh: 8.2, stride: 5.5, lift: 4, foot: 'paw', legW: 4.4 }

const feather = (col, edge, cov, len = 25) => ({ len: len * 1.4, n: 8, col, edge, cov, width: 4.4 })

const RECIPES = {
  unicorn: { type: 'walker', ...HORSE, glow: '#ff7be5', body: '#f6f0ff', belly: '#dccdf5', edge: '#b89be8', mane: '#ff7be5', hoof: '#d7b8ff', horn: true, sparkle: '#ffe9ff', iris: '#7a4ac8' },
  pegasus: { type: 'walker', ...HORSE, glow: '#9ad7ff', body: '#ffffff', belly: '#e1f1ff', edge: '#8cc8f0', mane: '#bfe6ff', hoof: '#b8d8f0', hover: 11, sparkle: '#dff3ff', iris: '#3a6aa8', wings: feather('#ffffff', '#8cc8f0', '#e8f5ff', 27) },
  qilin: { type: 'walker', ...HORSE, glow: '#ffe14d', body: '#37d6a0', belly: '#8ff0c8', edge: '#0e6e55', mane: '#ff8a3d', hoof: '#ffd24d', antlers: true, whiskers: true, scales: true, tail: 'flame', embers: true, iris: '#d9a21c' },
  kitsune: { type: 'walker', ...CAT, legs: [7, 8], bw: 11, bh: 6.6, stride: 4.6, lift: 3.4, legW: 3.4, glow: '#ff9d4d', body: '#ff8a3d', belly: '#ffb27a', edge: '#c4501a', neck: [9, 4.2], neckAng: -0.95, headTilt: 0.95, head: 'fox', tail: 'fox', chest: '#ffffff', orbs: '#7fd0ff', arch: 1.5, speed: [1.0, 1.9], dipAng: 1.0, graze: true },
  griffin: { type: 'walker', ...CAT, glow: '#ffd24d', body: '#d9a04a', belly: '#f0c97a', edge: '#8a5a1a', neck: [12, 5], neckCol: '#fff6dd', neckAng: -1.15, headTilt: 0.95, head: 'eagle', tail: 'lion', tuft: '#8a4a1a', hover: 9, arch: 2, wings: feather('#b8741f', '#ffd24d', '#d9a04a', 25) },
  sphinx: { type: 'walker', ...CAT, legs: [8, 8], glow: '#ffd24d', body: '#e6c27a', belly: '#f5dba0', edge: '#a9792b', neck: [8, 5.6], neckAng: -1.35, headTilt: 1.35, sitLift: 0.1, head: 'human', tail: 'lion', tuft: '#a9792b', sit: true, sitDrop: 9, collar: true, speed: [0.6, 1.1], arch: 1 },

  fenghuang: { type: 'flyer', alt: 20, glow: '#ff5c8a', body: '#2fd0b0', belly: '#7bf0d6', edge: '#0e6e5a', head: '#ffe14d', wingSpec: feather('#ff5c8a', '#a8305a', '#ff9ab8', 24), tails: ['#ff5c8a', '#4da6ff', '#ffd24d'], eyeSpot: '#ffe14d', crest: 'plume', crestCol: '#ff5c8a', fxColor: '#ffd1e0', fx: 'sparkle', tailSeg: 5.4 },
  phoenix: { type: 'flyer', alt: 20, glow: '#ff8a3d', body: '#ff6a2a', belly: '#ffb347', edge: '#c4401a', wingSpec: feather('#ffb347', '#ffd24d', '#ff6a2a', 26), tails: ['#ff3d2a', '#ff8a3d', '#ffd24d'], crest: 'plume', crestCol: '#ffd24d', aura: '#ff8a3d', fx: 'fire', tailSeg: 5.4 },
  thunderbird: { type: 'flyer', alt: 22, glow: '#4da6ff', body: '#2a4fb8', belly: '#5f8ff0', edge: '#9ad7ff', wingSpec: feather('#3b6ff0', '#9ad7ff', '#6a96ff', 27), tails: ['#ffe14d', '#4da6ff', '#ffe14d'], crest: 'bolt', aura: '#4da6ff', bolt: true, fx: 'sparkle', fxColor: '#cfe8ff', iris: '#ffe14d' },
  simurgh: { type: 'flyer', alt: 22, glow: '#ff9d4d', body: '#c4742a', belly: '#e8a23a', edge: '#7a4510', head: '#ffe3a0', wingSpec: feather('#e8a23a', '#ffd24d', '#f5c46a', 28), tails: ['#ff9d4d', '#ffd24d', '#c45a1a'], eyeSpot: '#ffd24d', crown: true, fx: 'sparkle', fxColor: '#ffe9a0', tailSeg: 5.6, aura: '#ffd24d' },
  siren: { type: 'flyer', alt: 18, glow: '#ff6b8a', body: '#6b4a78', belly: '#8a5a9a', edge: '#d9b8ff', wingSpec: feather('#8a5a9a', '#d9b8ff', '#b08ac4', 25), tails: ['#8a5a9a', '#6b4a78', '#4a3260'], human: true, hairCols: ['#ff4d6d', '#d93a58', '#ff7a92'], fx: 'sparkle', fxColor: '#ffc0d0' },
  'swan-maiden': { type: 'flyer', alt: 20, glow: '#e5e8ff', body: '#ffffff', belly: '#eef0ff', edge: '#b8c4ff', wingSpec: feather('#ffffff', '#b8c4ff', '#eef0ff', 27), tails: ['#ffffff', '#f2f4ff', '#e5e8ff'], long: true, crown: true, beak: '#ff9d4d', tailSeg: 3.6, fx: 'sparkle', fxColor: '#e5e8ff', leg: '#ff9d4d', flapK: 0.8 },

  dragon: { type: 'chain', style: 'dragon', segs: 22, len: 5.2, w0: 0.8, wm: 5.2, peak: 5, taper: 1, wave: 2, waveSpeed: 0.006, waveLag: 0.45, coil: 30, breath: true, ember: true, speed: [1.3, 2.1] },
  'rainbow-serpent': { type: 'chain', style: 'rainbow', segs: 22, len: 4.4, w0: 0.7, wm: 4.2, peak: 3, taper: 1.2, wave: 2.6, waveSpeed: 0.007, waveLag: 0.5, coil: 28, trail: { colors: ['#ff4d6d', '#ffb000', '#7dff5a', '#4da6ff', '#b86bff'] }, speed: [1.2, 1.9] },
  naga: { type: 'chain', style: 'naga', segs: 20, len: 4.6, w0: 0.8, wm: 4.4, peak: 5, taper: 1.2, wave: 2.4, waveSpeed: 0.0065, waveLag: 0.5, coil: 24, speed: [1.1, 1.8] },
  lamia: { type: 'chain', style: 'lamia', segs: 20, len: 4.2, w0: 0.8, wm: 4.6, peak: 6, taper: 1.2, wave: 2.4, waveSpeed: 0.0065, waveLag: 0.5, coil: 24, speed: [1.1, 1.8] },
  mermaid: { type: 'chain', style: 'mermaid', segs: 13, len: 4.4, w0: 0.6, wm: 3.6, peak: 4, taper: 1.1, wave: 2.2, waveSpeed: 0.008, waveLag: 0.7, coil: 18, trail: { colors: ['#cfeeff', '#ffffff'], g: -0.015 }, speed: [1.3, 2] },
  selkie: { type: 'chain', style: 'seal', segs: 9, len: 5, w0: 1.6, wm: 7, peak: 3, taper: 1.6, wave: 1.6, waveSpeed: 0.009, waveLag: 0.8, coil: 14, trail: { colors: ['#fff6dd', '#c4caff'] }, speed: [1.0, 1.7] },

  fairy: { type: 'sprite', id: 'fairy', hover: 10, aura: '#b8ffea', dust: ['#ffe14d', '#b8ffea', '#ffffff'] },
  sylph: { type: 'sprite', id: 'sylph', hover: 14, dust: ['#cfe8ff', '#ffffff', '#9ad7ff'], speed: [1.5, 2.3] },
}

const MAKERS = { walker: makeWalker, flyer: makeFlyer, chain: makeChain, sprite: makeSprite }

export function makeRig(id) {
  const r = RECIPES[id]
  if (!r) return null
  return MAKERS[r.type](r)
}
