import { HouseSimple, Stack, Wrench, UserCircle, EnvelopeSimple, PawPrint } from '@phosphor-icons/react'

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: HouseSimple },
  { id: 'projects', label: 'Projects', icon: Stack },
  { id: 'services', label: 'Services', icon: Wrench },
  { id: 'about', label: 'About', icon: UserCircle },
  { id: 'contact', label: 'Contact', icon: EnvelopeSimple },
]

export default function MobileNav({ active, onNavigate, critterOpen = false, onToggleCritters }) {
  return (
    // env(safe-area-inset-*) keeps the bar clear of iPhone home indicators / notches
    <nav className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-line bg-ink/85 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:hidden">
      {/* sliding active indicator: the bar has 6 equal slots (5 sections + Critters),
          so the pill just moves to slot N; it lives in its own inset box so the
          safe-area padding doesn't throw off the maths */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-[env(safe-area-inset-left)] right-[env(safe-area-inset-right)] top-0 h-[3.25rem]"
      >
        <span
          className="absolute top-1.5 flex h-[calc(100%-0.75rem)] justify-center transition-[left] duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
          style={{ left: `${(Math.max(0, NAV_ITEMS.findIndex((n) => n.id === active)) * 100) / (NAV_ITEMS.length + 1)}%`, width: `${100 / (NAV_ITEMS.length + 1)}%` }}
        >
          <span className="h-full w-14 rounded-2xl bg-gradient-to-b from-accent/20 to-accent2/5 ring-1 ring-inset ring-accent/25" />
          <span className="absolute -top-1.5 h-0.5 w-8 rounded-full bg-gradient-to-r from-accent to-accent2" />
        </span>
      </span>
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const isActive = active === id
        return (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            aria-label={label}
            aria-current={isActive ? 'page' : undefined}
            className="relative flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-1 px-1 py-1.5 transition-transform duration-300"
          >
            <Icon
              size={20}
              weight={isActive ? 'fill' : 'regular'}
              className={`transition-transform duration-300 ${isActive ? 'scale-110 text-accent' : 'text-muted'}`}
            />
            <span className={`text-[10px] ${isActive ? 'text-accent' : 'text-muted'}`}>{label}</span>
          </button>
        )
      })}
      <button
        type="button"
        data-critter-toggle
        onClick={onToggleCritters}
        aria-label="Critters"
        aria-expanded={critterOpen}
        className="flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-1 px-1 py-1.5 transition-transform duration-300"
      >
        <PawPrint
          size={20}
          weight={critterOpen ? 'fill' : 'regular'}
          className={`transition-transform duration-300 ${critterOpen ? 'scale-110 text-accent' : 'text-muted'}`}
        />
        <span className={`text-[10px] ${critterOpen ? 'text-accent' : 'text-muted'}`}>Critters</span>
      </button>
    </nav>
  )
}
