// 20 mythical creatures, drawn as small SVGs (64x64 viewBox, all facing right).
// Wings use the "crit-flap" class (see animations.css). `glow` is the aura colour.
// If one looks backwards while walking, add `faces: 'left'` to it.
const eye = (x, y) =>
  `<circle cx="${x}" cy="${y}" r="1.5" fill="#fff"/><circle cx="${x + 0.4}" cy="${y}" r=".8" fill="#161616"/>`

// one leg + hoof, grouped so CSS can swing it while the animal walks
const leg = (x, y1, y2, c, hoof, cls, w = 4.2, hy = 3) =>
  `<g class="${cls}"><path d="M${x} ${y1}v${y2 - y1}" stroke="${c}" stroke-width="${w}"/><path d="M${x} ${y2}v${hy}" stroke="${hoof}" stroke-width="${w}"/></g>`

const horse = (b, e, m, extra = '') => `
<g stroke-linecap="round" stroke-linejoin="round">
${leg(22, 38, 53, b, e, 'crit-leg-a')}${leg(28, 40, 53, b, e, 'crit-leg-b')}${leg(40, 40, 53, b, e, 'crit-leg-a')}${leg(46, 38, 53, b, e, 'crit-leg-b')}
<path class="crit-tail" d="M20 34Q8 34 9 52Q14 42 21 41z" fill="${m}"/>
<ellipse cx="34" cy="37" rx="16" ry="8.5" fill="${b}" stroke="${e}"/>
<path d="M42 34L47 15Q52 11 57 16L59 22Q55 25 52 24L51 40z" fill="${b}" stroke="${e}"/>
<path d="M48 14Q40 20 43 33Q47 25 51 18z" fill="${m}"/>
<path d="M49 13l1-6 4 5z" fill="${b}" stroke="${e}"/>
${eye(54, 17.5)}${extra}</g>`

const bird = (o) => `
<g stroke-linecap="round" stroke-linejoin="round" fill="none">
<g class="crit-tail-bird">${o.tails
  .map(
    (c, i) =>
      `<path d="${['M24 37Q12 40 3 54', 'M24 36Q10 35 1 40', 'M24 35Q12 28 3 24'][i]}" stroke="${c}" stroke-width="4"/>`,
  )
  .join('')}</g>
<g class="crit-leg-a"><path d="M32 43v10" stroke="#ffb000" stroke-width="2"/></g><g class="crit-leg-b"><path d="M38 43v10" stroke="#ffb000" stroke-width="2"/></g>
<ellipse cx="34" cy="36" rx="12" ry="8" fill="${o.body}" stroke="${o.edge}"/>
<path d="M40 31Q47 26 47 20" stroke="${o.body}" stroke-width="6"/>
${
  o.human
    ? `<path d="M42 12Q40 28 46 30Q44 20 52 14z" fill="${o.hair}"/><circle cx="49" cy="18" r="6" fill="#f2c9a0" stroke="${o.edge}"/><path d="M44 14Q50 9 55 15Q50 13 44 17z" fill="${o.hair}"/>${eye(51, 18)}`
    : `<circle cx="48" cy="18" r="6" fill="${o.head || o.body}" stroke="${o.edge}"/><path d="M53 16L62 19L53 22z" fill="#ffb000" stroke="none"/>${eye(50, 17)}`
}
${o.extra || ''}
<path class="crit-flap" d="M31 34Q27 8 7 10Q16 17 13 23Q22 23 21 29Q28 29 30 36z" fill="${o.wing}" stroke="${o.edge}"/>
</g>`

const quad = (b, e) => `
<path d="M20 40v14M26 42v12M38 42v12M44 40v14" stroke="${b}" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="32" cy="38" rx="15" ry="8" fill="${b}" stroke="${e}"/>`

const kitsuneTails = Array.from({ length: 9 }, (_, i) => {
  const a = -62 + i * 10
  return `<g transform="rotate(${a} 24 40)"><ellipse cx="13" cy="40" rx="11" ry="3.6" fill="#ff8a3d" stroke="#c4501a" stroke-width=".8"/><circle cx="3.6" cy="40" r="2.7" fill="#fff"/></g>`
}).join('')

export const CRITTERS = [
  {
    id: 'unicorn',
    fx: 'trot',
    name: 'Unicorn',
    glow: '#ff7be5',
    art: horse('#f6f0ff', '#c9a8ff', '#ff7be5', '<path d="M53 13L61 0L57 15z" fill="#ffd24d" stroke="#fff2a8"/>'),
  },
  {
    id: 'pegasus',
    fx: 'float',
    name: 'Pegasus',
    glow: '#9ad7ff',
    art: horse(
      '#ffffff',
      '#9ad7ff',
      '#bfe6ff',
      '<path class="crit-flap" d="M32 34Q27 6 4 9Q15 15 12 22Q22 21 21 28Q28 28 30 36z" fill="#fff" stroke="#9ad7ff"/>',
    ),
  },
  {
    id: 'qilin',
    fx: 'trot',
    name: 'Qilin',
    glow: '#ffe14d',
    art: horse(
      '#37d6a0',
      '#0e6e55',
      '#ff8a3d',
      '<path d="M50 12l-3-9M48 7l-4-2M54 11l2-9M55 6l4-3" stroke="#ffd24d" stroke-width="1.8" fill="none"/><circle cx="28" cy="35" r="1.6" fill="#0e6e55"/><circle cx="34" cy="38" r="1.6" fill="#0e6e55"/><circle cx="40" cy="35" r="1.6" fill="#0e6e55"/><path d="M12 40Q6 34 10 28Q12 34 16 34z" fill="#ffd24d"/>',
    ),
  },
  {
    id: 'sphinx',
    fx: 'breathe',
    name: 'Sphinx',
    glow: '#ffd24d',
    art: `<path class="crit-tail-r" d="M8 50Q0 44 4 36" stroke="#d9a94a" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M8 52Q8 36 26 34L42 35Q52 37 54 52z" fill="#e6c27a" stroke="#a9792b" stroke-linejoin="round"/>
<rect x="38" y="46" width="22" height="8" rx="4" fill="#e6c27a" stroke="#a9792b"/>
<path d="M34 24Q36 8 46 8Q56 8 58 24L60 40L50 35L42 35L32 40z" fill="#2f6fd6" stroke="#ffd24d" stroke-linejoin="round"/>
<path d="M36 18h20M35 24h22M34 30h24" stroke="#ffd24d" stroke-width="1" opacity=".7"/>
<ellipse cx="47" cy="22" rx="6.5" ry="8" fill="#e8b98a" stroke="#a9792b"/>
${eye(50, 20)}<path d="M47 28h4" stroke="#a9392b" stroke-width="1.4" stroke-linecap="round"/>`,
  },
  {
    id: 'rainbow-serpent',
    fx: 'slither',
    name: 'Rainbow Serpent',
    glow: '#ffe14d',
    art: `<defs><linearGradient id="cg-rainbow" x1="0" x2="1"><stop offset="0" stop-color="#ff4d6d"/><stop offset=".25" stop-color="#ffb000"/><stop offset=".5" stop-color="#7dff5a"/><stop offset=".75" stop-color="#4da6ff"/><stop offset="1" stop-color="#b86bff"/></linearGradient></defs>
<path d="M4 48C12 26 24 60 34 42S50 24 54 30" fill="none" stroke="url(#cg-rainbow)" stroke-width="8" stroke-linecap="round"/>
<path d="M4 48C12 26 24 60 34 42S50 24 54 30" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="2 4" stroke-linecap="round"/>
<path d="M50 28Q52 18 60 20L63 26L58 33z" fill="#b86bff" stroke="#e5ccff" stroke-linejoin="round"/>
<path d="M52 21l-1-6M55 19l1-6" stroke="#ffe14d" stroke-width="1.6" stroke-linecap="round"/>${eye(57, 24)}`,
  },
  {
    id: 'kitsune',
    fx: 'trot',
    name: 'Kitsune',
    glow: '#ff9d4d',
    art: `<g class="crit-fan">${kitsuneTails}</g><g stroke-linejoin="round" stroke-linecap="round">
${leg(27, 43, 54, '#3a1a10', '#3a1a10', 'crit-leg-a', 3.6, 0)}${leg(32, 44, 54, '#3a1a10', '#3a1a10', 'crit-leg-b', 3.6, 0)}${leg(38, 44, 54, '#3a1a10', '#3a1a10', 'crit-leg-a', 3.6, 0)}${leg(43, 43, 54, '#3a1a10', '#3a1a10', 'crit-leg-b', 3.6, 0)}
<ellipse cx="34" cy="40" rx="12" ry="7" fill="#ff8a3d" stroke="#c4501a"/>
<path d="M40 36L44 22L48 28L59 32L49 42z" fill="#ff8a3d" stroke="#c4501a"/>
<path d="M44 22l1-7 5 9zM48 24l3-6 3 9z" fill="#ff8a3d" stroke="#c4501a"/>
<path d="M48 36L59 32L52 41z" fill="#fff"/><circle cx="59" cy="32" r="1.6" fill="#222"/>${eye(51, 29)}</g>`,
  },
  {
    id: 'griffin',
    fx: 'float',
    name: 'Griffin',
    glow: '#ffd24d',
    art: `<g stroke-linecap="round" stroke-linejoin="round">
<g class="crit-tail"><path d="M20 40Q8 40 8 52" fill="none" stroke="#c88a2a" stroke-width="3"/><circle cx="8" cy="52" r="3.2" fill="#8a4a1a"/></g>
${leg(22, 44, 54, '#d9a04a', '#d9a04a', 'crit-leg-a', 4, 0)}${leg(28, 46, 54, '#d9a04a', '#d9a04a', 'crit-leg-b', 4, 0)}${leg(38, 46, 54, '#d9a04a', '#ffb000', 'crit-leg-b', 4, 0)}${leg(44, 44, 54, '#d9a04a', '#ffb000', 'crit-leg-a', 4, 0)}
<ellipse cx="32" cy="40" rx="15" ry="8" fill="#d9a04a" stroke="#8a5a1a"/>
<path d="M40 36Q46 28 46 20" stroke="#fff6dd" stroke-width="7" fill="none"/>
<circle cx="48" cy="17" r="6.5" fill="#fff6dd" stroke="#8a5a1a"/>
<path d="M53 15L63 20L53 23z" fill="#ffb000" stroke="#a9760a"/>${eye(50, 16)}
<path d="M46 11l4-5 3 6z" fill="#fff6dd" stroke="#8a5a1a"/>
<path class="crit-flap" d="M30 36Q26 6 4 8Q14 15 11 22Q20 21 19 28Q27 28 29 38z" fill="#b8741f" stroke="#ffd24d"/></g>`,
  },
  {
    id: 'fenghuang',
    fx: 'float',
    name: 'Fenghuang',
    glow: '#ff5c8a',
    art: bird({
      body: '#2fd0b0',
      edge: '#0e6e5a',
      wing: '#ff5c8a',
      head: '#ffe14d',
      tails: ['#ff5c8a', '#4da6ff', '#ffd24d'],
      extra: '<path d="M46 12Q44 4 40 4M48 12Q48 3 46 1M50 12Q53 4 57 5" stroke="#ff5c8a" stroke-width="1.8"/>',
    }),
  },
  {
    id: 'phoenix',
    fx: 'float',
    name: 'Phoenix',
    glow: '#ff8a3d',
    art: bird({
      body: '#ff6a2a',
      edge: '#ffd24d',
      wing: '#ffb347',
      tails: ['#ff3d2a', '#ff8a3d', '#ffd24d'],
      extra: '<path d="M46 12Q43 4 38 3M49 12Q50 2 47 0M51 13Q56 5 60 7" stroke="#ffd24d" stroke-width="2"/>',
    }),
  },
  {
    id: 'thunderbird',
    fx: 'float',
    name: 'Thunderbird',
    glow: '#4da6ff',
    art: bird({
      body: '#2a4fb8',
      edge: '#9ad7ff',
      wing: '#3b6ff0',
      tails: ['#ffe14d', '#4da6ff', '#ffe14d'],
      extra: '<path d="M30 2l-4 8h5l-4 8" stroke="#ffe14d" stroke-width="2"/><path d="M46 12l3-6 3 6" stroke="#9ad7ff"/>',
    }),
  },
  {
    id: 'simurgh',
    fx: 'float',
    name: 'Simurgh',
    glow: '#ff9d4d',
    art: bird({
      body: '#c4742a',
      edge: '#ffd24d',
      wing: '#e8a23a',
      head: '#ffe3a0',
      tails: ['#ff9d4d', '#ffd24d', '#c45a1a'],
      extra:
        '<circle cx="8" cy="50" r="2" fill="#ffd24d"/><circle cx="3" cy="40" r="2" fill="#ffd24d"/><circle cx="6" cy="26" r="2" fill="#ffd24d"/><path d="M44 12l2-5 2 5 2-5 2 5" stroke="#ffd24d" stroke-width="1.4"/>',
    }),
  },
  {
    id: 'dragon',
    fx: 'slither',
    name: 'Dragon',
    glow: '#3dff8a',
    art: `<g stroke-linecap="round" stroke-linejoin="round">
<path d="M18 46l-3 8M36 42l3 8" stroke="#1fae5c" stroke-width="2.6"/>
<path d="M4 50C12 34 24 62 34 44S48 32 52 28" fill="none" stroke="#0c6e3e" stroke-width="9"/>
<path d="M4 50C12 34 24 62 34 44S48 32 52 28" fill="none" stroke="#3dff8a" stroke-width="6"/>
<path d="M4 50C12 34 24 62 34 44S48 32 52 28" fill="none" stroke="#d6ffe8" stroke-width="1.4" stroke-dasharray="1 3.5"/>
<path d="M14 40l-2-5 4 2M24 52l-1 5 3-3M34 40l-2-5 4 2" fill="#ffb347" stroke="#ffb347"/>
<path d="M48 28Q50 18 58 20L63 25L58 32z" fill="#3dff8a" stroke="#0c6e3e"/>
<path d="M50 20l-3-9M54 18l1-9" stroke="#ffd24d" stroke-width="2"/>
<path d="M60 28Q58 36 62 38M61 25Q64 30 63 33" stroke="#ffd24d" stroke-width="1" fill="none"/>${eye(56, 23)}</g>`,
  },
  {
    id: 'naga',
    fx: 'slither',
    name: 'Naga',
    glow: '#4dffd2',
    art: `<g stroke-linecap="round" stroke-linejoin="round">
<path d="M6 57C18 47 40 63 58 55" fill="none" stroke="#0e7a66" stroke-width="9"/>
<path d="M6 57C18 47 40 63 58 55" fill="none" stroke="#2fd0b0" stroke-width="6"/>
<path d="M30 55C20 42 30 36 32 26" fill="none" stroke="#0e7a66" stroke-width="9"/>
<path d="M30 55C20 42 30 36 32 26" fill="none" stroke="#2fd0b0" stroke-width="6"/>
<path d="M32 30Q18 24 22 10Q32 2 42 10Q46 24 32 30z" fill="#2fd0b0" stroke="#0e7a66"/>
<path d="M32 28Q24 22 26 12Q32 8 38 12Q40 22 32 28z" fill="#ffd24d" opacity=".85"/>
${[0, 1, 2, 3, 4].map((i) => `<circle cx="${22 + i * 5}" cy="${8 - Math.sin((i / 4) * Math.PI) * 5}" r="3.2" fill="#2fd0b0" stroke="#ffd24d"/>`).join('')}
<circle cx="29" cy="20" r="1.4" fill="#fff"/><circle cx="35" cy="20" r="1.4" fill="#fff"/></g>`,
  },
  {
    id: 'mermaid',
    fx: 'float',
    name: 'Mermaid',
    glow: '#4dd2ff',
    art: `<g stroke-linecap="round" stroke-linejoin="round">
<path d="M36 8Q22 14 28 34Q32 22 40 18z" fill="#ff5c5c"/>
<path d="M30 24Q26 36 30 40L40 40Q42 30 40 24z" fill="#f2c9a0" stroke="#c9906a"/>
<path d="M30 36L40 36L40 40L30 40z" fill="#ff5cc8"/>
<circle cx="38" cy="16" r="6" fill="#f2c9a0" stroke="#c9906a"/>
<path d="M32 14Q36 6 44 12Q40 10 34 16z" fill="#ff5c5c"/>${eye(40, 16)}
<path d="M31 40C26 50 40 52 26 60" fill="none" stroke="#1a8fb8" stroke-width="10"/>
<path d="M31 40C26 50 40 52 26 60" fill="none" stroke="#4dd2ff" stroke-width="7"/>
<path class="crit-tail-r" d="M26 60L14 52L16 64z" fill="#4dd2ff" stroke="#1a8fb8"/>
<path d="M34 28L44 34" stroke="#f2c9a0" stroke-width="3.4"/></g>`,
  },
  {
    id: 'selkie',
    fx: 'slither',
    name: 'Selkie',
    glow: '#a8b5ff',
    art: `<g stroke-linecap="round" stroke-linejoin="round">
<path class="crit-tail-r" d="M6 54L14 46L16 58z" fill="#7d86a8" stroke="#c4caff"/>
<ellipse cx="30" cy="42" rx="22" ry="10" transform="rotate(-18 30 42)" fill="#9aa3c8" stroke="#c4caff"/>
<path d="M34 50Q38 58 44 56Q42 50 40 48z" fill="#7d86a8" stroke="#c4caff"/>
<circle cx="50" cy="22" r="8" fill="#9aa3c8" stroke="#c4caff"/>
<ellipse cx="56" cy="26" rx="4.5" ry="3.4" fill="#7d86a8"/><circle cx="59" cy="25" r="1.6" fill="#222"/>
${eye(51, 20)}
<path d="M58 28l5 1M58 30l5 3" stroke="#e5e8ff" stroke-width="1"/>
<path d="M12 22l1.5 3.5 3.5 1.5-3.5 1.5L12 32l-1.5-3.5L7 27l3.5-1.5z" fill="#fff6dd"/></g>`,
  },
  {
    id: 'siren',
    fx: 'float',
    name: 'Siren',
    glow: '#ff6b8a',
    art: bird({
      body: '#6b4a78',
      edge: '#d9b8ff',
      wing: '#8a5a9a',
      human: true,
      hair: '#ff4d6d',
      tails: ['#8a5a9a', '#6b4a78', '#4a3260'],
    }),
  },
  {
    id: 'fairy',
    fx: 'float',
    name: 'Fairy',
    glow: '#b8ffea',
    art: `<g stroke-linecap="round" stroke-linejoin="round">
<g class="crit-flap"><ellipse cx="22" cy="22" rx="13" ry="6" transform="rotate(-30 22 22)" fill="#dff7ff" fill-opacity=".75" stroke="#9ad7ff"/>
<ellipse cx="22" cy="36" rx="10" ry="5" transform="rotate(25 22 36)" fill="#dff7ff" fill-opacity=".6" stroke="#9ad7ff"/></g>
<path d="M30 28L24 50L40 50L36 28z" fill="#fff" stroke="#c4b8ff"/>
<path d="M28 50l-2 7M36 50l2 7" stroke="#f2c9a0" stroke-width="2.4"/>
<path d="M33 28Q30 20 34 18" stroke="#f2c9a0" stroke-width="4"/>
<circle cx="34" cy="16" r="6" fill="#f2c9a0" stroke="#c9906a"/>
<path d="M28 18Q26 6 36 8Q42 8 42 14Q36 10 32 16z" fill="#7a4ac8"/>${eye(36, 16)}
<path d="M36 32L50 22" stroke="#c9906a" stroke-width="2"/>
<path d="M54 14l1.8 4 4 1.8-4 1.8-1.8 4-1.8-4-4-1.8 4-1.8z" fill="#ffe14d"/></g>`,
  },
  {
    id: 'swan-maiden',
    fx: 'float',
    name: 'Swan Maiden',
    glow: '#e5e8ff',
    art: `<g stroke-linecap="round" stroke-linejoin="round">
<path class="crit-flap" d="M30 42Q20 20 4 22Q14 28 12 34Q20 34 20 42z" fill="#fff" stroke="#b8c4ff"/>
<path d="M12 44Q16 56 34 54Q50 52 48 40Q40 46 30 44Q22 40 12 44z" fill="#fff" stroke="#b8c4ff"/>
<path d="M44 44Q54 40 50 28Q46 20 50 14" fill="none" stroke="#fff" stroke-width="6"/>
<path d="M44 44Q54 40 50 28Q46 20 50 14" fill="none" stroke="#b8c4ff" stroke-width=".8"/>
<circle cx="51" cy="12" r="5" fill="#fff" stroke="#b8c4ff"/>
<path d="M55 11L62 14L55 16z" fill="#ff9d4d"/>${eye(52, 11)}
<path d="M47 8l2-4 2 3 2-3 2 4z" fill="#ffd24d" stroke="#ffb000" stroke-width=".6"/></g>`,
  },
  {
    id: 'lamia',
    fx: 'slither',
    name: 'Lamia',
    glow: '#7dff5a',
    art: `<g stroke-linecap="round" stroke-linejoin="round">
<path d="M35 40C30 50 50 50 42 57C34 63 14 58 6 61" fill="none" stroke="#2a7a2a" stroke-width="10"/>
<path d="M35 40C30 50 50 50 42 57C34 63 14 58 6 61" fill="none" stroke="#7dff5a" stroke-width="7"/>
<path d="M35 40C30 50 50 50 42 57C34 63 14 58 6 61" fill="none" stroke="#2a7a2a" stroke-width="1.4" stroke-dasharray="1 4"/>
<path d="M36 8Q22 14 28 34Q32 22 40 18z" fill="#2a9a4a"/>
<path d="M30 24Q26 36 30 42L40 42Q42 30 40 24z" fill="#f2c9a0" stroke="#c9906a"/>
<path d="M30 36L40 36L40 40L30 40z" fill="#2a9a4a"/>
<circle cx="38" cy="16" r="6" fill="#f2c9a0" stroke="#c9906a"/>
<path d="M32 14Q36 6 44 12Q40 10 34 16z" fill="#2a9a4a"/>
<ellipse cx="40.5" cy="16" rx="1.6" ry="1.2" fill="#ffe14d"/>
<path d="M44 19l6 1l-3-3" stroke="#ff4d4d" stroke-width="1" fill="none"/>
<path d="M34 28L44 34" stroke="#f2c9a0" stroke-width="3.4"/></g>`,
  },
  {
    id: 'sylph',
    fx: 'float',
    name: 'Sylph',
    glow: '#cfe8ff',
    art: `<g stroke-linecap="round" stroke-linejoin="round" fill="none">
<path d="M6 30Q16 24 24 30T40 30" stroke="#cfe8ff" stroke-width="1.8"/>
<path d="M4 40Q16 34 26 40T46 40" stroke="#9ad7ff" stroke-width="1.8"/>
<path d="M10 50Q20 44 28 50T44 52" stroke="#cfe8ff" stroke-width="1.8"/>
<g class="crit-flap"><path d="M30 24Q16 8 12 18Q14 26 30 28z" fill="#cfe8ff" fill-opacity=".7" stroke="#9ad7ff"/></g>
<path d="M36 26Q30 42 20 56Q36 52 44 40Q46 32 42 26z" fill="#e8f4ff" fill-opacity=".9" stroke="#9ad7ff"/>
<circle cx="38" cy="18" r="6" fill="#f2c9a0" stroke="#c9906a"/>
<path d="M32 18Q32 8 42 10Q46 14 44 20Q40 12 34 20z" fill="#9ad7ff" stroke="none"/>${eye(40, 18)}</g>`,
  },
]

export const CRITTERS_BY_ID = Object.fromEntries(CRITTERS.map((c) => [c.id, c]))
// Off by default so a first-time visitor sees a clean, professional page;
// the Critters button in the nav still lets anyone invite them in.
export const DEFAULT_CRITTERS = []
