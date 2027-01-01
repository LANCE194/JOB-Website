import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  GithubLogo,
  HourglassMedium,
  ArrowUpRight,
  Eye,
  X,
  CaretLeft,
  CaretRight,
  ImageSquare,
  Play,
} from '@phosphor-icons/react'
import useReveal from '../hooks/useReveal'
import useModal from '../hooks/useModal'
import SectionHeader from './SectionHeader'

// EDIT: these screenshots live in src/assets/attendtrack/ — same pattern as
// the profilePhoto import in Hero.jsx. Add/remove imports here, then
// add/remove the matching entry in the images array below.
import attendtrack01 from '../assets/attendtrack/01-login.png'
import attendtrack02 from '../assets/attendtrack/02-dashboard-admin.png'
import attendtrack03 from '../assets/attendtrack/03-dashboard-secretary.png'
import attendtrack04 from '../assets/attendtrack/04-calendar.png'
import attendtrack05 from '../assets/attendtrack/05-contributions.png'
import attendtrack06 from '../assets/attendtrack/06-dashboard-treasurer.png'
import attendtrack07 from '../assets/attendtrack/07-analytics.png'
import attendtrack08 from '../assets/attendtrack/08-about.png'
import pcbuilder01 from '../assets/pcbuilder/01-3d-build.jpg'
import pcbuilder02 from '../assets/pcbuilder/02-level-1.jpg'
import pcbuilder03 from '../assets/pcbuilder/03-full-setup.jpg'
import pcbuilder04 from '../assets/pcbuilder/04-2d-wiring.jpg'
import pcbuilder05 from '../assets/pcbuilder/05-levels.jpg'
import dinknest01 from '../assets/dinknest/01-cover.jpg'
import dinknest02 from '../assets/dinknest/02-home.jpg'
import dinknest03 from '../assets/dinknest/03-schedule.jpg'
import dinknest04 from '../assets/dinknest/04-courts.jpg'
import dinknest05 from '../assets/dinknest/05-login.jpg'
import dinknest06 from '../assets/dinknest/06-contact.jpg'
import barangay01 from '../assets/barangay/01-cover.jpg'
import stockpilot01 from '../assets/stockpilot/01-cover.jpg'
import clinicflow01 from '../assets/clinicflow/01-cover.jpg'
import hulmara01 from '../assets/hulmara/hulmara-01-cover.jpg'
import hulmara02 from '../assets/hulmara/hulmara-02-welcome-about.jpg'
import hulmara03 from '../assets/hulmara/hulmara-03-login.jpg'
import hulmara04 from '../assets/hulmara/hulmara-04-signup.jpg'
import hulmara05 from '../assets/hulmara/hulmara-05-home.jpg'
import hulmara06 from '../assets/hulmara/hulmara-06-video-editor.jpg'
import hulmara07 from '../assets/hulmara/hulmara-07-image-editor.jpg'

// EDIT: replace this list with your real projects — title, description, stack, and links.
// Any project with an `images` array gets a slideshow thumbnail plus a "View" button
// that opens the screenshots full-size. Projects without images show a placeholder
// so every card keeps the same layout.
const PROJECTS = [
  {
    title: 'AttendTrack — IVVHOA Attendance & Dues System',
    description:
      'Attendance and dues management for a village homeowners association: QR check-in passes, live meeting attendance, contributions and penalties, analytics, and role-based dashboards for officers and homeowners. Runs offline-first on desktop and on the web; the live demo has one-click sample accounts.',
    stack: ['Electron', 'React', 'Node.js', 'SQLite'],
    // public visitor demo: sample data, one-click demo accounts on the login page
    liveUrl: 'https://ivvhoa-demo.onrender.com/',
    // EDIT: screenshots cycle through automatically as a slideshow. Drop the
    // image files into src/assets/attendtrack/, add an import for each one
    // at the top of this file (see above), then list the imported variables
    // here in slide order.
    images: [
      attendtrack01,
      attendtrack02,
      attendtrack03,
      attendtrack04,
      attendtrack05,
      attendtrack06,
      attendtrack07,
      attendtrack08,
    ],
    codeUrl: 'https://github.com/LANCE194/IVVHOA-project',
  },
  {
    title: 'DinkNest — Pickleball Club Platform',
    description:
      'A court-booking and club platform for a pickleball venue: a live per-court schedule, peak and off-peak rates, player accounts, events and tournaments, installable on phones as a PWA.',
    stack: ['React', 'React Router', 'Node.js', 'PWA'],
    liveUrl: 'https://dinknest-1.onrender.com/',
    // src/assets/dinknest/: designed cover first, then real screens (home,
    // schedule, courts and rates, player login, contact form).
    images: [dinknest01, dinknest02, dinknest03, dinknest04, dinknest05, dinknest06],
    // EDIT: add `codeUrl: 'https://github.com/...'` to show a "View source" link.
  },
  {
    title: 'Barangay Resident Information Management System',
    description:
      'A web platform that digitizes barangay-level resident records for Philippine local government units, replacing paper logs with searchable, structured data.',
    stack: ['Electron', 'JavaScript', 'SQLite'],
    // EDIT: add `codeUrl: 'https://github.com/...'` to show a "View source" link
    // (left out until the repo is public, so the card has no dead link).
    // designed cover image (not a real screenshot yet): swap in real screenshots
    // from src/assets/barangay/ once the app is deployed.
    images: [barangay01],
    // shows a "Soon to be deployed" badge; replace with `liveUrl` once it's live
    status: 'Soon to be deployed',
  },
  {
    title: 'PC Builder Game',
    description:
      'An interactive PC-building game where you assemble a computer piece by piece in 3D and 2D views, plug in the cables, and clear quest levels.',
    stack: ['React', 'three.js', 'Node.js', 'SQLite'],
    liveUrl: 'https://pc-builder-game.vercel.app/',
    // screenshots live in src/assets/pcbuilder/ (3D build, a quest level, full desk
    // setup, 2D wiring view, level map). Same pattern as AttendTrack above.
    images: [pcbuilder01, pcbuilder02, pcbuilder03, pcbuilder04, pcbuilder05],
    // EDIT: add a GitHub repo URL here to show a "View source" link too.
  },
  {
    title: 'StockPilot — Inventory & Sales Analytics',
    description:
      'An inventory and sales dashboard for small retailers: real-time stock levels, sales trends, and automatic low-stock alerts so shelves never run empty.',
    stack: ['Python', 'Django', 'PostgreSQL', 'Chart.js'],
    // designed cover image; swap in real screenshots as the build progresses
    images: [stockpilot01],
    status: 'On going project',
  },
  {
    title: 'ClinicFlow — Clinic Appointments & Records',
    description:
      'An appointment and patient-records system for small clinics: online booking, a live patient queue per doctor, SMS reminders, and secure medical records.',
    stack: ['Python', 'Django', 'Django REST Framework', 'Celery'],
    images: [clinicflow01],
    status: 'On going project',
  },
  {
    title: 'HULMARA — AI Video and Image Studio',
    description:
      'A planned desktop app that brings video and image editing into one place, with AI tools that suggest cuts, captions and layouts for the user to approve. Made for creators and small businesses, with manual editing available without an account and projects kept in clearly named folders on the drive they choose.',
    stack: ['Electron', 'React', 'TypeScript', 'MariaDB', 'FFmpeg', 'Claude API'],
    // designed cover first, then sample screens from the proposal (not real screenshots yet)
    images: [hulmara01, hulmara02, hulmara03, hulmara04, hulmara05, hulmara06, hulmara07],
    status: 'In planning',
  },
]

// EDIT: add `{ title, note }` entries here to show dashed "developing soon"
// placeholder cards after the projects above.
const COMING_SOON = []

// Every card gets the same width: 1 per row on phones, 2 from ~900px, 3 on wide
// screens. Rows are centered, so a short last row sits in the middle.
const CARD_WIDTH =
  'w-full min-w-0 min-[900px]:w-[calc((100%_-_1.55rem)/2)] xl:w-[calc((100%_-_3.1rem)/3)]'

// Full-screen screenshot viewer. Rendered in a portal because the project cards
// are transformed (tilt), which would otherwise trap a fixed-position modal.
function ImageViewer({ images, title, startIndex, onClose }) {
  const [index, setIndex] = useState(startIndex)
  const touchX = useRef(null)
  const dialogRef = useModal(true, onClose) // Escape, scroll lock, focus handling
  const total = images.length

  const prev = useCallback(() => setIndex((i) => (i - 1 + total) % total), [total])
  const next = useCallback(() => setIndex((i) => (i + 1) % total), [total])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prev, next])

  const navBtn =
    'absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-ink/80 text-cream backdrop-blur transition-colors duration-300 hover:border-accent hover:text-accent'

  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} screenshots`}
      onClick={onClose}
      onPointerMove={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[80] flex outline-none items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-5xl flex-col gap-3 animate-popIn"
      >
        <div className="flex items-center justify-between gap-4">
          <p className="min-w-0 truncate text-sm font-medium text-cream">{title}</p>
          <div className="flex shrink-0 items-center gap-3">
            <span className="text-xs text-muted">
              {index + 1} / {total}
            </span>
            <button
              data-autofocus
              type="button"
              onClick={onClose}
              aria-label="Close viewer"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-ink/80 text-cream transition-colors duration-300 hover:border-accent hover:text-accent"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div
          className="relative"
          onTouchStart={(e) => {
            touchX.current = e.touches[0].clientX
          }}
          onTouchEnd={(e) => {
            if (touchX.current == null) return
            const dx = e.changedTouches[0].clientX - touchX.current
            touchX.current = null
            if (Math.abs(dx) > 50) (dx < 0 ? next : prev)() // swipe to change slide
          }}
        >
          <img
            src={images[index]}
            alt={`${title} screenshot ${index + 1}`}
            className="max-h-[70svh] w-full rounded-xl border border-accent/40 bg-black/40 object-contain shadow-2xl shadow-black/60"
          />
          {total > 1 && (
            <>
              <button type="button" onClick={prev} aria-label="Previous screenshot" className={`${navBtn} left-2`}>
                <CaretLeft size={18} />
              </button>
              <button type="button" onClick={next} aria-label="Next screenshot" className={`${navBtn} right-2`}>
                <CaretRight size={18} />
              </button>
            </>
          )}
        </div>

        {total > 1 && (
          <div className="flex flex-wrap justify-center">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to screenshot ${i + 1}`}
                onClick={() => setIndex(i)}
                className="group/dot flex h-6 w-5 items-center justify-center"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                    i === index ? 'bg-accent' : 'bg-white/30 group-hover/dot:bg-white/60'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

// Screenshot slideshow thumbnail with dot navigation and a "View" button.
// Slides crossfade with a slow zoom on the active one, and the slideshow pauses
// while hovered so a visitor can actually read the screen they're looking at.
// Clicking the thumbnail or the button opens the full-size viewer.
function ProjectThumbnail({ images, title }) {
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  // only mount screenshots once they're about to be shown (current + next),
  // so a card doesn't download all of them up front
  const [mounted, setMounted] = useState(Math.min(2, images.length))
  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    setMounted((n) => Math.min(images.length, Math.max(n, active + 2)))
  }, [active, images.length])

  useEffect(() => {
    if (images.length <= 1 || open || hovered) return undefined
    const id = setInterval(() => {
      setActive((prev) => (prev + 1) % images.length)
    }, 3500)
    return () => clearInterval(id)
  }, [images.length, open, hovered])

  return (
    <>
      <div
        className="relative mb-5 aspect-video w-full cursor-zoom-in"
        onClick={() => setOpen(true)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="relative h-full w-full overflow-hidden rounded-xl border border-line bg-black/30">
          <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]">
            {images.slice(0, mounted).map((src, i) => (
              <img
                key={src}
                src={src}
                alt={i === active ? `${title} screenshot ${i + 1}` : ''}
                aria-hidden={i !== active}
                loading="lazy"
                decoding="async"
                className={`fx-kenburns absolute inset-0 h-full w-full object-cover object-top ${
                  i === active ? 'scale-[1.06] opacity-100' : 'scale-100 opacity-0'
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          aria-label={`View ${title} screenshots`}
          onClick={(e) => {
            e.stopPropagation()
            setOpen(true)
          }}
          className="absolute right-2 top-2 z-30 flex items-center gap-1.5 rounded-full border border-accent/40 bg-ink/80 px-3 py-1.5 text-xs font-medium text-accent backdrop-blur transition-colors duration-300 hover:bg-accent hover:text-ink"
        >
          <Eye size={14} weight="bold" />
          View
        </button>

        {images.length > 1 && (
          <div className="absolute bottom-0 left-1/2 z-30 flex -translate-x-1/2">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Show screenshot ${i + 1}`}
                onClick={(e) => {
                  e.stopPropagation()
                  setActive(i)
                }}
                className="group/dot flex h-6 w-4 items-center justify-center"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                    i === active ? 'bg-accent' : 'bg-white/30 group-hover/dot:bg-white/60'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {open && <ImageViewer images={images} title={title} startIndex={active} onClose={close} />}
    </>
  )
}

// For live projects without screenshots yet: an inviting "try it" panel (same
// footprint as a thumbnail) that opens the live site, instead of a dead placeholder.
function LivePreview({ url, title }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Try ${title} live`}
      className="group/try relative mb-5 flex aspect-video w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border border-accent/30 bg-[radial-gradient(circle_at_50%_40%,rgba(79,140,255,0.16),transparent_65%)] text-cream"
    >
      {/* faint grid so it reads like a screen, not an empty box */}
      <span
        aria-hidden
        className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(currentColor_1px,transparent_1px),linear-gradient(90deg,currentColor_1px,transparent_1px)] [background-size:22px_22px]"
      />
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-accent text-ink shadow-[0_0_30px_-4px_rgba(79,140,255,0.8)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/try:scale-110">
        <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-accent/40 [animation-duration:2s]" />
        <Play size={22} weight="fill" className="relative translate-x-0.5" />
      </span>
      <span className="relative flex items-center gap-1 text-sm font-semibold">
        Try it live
        <ArrowUpRight size={14} weight="bold" className="transition-transform duration-300 group-hover/try:-translate-y-0.5 group-hover/try:translate-x-0.5" />
      </span>
    </a>
  )
}

// Same footprint as a real thumbnail so cards without screenshots still line up.
function ThumbnailPlaceholder() {
  return (
    <div className="mb-5 flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-black/20 text-muted">
      <ImageSquare size={28} className="text-accent/70" />
      <span className="text-xs">Preview coming soon</span>
    </div>
  )
}

function ProjectCard({ project, index }) {
  const [ref, inView] = useReveal({ threshold: 0.15 })

  // Tilt + glow are written straight to CSS variables, so moving the mouse
  // doesn't re-render the card (and its slideshow) on every pointer event.
  const setVars = (el, vars) => Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v))
  const [settled, setSettled] = useState(false)

  const handleMove = (e) => {
    if (e.pointerType !== 'mouse') return // no tilt/glow on touch
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    setVars(e.currentTarget, {
      '--rx': `${(py - 0.5) * -8}deg`,
      '--ry': `${(px - 0.5) * 8}deg`,
      '--gx': `${px * 100}%`,
      '--gy': `${py * 100}%`,
    })
  }

  return (
    <article
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={(e) => setVars(e.currentTarget, { '--rx': '0deg', '--ry': '0deg' })}
      // once revealed, drop the stagger delay so the tilt reacts instantly
      onTransitionEnd={(e) => e.target === e.currentTarget && inView && setSettled(true)}
      style={{
        transitionDelay: inView && !settled ? `${index * 90}ms` : '0ms',
        // perspective() has to be part of the transform itself: a `perspective`
        // property only affects children, which left the tilt looking flat.
        transform: inView
          ? 'perspective(900px) translateY(0) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))'
          : 'perspective(900px) translateY(24px)',
        opacity: inView ? 1 : 0,
      }}
      className={`card group flex ${CARD_WIDTH} flex-col justify-between overflow-hidden p-5 sm:p-6 transition-all duration-500 ease-out hover:border-accent/50 hover:shadow-[0_24px_60px_-30px_rgba(79,140,255,0.55)]`}
    >
      {/* cursor-following glow, unique to project cards */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(220px circle at var(--gx, 50%) var(--gy, 50%), rgba(79,140,255,0.08), transparent 70%)',
        }}
      />
      <div aria-hidden className="fx-shine-wrap rounded-2xl"><span className="fx-shine" /></div>
      <div className="relative">
        {project.images ? (
          <ProjectThumbnail images={project.images} title={project.title} />
        ) : project.liveUrl ? (
          <LivePreview url={project.liveUrl} title={project.title} />
        ) : (
          <ThumbnailPlaceholder />
        )}
        {project.liveUrl && (
          // "it's live" badge: tells a visitor at a glance there's something to click
          <span className="pointer-events-none absolute left-3 top-3 z-30 flex items-center gap-1.5 rounded-full border border-accent/40 bg-ink/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-accent backdrop-blur">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
            Live
          </span>
        )}
        {!project.liveUrl && project.status && (
          // "coming soon" counterpart of the Live badge, in amber so it doesn't read as live
          <span className="pointer-events-none absolute left-3 top-3 z-30 flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-ink/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300 backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
            {project.status}
          </span>
        )}
        <h3 className="break-words text-lg font-semibold text-cream">{project.title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-muted">{project.description}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {project.stack.map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-line px-3 py-1 text-[11px] text-muted transition-colors duration-300 group-hover:border-accent/40 group-hover:text-cream"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      <div className="relative mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-5">
        {!project.liveUrl && project.status && (
          <span className="flex items-center gap-2 rounded-full border border-amber-300/30 px-3.5 py-1.5 text-sm font-medium text-amber-300">
            <HourglassMedium size={16} className="transition-transform duration-500 group-hover:rotate-180" />
            {project.status}
          </span>
        )}
        {project.liveUrl && (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${project.title} live demo`}
            // the card's main call to action: filled pill with a sheen sweep
            className="btn-primary group/live !px-4 !py-2"
          >
            <span aria-hidden className="fx-sheen" />
            <span className="relative">Live demo</span>
            <ArrowUpRight size={16} weight="bold" className="relative transition-transform duration-300 group-hover/live:-translate-y-0.5 group-hover/live:translate-x-0.5" />
          </a>
        )}
        {project.codeUrl && (
          <a
            href={project.codeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View ${project.title} source on GitHub`}
            className="flex items-center gap-1.5 text-sm font-medium text-muted transition-all duration-300 hover:text-accent"
          >
            <GithubLogo size={18} className="transition-transform duration-300 group-hover:rotate-12" />
            View source
          </a>
        )}
      </div>
    </article>
  )
}

function ComingSoonCard({ title, note, index }) {
  const [ref, inView] = useReveal({ threshold: 0.15 })

  return (
    <article
      ref={ref}
      style={{
        transitionDelay: inView ? `${index * 90}ms` : '0ms',
        transform: inView ? 'translateY(0)' : 'translateY(24px)',
        opacity: inView ? 1 : 0,
      }}
      className={`group flex ${CARD_WIDTH} flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-line bg-panel/40 p-6 text-center transition-all duration-500 ease-out hover:border-accent/50`}
    >
      {/* soft pulsing ring around the icon signals "in progress" without being loud */}
      <div className="relative flex h-12 w-12 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-accent/10 animate-pulseRing" />
        <HourglassMedium size={22} className="relative text-accent transition-transform duration-500 group-hover:rotate-180" />
      </div>

      <div>
        <p className="text-base font-medium text-cream">{title}</p>
        <p className="mt-2 text-sm text-muted">{note}</p>
      </div>

      {/* three-dot "working on it" animation */}
      <div className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent" />
      </div>

      <span className="rounded-full border border-accent/30 px-3 py-1 text-[11px] font-medium tracking-wide text-accent">
        Developing soon
      </span>
    </article>
  )
}

export default function Projects() {
  return (
    <section id="projects" className="px-5 py-20 sm:px-6 sm:py-28 md:px-14 lg:px-20">
      <SectionHeader
        index="01"
        eyebrow="Selected work"
        title="Real projects, built end to end"
        lead="A few builds that show how I move from a data or process problem to a working product."
        className="mb-12 sm:mb-16"
      />

      <div className="mx-auto flex max-w-7xl flex-wrap justify-center gap-6">
        {PROJECTS.map((project, index) => (
          <ProjectCard key={project.title} project={project} index={index} />
        ))}
        {COMING_SOON.map((item, index) => (
          <ComingSoonCard key={item.title} {...item} index={PROJECTS.length + index} />
        ))}
      </div>
    </section>
  )
}
