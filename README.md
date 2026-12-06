# Val Wenie B. Macua — Portfolio

A React + Vite + Tailwind CSS single-page portfolio: midnight-navy surfaces with a
royal-blue → cyan accent, Plus Jakarta Sans type, a looping motion-video hero, a left-hand
icon sidebar (Home / Projects / Services / About / Contact), Phosphor icons, and a sliding
tool/tech marquee.

## Colours

All colours are Tailwind tokens in `tailwind.config.js` (`ink`, `panel`, `line`, `accent`,
`accent2`, `cream`, `muted`…). Change them there and the whole site follows. Glows that need
transparency use `rgba(79,140,255,…)`, which is `accent`. Shared button and card styles
(`btn-primary`, `btn-ghost`, `card`, `eyebrow`, `text-gradient`) live in `src/index.css`.

## Motion video

The hero (and, dimmed, the contact section) plays `src/assets/video/hero-loop.webm` / `.mp4`
through `src/components/MotionVideo.jsx`. It's muted and loops, plays only while on screen,
and shows the still `hero-poster.jpg` to visitors with reduced motion or data saver on.

The clip (aurora light, a slowly drifting constellation of connected dots, and floating
particles) is generated, not stock footage. Both video layers use a gentle parallax
(`src/hooks/useParallax.js`). To re-render it (say after changing the palette):

```bash
pip install numpy imageio-ffmpeg
python scripts/make_hero_video.py src/assets/video
```

To use your own footage instead, replace those files (keep the names), or change the imports
at the top of `MotionVideo.jsx`. Keep it short (8–15 s) and under ~2 MB.

## Editable content

Search the codebase for the word `EDIT` — every comment marked that way is a spot you should
personalize before publishing:

- `src/components/Sidebar.jsx` — GitHub / LinkedIn / Facebook links
- `src/components/Hero.jsx` — résumé link, profile photo path
- `src/components/Projects.jsx` — your real projects, descriptions, and links
- `src/components/Services.jsx` — the services you actually offer
- `src/components/Contact.jsx` — email, phone number, and the contact form's backend
- `src/components/About.jsx` — your bio copy

Your photo lives at `src/assets/profile.jpg` — replace that file (keep the same name) to swap it.
Your résumé lives at `src/assets/resume.pdf` — same deal, replace it and keep the name.
The browser-tab icon is `public/favicon.svg` (plus PNG copies for older browsers and iPhones).

## Fun extras

- **Dragons** (`src/components/DragonCursor.jsx`): three canvas dragons with articulated bat-like
  wings (they flap hard when fast and glide when cruising), scaled bodies, spine plates, legs,
  horns, glowing eyes and jaws that open when they breathe fire; one follows the cursor.
  They start hidden on every page load; the small "Show dragons" pill turns them on. The control panel (bottom-right on desktop, bottom-left on phones) can be dragged, minimized,
  or hidden, and remembers its settings in `localStorage`.
- **Critters** (`src/components/Critters.jsx`, `src/data/`): mythical animals that wander the
  screen, picked from the paw-print button in the nav. None show until picked, on every visit.
  Every creature gets shared lighting, a soft drop shadow, and body language (lean, jump
  stretch, landing squash, idle breathing). If the frame rate drops, shadows and then lighting
  switch off automatically.
- **Easter egg** (`src/components/KonamiEgg.jsx`): ↑ ↑ ↓ ↓ ← → ← → B A (or tap the footer
  copyright 5 times on a phone) for a confetti shower that summons the dragons and critters.
- **Confetti** (`src/lib/confetti.js`): also bursts from the Call / Email / Save contact buttons.
- **Drop** (`src/lib/gravityDrop.js`): a faint "drop" button under the portrait makes the profile
  card fall and the headline letters tumble down and pile up (push them with the mouse).
  Click "put it back" or press Escape to restore. Hidden for reduced-motion visitors.

Both switch off automatically for visitors who have "reduce motion" turned on.

## Project layout

- `src/components/` — one file per section / widget
- `src/components/WordReveal.jsx` — word-by-word heading reveal (used by `SectionHeader` and the hero)
- `src/hooks/` — `useReveal` (scroll-in animations), `useParallax`, `useCountUp`, `useModal` (shared
  Escape / scroll-lock / focus handling for every pop-up)
- `src/data/` — critter definitions and their drawing "rigs"
- `src/assets/` — images and the résumé (only files that are imported get bundled)

## Run it locally

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`.

## Build for production

```bash
npm run build
```

Outputs a static site into `dist/`.

## Deploy

This is a static site once built, so any static host works:

- **Render** (config included in `render.yaml`): in the Render dashboard choose
  **New + → Blueprint**, pick this repo, and click **Apply**. It creates a free static site
  (`npm ci && npm run build`, publishing `dist/`, Node 22) with long-term caching for
  `/assets/*`. Every push to `main` redeploys automatically.
- **Vercel**: import the repo at vercel.com/new — it auto-detects Vite, no config needed.
- **Netlify**: `npm run build`, then drag the `dist/` folder into app.netlify.com/drop, or
  connect the repo with build command `npm run build` and publish directory `dist`.
- **GitHub Pages**: run `npm run build`, then publish the `dist/` folder to a `gh-pages` branch
  (e.g. with the `gh-pages` npm package), and set the Pages source to that branch.

## Stack

- React 18 + Vite 5
- Tailwind CSS 3
- @phosphor-icons/react
- Google Fonts: Poppins
