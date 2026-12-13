import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ArrowRight, ArrowDown, ArrowUp, FileArrowDown, PaperPlaneTilt, Wrench, CheckCircle } from '@phosphor-icons/react'
import profilePhoto from '../assets/profile.jpg'
import resumePdf from '../assets/resume.pdf'
import useCountUp from '../hooks/useCountUp'
import Magnetic from './Magnetic'
import MotionVideo from './MotionVideo'
import WordReveal from './WordReveal'
import useParallax from '../hooks/useParallax'
import { startDrop } from '../lib/gravityDrop'

// staggered entrance: each piece of the hero rises (and unblurs) a beat after the one before
const rise = (ms) => ({ className: 'animate-riseIn', style: { animationDelay: `${ms}ms` } })

// EDIT: the roles that cycle in the typing line
// EDIT: the headline; the gradient phrase "clear decisions." is added after it
const HEADLINE = 'I build software that turns raw data into'

const ROLES = ['Full Stack Developer', 'Data Analyst', 'Web Developer', 'Computer Technician']

// EDIT: the three outcomes a client gets — keep them short and concrete
const VALUE = [
  'Responsive websites & web apps',
  'Dashboards, reports & data cleanup',
  'Laptop / PC repair & data recovery',
]

// floating skill chips that drift around the portrait (positions are mobile-safe, wider on sm+)
const CHIPS = [
  { label: 'React', pos: '-left-2 top-10 sm:-left-10', delay: '0s' },
  { label: 'SQL', pos: '-right-2 top-1/3 sm:-right-8', delay: '1.2s' },
  { label: 'Data Analysis', pos: 'bottom-28 -left-2 sm:-left-12', delay: '2.4s' },
]

function useTypewriter(words, { typeSpeed = 55, deleteSpeed = 30, pause = 1400 } = {}) {
  const [text, setText] = useState('')
  const [wordIndex, setWordIndex] = useState(0)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const current = words[wordIndex % words.length]
    let timeout

    if (!deleting && text === current) {
      timeout = setTimeout(() => setDeleting(true), pause)
    } else if (deleting && text === '') {
      setDeleting(false)
      setWordIndex((i) => i + 1)
    } else {
      timeout = setTimeout(
        () => {
          setText((t) => (deleting ? current.slice(0, t.length - 1) : current.slice(0, t.length + 1)))
        },
        deleting ? deleteSpeed : typeSpeed,
      )
    }

    return () => clearTimeout(timeout)
  }, [text, deleting, wordIndex, words, typeSpeed, deleteSpeed, pause])

  return text
}

function StatCounter({ target, from = 0, suffix = '', label }) {
  const [ref, value] = useCountUp(target, { from })
  return (
    <div ref={ref}>
      <p className="text-2xl font-bold tabular-nums text-cream sm:text-3xl">
        {value}
        <span className="text-accent">{suffix}</span>
      </p>
      <p className="mt-1 text-xs text-muted">{label}</p>
    </div>
  )
}

export default function Hero({ onNavigate }) {
  const sectionRef = useRef(null)
  const spotlightRef = useRef(null)
  const photoRef = useRef(null)
  const typed = useTypewriter(ROLES)
  const bgParallax = useParallax(320)
  const photoParallax = useParallax(-140)
  // ---- "drop" easter egg: headline letters + profile card fall and pile up (lib/gravityDrop) ----
  const h1Ref = useRef(null)
  const dropRef = useRef(null)
  const overlayRef = useRef(null)
  const dropCtl = useRef(null)
  const dropBusy = useRef(false)
  const [dropped, setDropped] = useState(false)
  const [canDrop] = useState(
    () => typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const toggleDrop = async () => {
    if (dropBusy.current || !sectionRef.current) return
    if (!dropCtl.current) {
      dropCtl.current = startDrop({
        section: sectionRef.current,
        text: h1Ref.current,
        body: dropRef.current,
        overlay: overlayRef.current,
      })
      setDropped(true)
      return
    }
    dropBusy.current = true
    await dropCtl.current.restore()
    dropCtl.current = null
    dropBusy.current = false
    setDropped(false)
  }

  useEffect(() => {
    if (!dropped) return undefined
    // Escape puts everything back; a resize would misalign the pile, so it resets at once
    const onKey = (e) => e.key === 'Escape' && toggleDrop()
    const onResize = () => {
      dropCtl.current?.destroy()
      dropCtl.current = null
      setDropped(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [dropped]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => dropCtl.current?.destroy(), [])

  // flips on after the first paint so the headline's word transitions actually run
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])

  // Opens the technician service list (modal lives in Services.jsx, which listens for this event).
  const openTechServices = () => window.dispatchEvent(new CustomEvent('open-tech-services'))

  // Spotlight + photo tilt write to the DOM directly instead of React state, so moving
  // the mouse doesn't re-render the whole hero (typewriter included) on every event.
  const handleMouseMove = (e) => {
    const rect = sectionRef.current?.getBoundingClientRect()
    const el = spotlightRef.current
    if (!rect || !el) return
    el.style.setProperty('--x', `${((e.clientX - rect.left) / rect.width) * 100}%`)
    el.style.setProperty('--y', `${((e.clientY - rect.top) / rect.height) * 100}%`)
  }

  const setTilt = (x, y) => {
    if (photoRef.current) photoRef.current.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`
  }

  const handlePhotoTilt = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setTilt(py * -10, px * 12)
  }

  return (
    <section
      id="home"
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      className="relative isolate flex min-h-screen min-h-[100svh] flex-col justify-center overflow-hidden px-5 pb-20 pt-20 sm:px-6 sm:pb-24 md:px-14 md:pt-28 lg:px-20"
    >
      {/* ---- background: motion video + legibility overlays ---- */}
      <div aria-hidden className="absolute inset-0 -z-10">
        {/* parallax layer: the video drifts slower than the page for depth. Oversized by
            half its travel so its edges never show; the fades below stay put. */}
        <div ref={bgParallax} className="absolute inset-x-0 -inset-y-[160px] will-change-transform">
          <MotionVideo opacity={0.9} />
        </div>
        {/* darken the copy side so text always reads, let the light show on the right */}
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/75 to-ink/20" />
        {/* fade into the page below */}
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-ink to-transparent" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink/80 to-transparent" />
        {/* fine dot grid for texture */}
        <div className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#f1f5fb_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        {/* cursor-following spotlight */}
        <div
          ref={spotlightRef}
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(520px circle at var(--x, 30%) var(--y, 40%), rgba(79,140,255,0.10), transparent 70%)',
          }}
        />
      </div>

      <div className="relative grid items-center gap-12 sm:gap-16 lg:grid-cols-[1.2fr_0.8fr]">
        {/* ---- copy column ---- */}
        <div>
          {/* availability badge: first thing a client should notice */}
          <div
            className={`${rise(0).className} relative mb-6 inline-flex items-center gap-2.5 overflow-hidden rounded-full border border-white/10 bg-white/[0.05] py-1.5 pl-2 pr-4 text-xs font-medium text-cream backdrop-blur-md`}
            style={rise(0).style}
          >
            <span aria-hidden className="fx-sheen opacity-30" />
            <span className="relative flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300/70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />
              </span>
              Available
            </span>
            <span className="relative">Open to freelance &amp; full-time work</span>
          </div>

          {/* name + rotating role */}
          <p
            className={`${rise(90).className} mb-4 flex min-h-[1.25rem] flex-wrap items-center gap-x-2 text-sm font-medium text-muted`}
            style={rise(90).style}
          >
            <span className="text-cream">Val Wenie B. Macua</span>
            <span aria-hidden className="h-1 w-1 rounded-full bg-muted/60" />
            <span className="inline-flex items-center text-accent">
              {typed}
              <span className="ml-0.5 inline-block h-4 w-[2px] animate-blink bg-accent" />
            </span>
          </p>

          <h1 ref={h1Ref} className="max-w-2xl text-[2.1rem] font-extrabold leading-[1.08] text-cream min-[400px]:text-[2.5rem] sm:text-6xl lg:text-[4.1rem]">
            {/* words rise in one by one on load */}
            <WordReveal text={HEADLINE} show={mounted} delay={180} stagger={70} />{' '}
            {/* key phrase: arrives last, moving gradient + a hand-drawn underline that draws in after */}
            <span
              className="relative inline-block whitespace-nowrap transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                transitionDelay: `${180 + HEADLINE.split(' ').length * 70}ms`,
                opacity: mounted ? 1 : 0,
                transform: mounted ? 'translateY(0)' : 'translateY(0.45em)',
                filter: mounted ? 'blur(0)' : 'blur(8px)',
              }}
            >
              <span className="text-gradient animate-gradientShift">clear decisions.</span>
              <svg
                aria-hidden
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                className="fx-scribble pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full text-accent2 sm:-bottom-2 sm:h-3"
              >
                <path d="M3 9 C 45 3, 120 2, 197 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" pathLength="1" />
              </svg>
            </span>
          </h1>

          <p className={`${rise(280).className} mt-7 max-w-xl text-base leading-relaxed text-muted [text-wrap:pretty] sm:text-lg`} style={rise(280).style}>
            I design and build end-to-end products — from the database to the interface — and help
            teams read their own data well enough to act on it.
          </p>

          {/* what a client gets */}
          <ul className={`${rise(360).className} mt-6 grid max-w-xl gap-2.5 `} style={rise(360).style}>
            {VALUE.map((v) => (
              <li key={v} className="flex items-center gap-2.5 text-sm text-cream/90">
                <CheckCircle size={18} weight="fill" className="shrink-0 text-accent" />
                {v}
              </li>
            ))}
          </ul>

          {/* CTAs: one primary, one secondary, then quiet text links */}
          <div className={`${rise(450).className} mt-10 flex flex-wrap items-center gap-3 sm:gap-4`} style={rise(450).style}>
            <Magnetic strength={0.3}>
              <button type="button" onClick={() => onNavigate('contact')} className="btn-primary fx-glow group">
                <span aria-hidden className="fx-sheen" />
                <span className="relative">Start a project</span>
                <PaperPlaneTilt
                  size={16}
                  weight="bold"
                  className="relative transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:-rotate-12"
                />
              </button>
            </Magnetic>
            <Magnetic>
              <button type="button" onClick={() => onNavigate('projects')} className="btn-ghost group">
                View my work
                <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </button>
            </Magnetic>
          </div>

          <div
            className={`${rise(520).className} mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm`}
            style={rise(520).style}
          >
            {/* résumé PDF is imported, so the bundler handles the path */}
            <a
              href={resumePdf}
              target="_blank"
              rel="noopener noreferrer"
              download="Val-Wenie-Macua-Resume.pdf"
              className="group inline-flex items-center gap-2 font-medium text-muted transition-colors hover:text-cream"
            >
              <FileArrowDown size={16} className="text-accent transition-transform duration-300 group-hover:translate-y-0.5" />
              Download résumé
            </a>
            <button
              type="button"
              onClick={openTechServices}
              className="group inline-flex items-center gap-2 font-medium text-muted transition-colors hover:text-cream"
            >
              <Wrench size={16} className="text-accent transition-transform duration-300 group-hover:rotate-12" />
              Computer repair services
              <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </div>

          {/* stats — count up into view */}
          <div
            className={`${rise(600).className} mt-12 grid max-w-xl grid-cols-2 gap-6 border-t border-white/10 pt-8 sm:grid-cols-3`}
            style={rise(600).style}
          >
            {/* a year reads oddly counting up from 0, so it ticks up from 2020 instead */}
            <StatCounter target={2026} from={2020} label="CS graduate, Batch 2026" />
            <StatCounter target={5} suffix="+" label="Years experience and freelance disciplines" />
            <div className="col-span-2 sm:col-span-1">
              <p className="text-2xl font-bold text-cream sm:text-3xl">Iligan City</p>
              <p className="mt-1 text-xs text-muted">Mindanao, PH · works remote</p>
            </div>
          </div>
        </div>

        {/* ---- portrait column: parallax wrapper (moves a little faster than the page)
             outside the entrance animation, whose transform would otherwise win ---- */}
        <div ref={photoParallax} className="will-change-transform">
        <div className="animate-riseIn [animation-delay:200ms]">
          {/* drop wrapper: gravityDrop moves this when the card falls */}
          <div ref={dropRef}>
          <div
            className="relative mx-auto max-w-[18rem] [perspective:1000px] sm:max-w-sm"
            onMouseMove={handlePhotoTilt}
            onMouseLeave={() => setTilt(0, 0)}
          >
            {/* soft halo behind the card */}
            <div aria-hidden className="absolute -inset-8 rounded-[3rem] bg-gradient-to-br from-accent/30 via-violet/20 to-accent2/25 blur-3xl" />
            {CHIPS.map(({ label, pos, delay }) => (
              <span
                key={label}
                aria-hidden
                className={`fx-float absolute z-10 rounded-full border border-white/10 bg-ink/70 px-3 py-1.5 text-[11px] font-semibold text-cream shadow-lg shadow-black/40 backdrop-blur-md ${pos}`}
                style={{ animationDelay: delay }}
              >
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-accent2 align-middle" />
                {label}
              </span>
            ))}
            {/* gradient hairline frame */}
            <div className="relative rounded-[2rem] bg-gradient-to-br from-accent/70 via-white/10 to-accent2/60 p-px">
              <div
                ref={photoRef}
                className="relative overflow-hidden rounded-[calc(2rem-1px)] bg-panel transition-[transform,box-shadow] duration-200 ease-out will-change-transform hover:shadow-[0_24px_70px_-20px_rgba(79,140,255,0.45)]"
              >
                {/* EDIT: swap src/assets/profile.jpg for an updated headshot any time */}
                <img
                  src={profilePhoto}
                  alt="Portrait of Val Wenie B. Macua"
                  fetchpriority="high"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-ink/60 px-4 py-3 backdrop-blur-md">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-cream">Val Wenie B. Macua</p>
                    <p className="truncate text-xs text-muted">Full Stack Developer &amp; Data Analyst</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-gradient-to-r from-accent to-accent2 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink">
                    For hire
                  </span>
                </div>
              </div>
            </div>
          </div>
          </div>

          {/* the hidden "drop" button: faint until hovered, stays put while the card falls */}
          {canDrop && (
            <div className="relative z-30 mt-7 flex justify-center">
              <button
                type="button"
                onClick={toggleDrop}
                aria-pressed={dropped}
                aria-label={dropped ? 'Put the letters and profile back' : 'Drop the headline letters and profile (just for fun)'}
                className={`group inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.3em] transition-all duration-300 ${
                  dropped
                    ? 'border border-accent/50 bg-ink/90 text-accent opacity-100 shadow-[0_0_24px_-6px_rgba(79,140,255,0.7)] backdrop-blur-md'
                    : 'border border-transparent text-muted opacity-30 hover:border-white/10 hover:opacity-100 focus-visible:opacity-100'
                }`}
              >
                {dropped ? 'put it back' : 'drop'}
                {dropped ? (
                  <ArrowUp size={11} weight="bold" className="transition-transform duration-300 group-hover:-translate-y-0.5" />
                ) : (
                  <ArrowDown size={11} weight="bold" className="transition-transform duration-300 group-hover:translate-y-0.5" />
                )}
              </button>
            </div>
          )}
        </div>
        </div>
      </div>

      {/* falling letters live here while dropped (above the content, never blocks clicks) */}
      <div ref={overlayRef} aria-hidden className="pointer-events-none absolute inset-0 z-20" />

      {/* scroll hint — only shown where there's room (see animations.css) */}
      <div aria-hidden className="fx-scroll-hint pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-muted">
        <span className="flex h-8 w-5 justify-center rounded-full border border-muted/60 pt-1.5">
          <span className="h-1.5 w-1 animate-bounce rounded-full bg-accent" />
        </span>
        Scroll
      </div>
    </section>
  )
}
