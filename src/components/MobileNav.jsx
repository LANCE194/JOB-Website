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
    <nav className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur md:hidden">
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const isActive = active === id
        return (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            aria-label={label}
            aria-current={isActive ? 'page' : undefined}
            className="flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-1 px-1 py-1.5 transition-transform duration-300"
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
