import { useCallback, useEffect, useState } from 'react'
import {
  Code,
  ChartBar,
  Headset,
  FileText,
  GlobeSimple,
  Wrench,
  HardDrive,
  Broom,
  ShieldCheck,
  Timer,
  SealCheck,
  CheckCircle,
  PhoneCall,
  ListChecks,
  Laptop,
  UserCircle,
  X,
  ArrowRight,
  ChatsCircle,
  ClipboardText,
  RocketLaunch,
} from '@phosphor-icons/react'
import useReveal from '../hooks/useReveal'
import useModal from '../hooks/useModal'
import SectionHeader from './SectionHeader'

// EDIT: adjust these to match the services you actually offer.
const SERVICES = [
  {
    icon: Code,
    title: 'Web Development',
    description: 'Full-stack builds from database design to a polished, responsive front end.',
  },
  {
    icon: ChartBar,
    title: 'Data Analysis',
    description: 'Cleaning, structuring, and visualizing data so it actually informs decisions.',
  },
  {
    icon: Headset,
    title: 'Technical Support',
    description: 'Diagnosing issues and keeping systems running for non-technical teams.',
  },
  {
    icon: FileText,
    title: 'Document Control',
    description: 'Organizing and standardizing records and workflows for accuracy and audit-readiness.',
  },
  {
    icon: GlobeSimple,
    title: 'Virtual Assistance',
    description: 'Remote operational support — scheduling, research, and process coordination.',
  },
  {
    icon: Wrench,
    title: 'Computer Technician',
    description: 'Data recovery, deep cleaning, and troubleshooting for laptops and PCs. Quality service at an affordable price.',
    action: true,
  },
]

// EDIT: computer technician service list (shown in the modal)
const TECH = {
  brand: "Mac's Service",
  tagline: 'your HUMBLE tech',
  headline: ['Fast. Reliable.', 'Tech care', 'you can trust!'],
  intro: 'Quality service. Affordable price. Your data & devices are in good hands.',
  closing: 'Let me help you bring your device back to life!',
  contactName: 'Val Wenie B. Macua',
  phone: '0994 641 9503',
  phoneHref: 'tel:+639946419503',
  badges: [
    { icon: ShieldCheck, label: 'Safe & Secure' },
    { icon: Timer, label: 'Fast Turnaround' },
    { icon: SealCheck, label: 'Quality Service' },
  ],
  list: [
    {
      icon: HardDrive,
      title: 'Recover Data',
      line: 'from HDD/SSD',
      size: 'Size: 2.5" HDD/SSD',
      tag: 'from broken laptop',
      points: [
        'Recover important files, documents, photos & more',
        'Safe, secure & confidential process',
        'For 2.5" HDD/SSD from broken laptops',
      ],
    },
    {
      icon: Broom,
      title: 'Deep Cleaning',
      line: "Laptop / PC's",
      points: ['Remove dust & dirt', 'Improve performance', 'Prevent overheating', "Extend your device's life"],
    },
    {
      icon: Wrench,
      title: 'Troubleshooting',
      line: "Laptop / PC's",
      points: [
        'Diagnose hardware & software issues',
        'Fix system errors & slow performance',
        'Software installation & updates',
        'Find the problem, provide the solution',
      ],
    },
  ],
}

// EDIT: the steps of working together, shown under the service cards
const PROCESS = [
  { icon: ChatsCircle, title: 'Discovery call', body: 'We talk through the problem, your goals and your budget. No cost, no commitment.' },
  { icon: ClipboardText, title: 'Clear plan & quote', body: 'You get a written scope, timeline and price before any work starts.' },
  { icon: Code, title: 'Build & check-ins', body: 'I build in small steps and share progress, so you can steer along the way.' },
  { icon: RocketLaunch, title: 'Launch & support', body: 'I deploy, hand over everything you need, and stay available for fixes.' },
]

// every service card ends in a way to act on it: tech gets its service list,
// the rest get a "Let's talk" link straight to the contact section
const goToContact = () => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })

function ServiceCard({ icon: Icon, title, description, action, onOpen, index }) {
  const [ref, inView] = useReveal({ threshold: 0.2 })

  // cursor spotlight, written to CSS variables (no re-render per mouse move)
  const handleMove = (e) => {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--gx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--gy', `${e.clientY - r.top}px`)
  }

  // Outer div = scroll reveal (with its stagger delay); inner div = hover effects.
  // Kept apart because an inline reveal transform would override the hover lift,
  // and the stagger delay would make later cards slow to react to hover.
  return (
    <div
      ref={ref}
      style={{
        transitionDelay: inView ? `${index * 80}ms` : '0ms',
        opacity: inView ? 1 : 0,
        transform: inView ? 'translateY(0)' : 'translateY(20px)',
      }}
      className="transition-[opacity,transform] duration-500 ease-out"
    >
    <div
      onPointerMove={handleMove}
      className="card group flex h-full flex-col overflow-hidden p-6 transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-accent/50 hover:shadow-[0_20px_50px_-24px_rgba(79,140,255,0.5)]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: 'radial-gradient(260px circle at var(--gx, 50%) var(--gy, 0%), rgba(79,140,255,0.10), transparent 70%)' }}
      />
      <div aria-hidden className="fx-shine-wrap rounded-2xl"><span className="fx-shine" /></div>
      <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-accent/20 to-accent2/10 text-accent ring-1 ring-inset ring-accent/30 transition-all duration-500 group-hover:from-accent group-hover:to-accent2 group-hover:text-ink group-hover:shadow-[0_0_24px_-4px_rgba(79,140,255,0.8)]">
        <Icon size={22} weight="duotone" />
      </div>
      <h3 className="relative mt-5 text-lg font-semibold text-cream">{title}</h3>
      <p className="relative mt-2 flex-1 text-sm leading-relaxed text-muted">{description}</p>
      {action ? (
        <button
          type="button"
          onClick={onOpen}
          className="relative mt-5 inline-flex items-center gap-2 self-start rounded-full border border-accent/60 px-4 py-2 text-xs font-semibold text-accent transition-all duration-300 hover:bg-accent hover:text-ink active:scale-[0.98]"
        >
          <ListChecks size={14} weight="bold" />
          View service list
        </button>
      ) : (
        <button
          type="button"
          onClick={goToContact}
          className="group/cta relative mt-5 inline-flex items-center gap-1.5 self-start text-xs font-semibold text-muted transition-colors duration-300 hover:text-accent group-hover:text-accent"
        >
          Let&rsquo;s talk about it
          <ArrowRight size={14} weight="bold" className="transition-transform duration-300 group-hover:translate-x-1 group-hover/cta:translate-x-1.5" />
        </button>
      )}
    </div>
    </div>
  )
}

function ProcessStep({ icon: Icon, title, body, index }) {
  const [ref, inView] = useReveal({ threshold: 0.3 })
  return (
    <li
      ref={ref}
      style={{
        transitionDelay: inView ? `${index * 110}ms` : '0ms',
        opacity: inView ? 1 : 0,
        transform: inView ? 'translateY(0)' : 'translateY(20px)',
      }}
      className="card group p-6 transition-[opacity,transform,border-color] duration-500 ease-out hover:border-accent/50"
    >
      <div className="flex items-center justify-between">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-accent/20 to-accent2/10 text-accent ring-1 ring-inset ring-accent/30 transition-transform duration-500 group-hover:scale-110">
          <Icon size={20} weight="duotone" />
        </span>
        <span className="text-3xl font-extrabold tabular-nums text-white/[0.07] transition-colors duration-500 group-hover:text-accent/30">
          0{index + 1}
        </span>
      </div>
      <p className="mt-5 text-base font-semibold text-cream">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
    </li>
  )
}

export default function Services() {
  const [techOpen, setTechOpen] = useState(false)

  // Hero's "Tech services" button fires this event to open the list.
  useEffect(() => {
    const open = () => setTechOpen(true)
    window.addEventListener('open-tech-services', open)
    return () => window.removeEventListener('open-tech-services', open)
  }, [])

  // Modal: Escape closes it, page scroll is locked and focus stays inside while open.
  const closeTech = useCallback(() => setTechOpen(false), [])
  const techRef = useModal(techOpen, closeTech)

  return (
    <section id="services" className="relative isolate px-5 py-20 sm:px-6 sm:py-28 md:px-14 lg:px-20">
      {/* soft ambient glow so the section doesn't feel flat */}
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-24 -z-10 h-72 w-[60%] -translate-x-1/2 rounded-full bg-accent/10 blur-[120px]" />
      <SectionHeader
        index="02"
        eyebrow="Services"
        title="How I can help your business"
        lead="Freelance work spanning the full path from raw data and rough process to a working system."
        className="mb-12 sm:mb-16"
      >
        <button
          type="button"
          onClick={() => setTechOpen(true)}
          className="btn-ghost group mt-7 !px-5 !py-2.5"
        >
          <Laptop size={16} weight="bold" className="text-accent transition-transform duration-300 group-hover:scale-110" />
          Computer repair price list
        </button>
      </SectionHeader>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map((service, index) => (
          <ServiceCard key={service.title} {...service} index={index} onOpen={() => setTechOpen(true)} />
        ))}
      </div>

      {/* How working together goes: sets expectations, which is what makes a client reach out */}
      <div className="mt-20 sm:mt-24">
        <p className="eyebrow">
          <span aria-hidden className="h-px w-10 bg-gradient-to-r from-accent to-accent2" />
          How we&rsquo;ll work
        </p>
        <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS.map((step, i) => (
            <ProcessStep key={step.title} {...step} index={i} />
          ))}
        </ol>
      </div>

      {/* Computer technician service list, laid out like the flyer */}
      {techOpen && (
        <div
          ref={techRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Computer technician services"
          className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/75 p-4 outline-none backdrop-blur-md sm:items-center"
          onClick={closeTech}
        >
          <div
            className="relative my-auto w-full max-w-3xl animate-popIn overflow-hidden rounded-2xl border border-accent/40 bg-panel shadow-2xl shadow-accent/10"
            onClick={(e) => e.stopPropagation()}
          >
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent via-accent2 to-accent" />
            <span aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />

            <button
              data-autofocus
              type="button"
              aria-label="Close"
              onClick={closeTech}
              className="absolute right-4 top-4 z-10 rounded-full p-1 text-muted transition-colors hover:text-cream"
            >
              <X size={20} />
            </button>

            {/* Top: brand + headline + badges */}
            <div className="relative p-6 pt-8 sm:p-8 sm:pt-10">
              <p className="text-3xl font-semibold italic text-accent sm:text-4xl">{TECH.brand}</p>
              <p className="mt-1 flex items-center gap-3 text-sm italic text-muted">
                <span aria-hidden className="h-px w-8 bg-line" />
                {TECH.tagline}
                <span aria-hidden className="h-px w-8 bg-line" />
              </p>

              <h3 className="mt-6 text-2xl font-extrabold uppercase leading-tight text-cream sm:text-4xl">
                {TECH.headline[0]}
                <span className="block text-accent">{TECH.headline[1]}</span>
                {TECH.headline[2]}
              </h3>
              <span aria-hidden className="mt-4 block h-0.5 w-24 rounded-full bg-accent" />
              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">{TECH.intro}</p>

              <div className="mt-6 grid grid-cols-3 gap-3 sm:max-w-md">
                {TECH.badges.map(({ icon: Icon, label }) => (
                  <div key={label} className="flex flex-col items-center gap-2 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-accent/40 bg-accent/10 text-accent">
                      <Icon size={24} weight="bold" />
                    </span>
                    <span className="text-[10px] font-semibold uppercase leading-tight tracking-wide text-cream">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Services */}
            <div className="relative border-t border-line bg-ink/40 p-6 sm:p-8">
              <span className="inline-block rounded-md bg-accent px-5 py-1.5 text-sm font-extrabold uppercase tracking-widest text-ink">
                Services
              </span>

              <div className="mt-5 space-y-4">
                {TECH.list.map(({ icon: Icon, title, line, size, tag, points }) => (
                  <div
                    key={title}
                    className="grid gap-4 rounded-xl border border-line bg-panel p-4 sm:grid-cols-[auto_1fr_1.2fr] sm:items-center sm:gap-5 sm:p-5"
                  >
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-accent/40 bg-accent/10 text-accent sm:h-20 sm:w-20">
                      <Icon size={36} />
                    </span>

                    <div className="min-w-0">
                      <p className="text-lg font-extrabold uppercase leading-tight text-accent sm:text-xl">{title}</p>
                      <p className="mt-1 text-base font-semibold text-cream">{line}</p>
                      {size && <p className="mt-1 text-xs font-semibold uppercase text-accent/80">{size}</p>}
                      {tag && (
                        <span className="mt-2 inline-block rounded-full bg-cream px-3 py-1 text-xs font-bold italic text-ink">
                          {tag}
                        </span>
                      )}
                    </div>

                    <ul className="space-y-2 sm:border-l sm:border-line sm:pl-5">
                      {points.map((p) => (
                        <li key={p} className="flex items-start gap-2 text-sm text-cream">
                          <CheckCircle size={16} weight="fill" className="mt-0.5 shrink-0 text-accent" />
                          <span className="min-w-0 break-words">{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Contact */}
            <div className="relative flex flex-col gap-5 border-t border-line p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="flex min-w-0 items-center gap-4">
                <UserCircle size={52} weight="fill" className="shrink-0 text-accent" />
                <div className="min-w-0">
                  <p className="text-xs italic text-muted">For inquiries, contact:</p>
                  <p className="text-lg font-bold text-cream sm:text-xl">{TECH.contactName}</p>
                </div>
              </div>
              <div className="sm:text-right">
                <a
                  href={TECH.phoneHref}
                  className="fx-glow group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-accent px-6 py-3 text-base font-bold text-ink transition-transform duration-300 active:scale-[0.98]"
                >
                  <span aria-hidden className="fx-sheen" />
                  <PhoneCall size={18} weight="bold" className="relative" />
                  <span className="relative">{TECH.phone}</span>
                </a>
                <p className="mt-2 text-xs text-muted">{TECH.closing}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}