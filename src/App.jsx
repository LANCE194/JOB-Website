import { useEffect, useRef, useState } from 'react'
import './animations.css'
import Sidebar from './components/Sidebar.jsx'
import MobileNav from './components/MobileNav.jsx'
import Hero from './components/Hero.jsx'
import TechMarquee from './components/TechMarquee.jsx'
import Projects from './components/Projects.jsx'
import Services from './components/Services.jsx'
import About from './components/About.jsx'
import Contact from './components/Contact.jsx'
import DragonCursor from './components/DragonCursor.jsx'
import ScrollProgress from './components/ScrollProgress.jsx'
import FloatingCTA from './components/FloatingCTA.jsx'
import Critters from './components/Critters.jsx'
import CritterPicker from './components/CritterPicker.jsx'
import KonamiEgg from './components/KonamiEgg.jsx'
import { CRITTERS } from './data/critters.js'

const SECTION_IDS = ['home', 'projects', 'services', 'about', 'contact']

export default function App() {
  const [active, setActive] = useState('home')
  const observerRef = useRef(null)
  // Critters start empty on every page load: they only appear once picked from the
  // paw-print button, and aren't restored on the next visit.
  const [critters, setCritters] = useState([])
  const [pickerOpen, setPickerOpen] = useState(false)

  // Konami code (see KonamiEgg): bring in five random critters if none are out yet
  useEffect(() => {
    const summon = () =>
      setCritters((cur) => (cur.length ? cur : CRITTERS.map((c) => c.id).sort(() => Math.random() - 0.5).slice(0, 5)))
    window.addEventListener('konami', summon)
    return () => window.removeEventListener('konami', summon)
  }, [])

  useEffect(() => {
    const sections = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean)
    const inBand = new Set()

    // A section is "active" while it crosses a thin band 40–50% down the viewport.
    // threshold 0 fires on enter/exit: ratio thresholds like 0.1 are measured against
    // the section's own height, which tall sections never reach inside a thin band.
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) =>
          entry.isIntersecting ? inBand.add(entry.target.id) : inBand.delete(entry.target.id),
        )
        const id = SECTION_IDS.find((sid) => inBand.has(sid))
        if (id) setActive(id)
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 },
    )

    sections.forEach((section) => observerRef.current.observe(section))
    return () => observerRef.current?.disconnect()
  }, [])

  const handleNavigate = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-ink text-cream">
      <ScrollProgress />
      <DragonCursor />
      <Critters selected={critters} />
      <Sidebar
        active={active}
        onNavigate={handleNavigate}
        critterCount={critters.length}
        critterOpen={pickerOpen}
        onToggleCritters={() => setPickerOpen((o) => !o)}
      />
      <MobileNav
        active={active}
        onNavigate={handleNavigate}
        critterOpen={pickerOpen}
        onToggleCritters={() => setPickerOpen((o) => !o)}
      />
      <CritterPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        selected={critters}
        onChange={setCritters}
      />
      <FloatingCTA active={active} onNavigate={handleNavigate} />
      <KonamiEgg />

      <div className="md:pl-24 lg:pl-28">
        <main className="mx-auto w-full min-w-0 max-w-[1600px] pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
          <Hero onNavigate={handleNavigate} />
          <TechMarquee />
          <Projects />
          <Services />
          <About />
          <Contact />
        </main>
      </div>
    </div>
  )
}
