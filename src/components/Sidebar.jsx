import { useLayoutEffect, useRef, useState } from 'react'
import {
  HouseSimple,
  Stack,
  Wrench,
  UserCircle,
  EnvelopeSimple,
  GithubLogo,
  LinkedinLogo,
  FacebookLogo,
  PawPrint,
} from '@phosphor-icons/react'

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: HouseSimple },
  { id: 'projects', label: 'Projects', icon: Stack },
  { id: 'services', label: 'Services', icon: Wrench },
  { id: 'about', label: 'About', icon: UserCircle },
  { id: 'contact', label: 'Contact', icon: EnvelopeSimple },
]

// EDIT: replace these href values with your real profile URLs
const SOCIALS = [
  { name: 'GitHub', href: 'https://github.com/LANCE194', icon: GithubLogo },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/val-wenie-macua-43b912343/', icon: LinkedinLogo },
  { name: 'Facebook', href: 'https://www.facebook.com/ramsta.fast22', icon: FacebookLogo },
]

// Measures the active nav button so one shared highlight pill can slide between items
// (instead of each item fading its own background in and out).
function useActivePill(active) {
  const navRef = useRef(null)
  const itemRefs = useRef({})
  const [pill, setPill] = useState(null)

  useLayoutEffect(() => {
    const measure = () => {
      const el = itemRefs.current[active]
      if (el) setPill({ top: el.offsetTop, height: el.offsetHeight })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (navRef.current) ro.observe(navRef.current)
    return () => ro.disconnect()
  }, [active])

  return { navRef, itemRefs, pill }
}

export default function Sidebar({ active, onNavigate, critterCount = 0, critterOpen = false, onToggleCritters }) {
  const { navRef, itemRefs, pill } = useActivePill(active)
  return (
    // "group/side" is the hover trigger for the whole rail — hovering anywhere
    // on it widens the aside and reveals labels/names. Move away and it snaps
    // back to icons-only. EDIT: change `w-20`/`hover:w-56` to resize either state.
    <aside className="group/side fixed left-0 top-0 z-40 hidden h-screen h-[100dvh] w-20 flex-col items-center justify-between overflow-y-auto overflow-x-hidden border-r border-line bg-ink/80 py-8 backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [@media(max-height:600px)]:py-3 transition-[width] duration-300 ease-out hover:w-56 md:flex">
      {/* Profile mark — monogram + full name, name reveals with the rail */}
      <div className="flex w-full items-center gap-3 px-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-transparent bg-gradient-to-br from-accent to-accent2 text-sm font-bold tracking-wide text-ink shadow-[0_6px_20px_-6px_rgba(79,140,255,0.7)] transition-transform duration-500 hover:rotate-[360deg]">
          VM
        </div>
        {/* EDIT: this is your display name — update it if it ever changes */}
        <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium text-cream opacity-0 transition-all duration-300 group-hover/side:max-w-[160px] group-hover/side:opacity-100">
          Val Wenie B. Macua
        </span>
      </div>

      {/* Primary navigation */}
      <nav ref={navRef} className="relative flex w-full flex-col items-stretch gap-2 px-3 [@media(max-height:600px)]:gap-0">
        {/* sliding active pill: springs to whichever section is in view */}
        {pill && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-3 rounded-2xl border border-accent/25 bg-gradient-to-r from-accent/15 to-accent2/5 shadow-[0_0_24px_-8px_rgba(79,140,255,0.6)] transition-[top,height] duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
            style={{ top: pill.top, height: pill.height }}
          >
            <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-accent to-accent2" />
          </span>
        )}
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id
          return (
            <button
              key={id}
              ref={(el) => {
                itemRefs.current[id] = el
              }}
              onClick={() => onNavigate(id)}
              aria-current={isActive ? 'page' : undefined}
              className="group relative flex w-full items-center gap-3 rounded-2xl px-3 py-3 transition-colors duration-300 [@media(max-height:600px)]:py-1.5"
            >
              {/* active pill background grows in from center, spans the full row */}
              {!isActive && (
                <span className="absolute inset-0 scale-90 rounded-2xl bg-white/[0.04] opacity-0 transition-all duration-300 ease-out group-hover:scale-100 group-hover:opacity-100" />
              )}
              <span
                className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                  isActive
                    ? 'animate-pulseRing text-accent drop-shadow-[0_0_6px_rgba(79,140,255,0.65)]'
                    : 'text-muted group-hover:scale-110 group-hover:text-cream'
                }`}
              >
                <Icon size={20} weight={isActive ? 'fill' : 'regular'} />
              </span>
              {/* label stays width-0/invisible until the rail itself is hovered */}
              <span
                className={`relative max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium tracking-wide opacity-0 transition-all duration-300 group-hover/side:max-w-[120px] group-hover/side:opacity-100 ${
                  isActive ? 'text-accent' : 'text-muted group-hover:text-cream'
                }`}
              >
                {label}
              </span>
            </button>
          )
        })}

        {/* Critters: opens the mythical-animal picker */}
        <button
          type="button"
          data-critter-toggle
          onClick={onToggleCritters}
          aria-expanded={critterOpen}
          className="group relative mt-2 flex w-full items-center gap-3 rounded-2xl border-t border-line px-3 py-3 transition-colors duration-300 [@media(max-height:600px)]:py-1.5"
        >
          <span
            className={`absolute inset-0 rounded-2xl bg-accent/10 transition-transform duration-300 ease-out ${
              critterOpen ? 'scale-100' : 'scale-0 group-hover:scale-100'
            }`}
          />
          <span
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
              critterOpen ? 'text-accent' : 'text-muted group-hover:scale-110 group-hover:text-cream'
            }`}
          >
            <PawPrint size={20} weight={critterOpen ? 'fill' : 'regular'} />
            {critterCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-semibold text-ink">
                {critterCount}
              </span>
            )}
          </span>
          <span
            className={`relative max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium tracking-wide opacity-0 transition-all duration-300 group-hover/side:max-w-[120px] group-hover/side:opacity-100 ${
              critterOpen ? 'text-accent' : 'text-muted group-hover:text-cream'
            }`}
          >
            Critters
          </span>
        </button>
      </nav>

      {/* Social links — icon + name, name reveals with the rail just like nav items */}
      <div className="flex w-full flex-col items-stretch gap-1 px-3">
        {SOCIALS.map(({ name, href, icon: Icon }) => (
          <a
            key={name}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center gap-3 rounded-xl px-3 py-2 text-muted transition-colors duration-300 hover:bg-accent/10 hover:text-accent"
            aria-label={name}
          >
            <Icon
              size={18}
              className="shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:rotate-6 group-hover:scale-110"
            />
            <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium opacity-0 transition-all duration-300 group-hover/side:max-w-[120px] group-hover/side:opacity-100">
              {name}
            </span>
          </a>
        ))}
      </div>
    </aside>
  )
}