import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, FileArrowDown, PaperPlaneTilt, Wrench, Briefcase } from '@phosphor-icons/react'
import profilePhoto from '../assets/profile.jpg'
import resumePdf from '../assets/resume.pdf'
import useCountUp from '../hooks/useCountUp'
import Magnetic from './Magnetic'

// staggered entrance: each piece of the hero rises in a beat after the one before
const rise = (ms) => ({ className: 'animate-riseIn', style: { animationDelay: `${ms}ms` } })

// EDIT: the roles that cycle in the typing line under the eyebrow label
const ROLES = ['Full Stack Developer', 'Data Analyst', 'Web Developer', 'Computer Technician']

// floating skill chips that drift around the portrait (positions are mobile-safe, wider on sm+)
const CHIPS = [
  { label: 'React', pos: '-left-1 top-10 sm:-left-8', delay: '0s' },
  { label: 'SQL', pos: '-right-1 top-1/3 sm:-right-8', delay: '1.2s' },
  { label: 'Data Analysis', pos: 'bottom-24 -left-1 sm:-left-10', delay: '2.4s' },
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
      <p className="text-2xl font-semibold text-accent">
        {value}
        {suffix}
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
      className="relative flex min-h-screen min-h-[100svh] flex-col justify-center overflow-hidden px-5 pb-16 pt-20 sm:px-6 sm:pb-20 md:px-14 md:pt-28 lg:px-20"
    >
      {/* cursor-following spotlight — subtle, follows the pointer across the whole hero */}
      <div
        ref={spotlightRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            'radial-gradient(480px circle at var(--x, 50%) var(--y, 50%), rgba(61,255,138,0.08), transparent 70%)',
        }}
      />
      {/* ambient glow, single deliberate motion element */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 top-20 h-56 w-56 rounded-full sm:-right-24 sm:h-80 sm:w-80 bg-accent/10 blur-3xl animate-floatSlow"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-20 bottom-10 h-48 w-48 rounded-full bg-accent/5 blur-3xl animate-floatSlow [animation-delay:-3s]"
      />

      <div className="relative grid items-center gap-10 sm:gap-14 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Copy column */}
        <div>
          {/* Availability badge — tells clients you're open for work; a soft shimmer
              sweeps across it every few seconds so it's the first thing noticed */}
          <div
            className={`${rise(0).className} relative mb-4 inline-flex items-center gap-2 overflow-hidden rounded-full border border-accent/30 bg-accent/5 px-3 py-1 text-[11px] font-medium text-accent`}
            style={rise(0).style}
          >
            <span aria-hidden className="fx-sheen opacity-40" />
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            Open to freelance &amp; full-time work
          </div>
          {/* Rotating-role typing line */}
          <p
            className={`${rise(90).className} mb-5 flex h-5 items-center text-sm font-medium text-accent`}
            style={rise(90).style}
          >
            {typed}
            <span className="ml-0.5 inline-block h-4 w-[2px] animate-blink bg-accent" />
          </p>
          <h1
            className={`${rise(180).className} max-w-xl bg-gradient-to-r from-cream via-cream to-accent bg-[length:200%_auto] bg-clip-text text-3xl font-semibold leading-[1.15] text-transparent min-[400px]:text-4xl sm:text-5xl lg:text-[3.4rem]`}
            style={rise(180).style}
          >
            Val Wenie B. Macua builds software that turns raw data into{' '}
            {/* key phrase: its own moving gradient + a hand-drawn underline that draws in
                once the hero has settled. It carries its own bg-clip-text because
                positioned children drop out of the parent's text clip. */}
            <span className="relative inline-block whitespace-nowrap bg-gradient-to-r from-accent via-cream to-accent bg-[length:200%_auto] bg-clip-text text-transparent animate-gradientShift">
              clear decisions.
              <svg
                aria-hidden
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                className="fx-scribble pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full text-accent sm:-bottom-2 sm:h-3"
              >
                <path d="M3 9 C 45 3, 120 2, 197 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" pathLength="1" />
              </svg>
            </span>
          </h1>
          <p className={`${rise(280).className} mt-6 max-w-md text-base leading-relaxed text-muted`} style={rise(280).style}>
            I design and build end-to-end products — from the database to the interface — and
            help teams read their own data well enough to act on it.
          </p>

          {/* Computer technician description */}
          <div className={`${rise(360).className} mt-5 max-w-md border-l-2 border-accent/60 pl-4`} style={rise(360).style}>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              <Wrench size={14} weight="bold" />
              Computer technician
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Fast, reliable tech care you can trust. I recover data from 2.5&quot; HDD/SSD drives of
              broken laptops, deep clean laptops and PCs to prevent overheating, and troubleshoot
              hardware and software issues. Quality service at an affordable price, with your data
              and devices in good hands.
            </p>
          </div>

          <div className={`${rise(450).className} mt-10 flex flex-wrap items-center gap-4`} style={rise(450).style}>
            {/* Button 1: fill-sweep animation + magnetic pull */}
            <Magnetic>
              <button
                onClick={() => onNavigate('projects')}
                className="group relative overflow-hidden rounded-full border border-accent px-7 py-3 text-sm font-medium text-accent transition-transform duration-300 hover:scale-[1.03] active:scale-[0.97]"
              >
                <span className="absolute inset-0 -translate-x-full bg-accent transition-transform duration-500 ease-out group-hover:translate-x-0" />
                <span className="relative flex items-center gap-2 transition-colors duration-500 group-hover:text-ink">
                  View my work
                  <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </button>
            </Magnetic>

            {/* Button 2: my services, jumps to the Services section */}
            <button
              onClick={() => onNavigate('services')}
              className="group relative overflow-hidden rounded-full border border-accent/60 px-7 py-3 text-sm font-medium text-cream transition-all duration-300 hover:scale-[1.03] hover:border-accent hover:text-accent active:scale-[0.97]"
            >
              <span className="relative flex items-center gap-2">
                <Briefcase size={16} weight="bold" className="transition-transform duration-300 group-hover:scale-110" />
                My services
              </span>
            </button>

            {/* Button 3: tech services, opens the technician service list */}
            <button
              onClick={openTechServices}
              className="group relative overflow-hidden rounded-full border border-accent/60 px-7 py-3 text-sm font-medium text-cream transition-all duration-300 hover:scale-[1.03] hover:border-accent hover:text-accent active:scale-[0.97]"
            >
              <span className="relative flex items-center gap-2">
                <Wrench size={16} weight="bold" className="transition-transform duration-300 group-hover:rotate-12" />
                Tech services
              </span>
            </button>

            {/* Button 4: corner-draw outline animation */}
            {/* Résumé PDF lives in src/assets/resume.pdf and is imported above, so the bundler handles the path.
                target="_blank" opens it in a new tab; the `download` attribute suggests
                a filename for the saved copy instead of using whatever the file is named on disk. */}
            <a
              href={resumePdf}
              target="_blank"
              rel="noopener noreferrer"
              download="Val-Wenie-Macua-Resume.pdf"
              className="group relative rounded-full px-7 py-3 text-sm font-medium text-cream transition-transform duration-300 hover:scale-[1.03] active:scale-[0.97]"
            >
              <span className="absolute left-0 top-0 h-3 w-3 border-l border-t border-muted transition-all duration-300 group-hover:h-full group-hover:w-full group-hover:border-accent" />
              <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-muted transition-all duration-300 group-hover:h-full group-hover:w-full group-hover:border-accent" />
              <span className="relative flex items-center gap-2">
                <FileArrowDown size={16} className="transition-transform duration-300 group-hover:translate-y-0.5" />
                Download résumé
              </span>
            </a>

            {/* Button 5: the main CTA — heartbeat glow, light sheen, magnetic pull,
                and the paper plane "takes off" on hover */}
            <Magnetic strength={0.3}>
              <button
                onClick={() => onNavigate('contact')}
                className="fx-glow group relative overflow-hidden rounded-full bg-accent px-7 py-3 text-sm font-semibold text-ink shadow-[0_8px_30px_-10px_rgba(61,255,138,0.7)] transition-[transform,box-shadow] duration-300 hover:scale-[1.05] hover:shadow-[0_12px_40px_-8px_rgba(61,255,138,0.9)] active:scale-[0.97]"
              >
                <span aria-hidden className="fx-sheen" />
                <span className="relative flex items-center gap-2">
                  Let's talk
                  <PaperPlaneTilt
                    size={16}
                    weight="bold"
                    className="transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:-rotate-12"
                  />
                </span>
              </button>
            </Magnetic>
          </div>

          {/* Stats — count up into view */}
          <div
            className={`${rise(560).className} mt-10 grid max-w-lg grid-cols-2 gap-6 border-t border-line pt-8 sm:mt-14 sm:grid-cols-3`}
            style={rise(560).style}
          >
            {/* a year reads oddly counting up from 0, so it ticks up from 2020 instead */}
            <StatCounter target={2026} from={2020} label="CS graduate, Batch 2026" />
            <StatCounter target={5} suffix="+" label="Freelance disciplines covered" />
            <div className="col-span-2 sm:col-span-1">
              <p className="text-2xl font-semibold text-accent">Iligan City</p>
              <p className="mt-1 text-xs text-muted">Based in Mindanao, PH</p>
            </div>
          </div>
        </div>

        {/* Photo column */}
        <div className="animate-riseIn [animation-delay:150ms]">
          <div
            className="relative mx-auto max-w-[18rem] [perspective:1000px] sm:max-w-sm"
            onMouseMove={handlePhotoTilt}
            onMouseLeave={() => setTilt(0, 0)}
          >
            <div className="absolute -inset-3 rounded-[2rem] border border-line transition-transform duration-300" />
            {CHIPS.map(({ label, pos, delay }) => (
              <span
                key={label}
                aria-hidden
                className={`fx-float absolute z-10 rounded-full border border-accent/30 bg-ink/80 px-3 py-1 text-[11px] font-medium text-accent shadow-lg backdrop-blur ${pos}`}
                style={{ animationDelay: delay }}
              >
                {label}
              </span>
            ))}
            <div
              ref={photoRef}
              className="relative overflow-hidden rounded-[1.75rem] border border-line bg-panel shadow-[0_0_0_rgba(0,0,0,0)] transition-[transform,box-shadow] duration-200 ease-out will-change-transform hover:shadow-[0_20px_60px_-15px_rgba(61,255,138,0.25)]"
            >
              {/* EDIT: swap /src/assets/profile.jpg for an updated headshot any time */}
              <img
                src={profilePhoto}
                alt="Portrait of Val Wenie B. Macua"
                fetchpriority="high"
                decoding="async"
                className="h-full w-full object-cover grayscale-[15%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 rounded-xl border border-line bg-ink/70 px-4 py-3 backdrop-blur">
                <p className="text-sm font-medium text-cream">Val Wenie B. Macua</p>
                <p className="text-xs text-muted">Full Stack Developer &amp; Data Analyst</p>
              </div>
            </div>
          </div>
        </div>
      </div>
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