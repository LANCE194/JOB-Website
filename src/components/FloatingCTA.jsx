import { useEffect, useState } from 'react'
import { PaperPlaneTilt, X } from '@phosphor-icons/react'
import useMagnetic from '../hooks/useMagnetic'

const TEASER_KEY = 'portfolio:cta-teaser-seen'
const TEASER_DELAY = 2500 // ms after the button first appears
const TEASER_SHOW = 7000 // ms the bubble stays up

const teaserSeen = () => {
  try {
    return window.sessionStorage.getItem(TEASER_KEY) === '1'
  } catch {
    return false
  }
}
const markTeaserSeen = () => {
  try {
    window.sessionStorage.setItem(TEASER_KEY, '1')
  } catch {
    /* storage unavailable: worst case the bubble shows again next visit */
  }
}

// "Hire me" pill that springs in once the visitor has scrolled past the hero,
// and slips away again when they reach the contact section. The first time it
// appears in a visit, a small "Have a project in mind?" bubble pops up next to it
// for a few seconds (once per browser session, never again after that).
// Phones: bottom-right above the nav bar. Desktop: top-right, clear of the
// dragon control panel docked bottom-right.
export default function FloatingCTA({ active, onNavigate }) {
  const [scrolled, setScrolled] = useState(false)
  const [teaser, setTeaser] = useState(false)
  const magnetRef = useMagnetic(0.2)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.6)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const show = scrolled && active !== 'contact'

  // pop the teaser once, a moment after the button first shows up
  useEffect(() => {
    if (!show) {
      setTeaser(false)
      return undefined
    }
    if (teaserSeen()) return undefined
    const id = setTimeout(() => {
      setTeaser(true)
      markTeaserSeen()
    }, TEASER_DELAY)
    return () => clearTimeout(id)
  }, [show])

  useEffect(() => {
    if (!teaser) return undefined
    const id = setTimeout(() => setTeaser(false), TEASER_SHOW)
    return () => clearTimeout(id)
  }, [teaser])

  const go = () => {
    setTeaser(false)
    onNavigate('contact')
  }

  return (
    <div
      className={`fx-spring fixed right-4 z-40 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-auto md:right-6 md:top-6 ${
        show ? 'translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-6 scale-75 opacity-0 md:-translate-y-6'
      }`}
    >
      {teaser && (
        // phones: bubble sits above the button; desktop: below it (button is top-right)
        <div
          role="status"
          className="fx-bubble absolute bottom-full right-0 mb-3 w-max max-w-[16rem] [--fx-from:8px] [--fx-origin:bottom_right] md:bottom-auto md:top-full md:mb-0 md:mt-3 md:[--fx-from:-8px] md:[--fx-origin:top_right]"
        >
          <div className="relative rounded-2xl border border-accent/40 bg-panel/95 py-3 pl-4 pr-9 text-left shadow-[0_16px_40px_-12px_rgba(79,140,255,0.45)] backdrop-blur">
            <button type="button" onClick={go} className="block text-left">
              <span className="block text-sm font-semibold text-cream">Have a project in mind? 👋</span>
              <span className="mt-0.5 block text-xs text-muted">Let&rsquo;s talk about it — I&rsquo;m open for work.</span>
            </button>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setTeaser(false)}
              className="absolute right-2 top-2 rounded-full p-1 text-muted transition-colors hover:text-cream"
            >
              <X size={12} />
            </button>
            {/* little tail pointing at the button */}
            <span
              aria-hidden
              className="absolute -bottom-1.5 right-8 h-3 w-3 rotate-45 border-b border-r border-accent/40 bg-panel md:-top-1.5 md:bottom-auto md:border-b-0 md:border-l md:border-r-0 md:border-t"
            />
          </div>
        </div>
      )}

      <button
        ref={magnetRef}
        type="button"
        onClick={go}
        tabIndex={show ? 0 : -1}
        aria-hidden={!show}
        aria-label="Hire me — jump to the contact section"
        className="group relative flex items-center gap-2 rounded-full bg-gradient-to-r from-accent to-accent2 px-5 py-3 text-sm font-semibold text-ink shadow-[0_10px_30px_-8px_rgba(79,140,255,0.6)] [transition:transform_0.3s,box-shadow_0.3s,translate_0.35s_cubic-bezier(0.2,0.9,0.3,1.3)] hover:scale-105 hover:shadow-[0_14px_40px_-6px_rgba(79,140,255,0.85)] active:scale-95"
      >
        <span aria-hidden className="fx-glow absolute inset-0 rounded-full" />
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ink/60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-ink" />
        </span>
        <span className="relative">Hire me</span>
        <PaperPlaneTilt
          size={16}
          weight="fill"
          className="fx-wiggle relative"
        />
      </button>
    </div>
  )
}
