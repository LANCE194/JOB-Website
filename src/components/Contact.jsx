import { useCallback, useEffect, useRef, useState } from 'react'
import { EnvelopeSimple, Phone, PhoneCall, MapPin, HandWaving, X, DownloadSimple, IdentificationCard, CheckCircle } from '@phosphor-icons/react'
import useReveal from '../hooks/useReveal'
import useModal from '../hooks/useModal'
import useParallax from '../hooks/useParallax'
import Magnetic from './Magnetic'
import MotionVideo from './MotionVideo'
import confetti, { confettiFrom } from '../lib/confetti'
import SectionHeader from './SectionHeader'

// EDIT: replace with your real details. Both buttons and the rows below read from here.
const CARD = {
  name: 'Val Wenie B. Macua',
  title: 'Web development & data analysis',
  email: 'valweniemacua.2022.00142@gmail.com',
  phone: '+63 994 641 9503',
  phoneHref: 'tel:+639946419503',
  location: 'Iligan City, Mindanao, Philippines',
  // vCard fields: N is Family;Given;Additional;Prefix;Suffix, ADR is PO;Ext;Street;City;Region;Postal;Country
  vcardName: 'Macua;Val Wenie;B.;;',
  vcardAddress: ';;;Iligan City;Mindanao;;Philippines',
}

const initials = (() => {
  const w = CARD.name.split(' ').filter(Boolean)
  return (w[0][0] + w[w.length - 1][0]).toUpperCase()
})()

const vcardEscape = (v) => String(v).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;')

// Builds the downloadable virtual card (.vcf). Phones and desktop contact apps import it directly.
const buildVCard = () =>
  [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${CARD.vcardName}`,
    `FN:${vcardEscape(CARD.name)}`,
    `TITLE:${vcardEscape(CARD.title)}`,
    `TEL;TYPE=CELL:${CARD.phoneHref.replace('tel:', '')}`,
    `EMAIL;TYPE=INTERNET:${CARD.email}`,
    `ADR;TYPE=HOME:${CARD.vcardAddress}`,
    window.location.hostname !== 'localhost' ? `URL:${window.location.origin}` : '',
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n')

// Phones handle tel: and mailto: natively with no prompt. Desktop browsers show an
// "Open Outlook?" / "Pick an app" dialog for those, so on desktop we skip them.
const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

// Dotted texture used on the virtual card background.
const DOT_PATTERN = {
  backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)',
  backgroundSize: '16px 16px',
}

export default function Contact() {
  const [leftRef, leftInView] = useReveal()
  const [cardRef, cardInView] = useReveal()
  const bgParallax = useParallax(220)
  const [thanks, setThanks] = useState(null) // 'email' | 'dial' | 'copied' | 'saved' | null
  const [preview, setPreview] = useState(false)
  const thanksTimer = useRef(0)

  const showThanks = (kind) => {
    setThanks(kind)
    clearTimeout(thanksTimer.current)
    thanksTimer.current = setTimeout(() => setThanks(null), 7000)
  }

  useEffect(() => () => clearTimeout(thanksTimer.current), [])

  // contact rows rise in one after another once the card scrolls into view
  const stagger = (i) => ({
    className: `group flex items-center gap-3 text-sm ${cardInView ? 'animate-riseIn' : 'opacity-0'}`,
    style: { animationDelay: `${250 + i * 90}ms` },
  })

  // Preview modal: Escape closes it, page scroll is locked and focus stays inside while open.
  const closePreview = useCallback(() => setPreview(false), [])
  const previewRef = useModal(preview, closePreview)

  const subject = encodeURIComponent("Let's work together")
  const mailHref = `mailto:${CARD.email}?subject=${subject}`
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CARD.email)}&su=${subject}`

  // Desktop: open a Gmail compose window addressed to you, in a new tab.
  const handleEmail = (e) => {
    confettiFrom(e.currentTarget)
    showThanks('email')
    if (isTouch()) return
    e.preventDefault()
    window.open(gmailHref, '_blank', 'noopener,noreferrer')
  }

  // Phone: dial directly. Desktop: copy the number instead of triggering the app picker.
  const handleCall = async (e) => {
    confettiFrom(e.currentTarget)
    if (isTouch()) {
      showThanks('dial')
      return
    }
    e.preventDefault()
    try {
      await navigator.clipboard.writeText(CARD.phone)
    } catch {
      // clipboard blocked, the number is still shown on the card
    }
    showThanks('copied')
  }

  // Step 1: show the virtual card so the visitor sees exactly what they are saving.
  const handleSave = () => setPreview(true)

  // Step 2: download the virtual card as a .vcf file (no protocol popups, it is a plain file download).
  const confirmSave = (e) => {
    // the button is inside the modal that closes, so grab its position first
    const r = e?.currentTarget?.getBoundingClientRect()
    const blob = new Blob([buildVCard()], { type: 'text/vcard;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${CARD.name.replace(/[^A-Za-z0-9]+/g, '-')}.vcf`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setPreview(false)
    if (r) confetti({ x: r.left + r.width / 2, y: r.top, count: 120 })
    showThanks('saved')
  }

  const BANNER = {
    email: ['Thank you for emailing me!', "Your message window is open. I'll reply as soon as I can."],
    dial: ['Thank you for calling!', `Dialing ${CARD.phone}. If I miss you, leave a message or send an email.`],
    saved: ['Thank you for saving my card!', 'Open the downloaded file to add me to your contacts.'],
    copied: ['Thank you for reaching out!', `Number copied. Dial ${CARD.phone} from your phone.`],
  }

  return (
    <section id="contact" className="relative isolate overflow-hidden px-5 pt-20 sm:px-6 sm:pt-28 md:px-14 lg:px-20">
      {/* closing scene: the same motion video as the hero, dimmed, so the page ends
          on the call to action with the same light it opened with */}
      <div aria-hidden className="absolute inset-0 -z-10">
        {/* parallax layer, oversized by half its travel so the edges never show */}
        <div ref={bgParallax} className="absolute inset-x-0 -inset-y-[110px] will-change-transform">
          <MotionVideo opacity={0.45} className="[transform:scaleY(-1)]" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/70 to-ink" />
      </div>

      <div className="grid gap-10 lg:gap-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeader
            index="04"
            eyebrow="Contact"
            title="Have a project in mind?"
            highlight="Let’s talk."
            lead="Open to freelance projects and full-time roles in web development or data analysis. Tell me what you need and I'll get back to you with next steps."
          />
          <ul
            ref={leftRef}
            className="mt-8 space-y-3 text-sm text-cream/90 transition-all delay-200 duration-700 ease-out"
            style={{ opacity: leftInView ? 1 : 0, transform: leftInView ? 'translateY(0)' : 'translateY(12px)' }}
          >
            {['Free first consultation', 'Clear quote before any work starts', 'Remote-friendly, based in the Philippines (GMT+8)'].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <CheckCircle size={18} weight="fill" className="shrink-0 text-accent" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Calling card: visitors can call or email straight from here */}
        {/* fx-border-spin: a light keeps travelling around the card's edge so the
            eye lands on the one place a visitor can actually reach out from */}
        <div
          ref={cardRef}
          className="fx-border-spin relative overflow-hidden rounded-3xl border border-white/10 bg-panel/70 p-6 shadow-[0_30px_80px_-40px_rgba(79,140,255,0.6)] backdrop-blur-xl transition-all duration-700 ease-out sm:p-8"
          style={{ opacity: cardInView ? 1 : 0, transform: cardInView ? 'translateY(0)' : 'translateY(18px)' }}
        >
          <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-accent/10 blur-2xl" />

          <p className="relative text-2xl font-semibold text-cream sm:text-3xl">{CARD.name}</p>
          <p className="relative mt-1 text-sm text-muted">{CARD.title}</p>
          <span aria-hidden className="relative mt-5 block h-px w-full bg-line" />

          {/* contact rows and buttons rise in one after another once the card is in view */}
          <div className="relative mt-6 space-y-4">
            <div {...stagger(0)}>
              <Phone size={18} className="shrink-0 text-accent transition-transform duration-300 group-hover:scale-110" />
              <a href={CARD.phoneHref} onClick={handleCall} className="min-w-0 break-words text-cream transition-colors hover:text-accent">
                {CARD.phone}
              </a>
            </div>
            <div {...stagger(1)}>
              <EnvelopeSimple size={18} className="shrink-0 text-accent transition-transform duration-300 group-hover:scale-110" />
              <a href={mailHref} onClick={handleEmail} className="min-w-0 break-words text-cream transition-colors hover:text-accent">
                {CARD.email}
              </a>
            </div>
            <div {...stagger(2)}>
              <MapPin size={18} className="shrink-0 text-accent transition-transform duration-300 group-hover:scale-110" />
              <span className="text-cream">{CARD.location}</span>
            </div>
          </div>

          <div
            className={`relative mt-8 grid gap-3 sm:grid-cols-2 ${cardInView ? 'animate-riseIn' : 'opacity-0'}`}
            style={{ animationDelay: '520ms' }}
          >
            <Magnetic strength={0.2} className="flex">
              <a
                href={CARD.phoneHref} onClick={handleCall}
                className="btn-primary fx-glow group flex-1 py-3"
              >
                <span aria-hidden className="fx-sheen" />
                <PhoneCall size={16} weight="bold" className="relative transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" />
                <span className="relative">{thanks === 'copied' ? 'Number copied' : 'Call now'}</span>
              </a>
            </Magnetic>
            <a
              href={mailHref} onClick={handleEmail}
              className="group flex items-center justify-center gap-2 rounded-full border border-accent/60 py-3 text-sm font-semibold text-accent transition-all duration-300 hover:bg-accent/10 active:scale-[0.98]"
            >
              <EnvelopeSimple size={16} weight="bold" className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-110" />
              Send an email
            </a>
            <button
              type="button"
              onClick={handleSave}
              className="group flex items-center justify-center gap-2 rounded-full border border-line py-3 text-sm font-semibold text-cream transition-all duration-300 hover:border-accent hover:text-accent active:scale-[0.98] sm:col-span-2"
            >
              <IdentificationCard size={16} weight="bold" className="transition-transform duration-300 group-hover:scale-110" />
              View &amp; save contact card
            </button>
          </div>

          {thanks && (
            <div
              role="status"
              className="relative mt-5 flex items-start gap-3 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 animate-popIn"
            >
              <HandWaving size={22} weight="fill" className="mt-0.5 shrink-0 text-accent" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-cream">{BANNER[thanks][0]}</p>
                <p className="mt-0.5 break-words text-xs text-muted">{BANNER[thanks][1]}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => setThanks(null)}
                className="shrink-0 text-muted transition-colors hover:text-cream"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      <footer className="mt-20 flex flex-col items-center justify-between gap-3 border-t border-white/10 py-8 text-xs text-muted sm:flex-row">
        {/* psst: tapping this 5 times is the phone version of the Konami code */}
        <span data-konami-tap className="select-none">© {new Date().getFullYear()} Val Wenie B. Macua. All rights reserved.</span>
        <span>Iligan City, Philippines · Built with React &amp; Tailwind CSS</span>
      </footer>

      {/* Virtual card preview: shown before the .vcf is downloaded */}
      {preview && (
        <div
          ref={previewRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Virtual contact card preview"
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/75 p-4 outline-none backdrop-blur-md"
          onClick={closePreview}
        >
          <div className="w-full max-w-md animate-popIn" onClick={(e) => e.stopPropagation()}>
            <p className="mb-3 text-center text-xs uppercase tracking-[0.3em] text-muted">Virtual card preview</p>

            {/* Gradient border wrapper with hover tilt */}
            <div className="rounded-3xl bg-gradient-to-br from-accent via-line to-accent2/40 p-px shadow-2xl shadow-accent/10 transition-transform duration-500 ease-out hover:[transform:perspective(900px)_rotateX(3deg)_rotateY(-4deg)]">
              <div className="relative overflow-hidden rounded-[23px] bg-panel">
                {/* Top accent bar */}
                <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent via-accent2 to-accent" />

                {/* Dotted texture */}
                <span aria-hidden className="pointer-events-none absolute inset-0 text-cream opacity-[0.06]" style={DOT_PATTERN} />

                {/* Glow blobs */}
                <span aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-accent/25 blur-3xl" />
                <span aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-accent/10 blur-3xl" />

                {/* Monogram watermark */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute -bottom-6 -right-2 select-none text-[8rem] font-black leading-none text-accent opacity-[0.07]"
                >
                  {initials}
                </span>

                <div className="relative p-6 pt-7 sm:p-8 sm:pt-9">
                  {/* Header: label + chip */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-accent">
                      <IdentificationCard size={16} weight="bold" />
                      Contact card
                    </div>
                    <span aria-hidden className="relative h-6 w-9 overflow-hidden rounded-md border border-accent/50 bg-gradient-to-br from-accent/40 to-accent/10">
                      <span className="absolute inset-x-0 top-1/2 h-px bg-accent/50" />
                      <span className="absolute inset-y-0 left-1/3 w-px bg-accent/50" />
                      <span className="absolute inset-y-0 left-2/3 w-px bg-accent/50" />
                    </span>
                  </div>

                  {/* Identity */}
                  <div className="mt-6 flex items-center gap-4">
                    <div className="relative shrink-0">
                      <span aria-hidden className="absolute -inset-1.5 rounded-full border border-accent/40" />
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent/60 text-xl font-bold text-ink shadow-lg shadow-accent/30">
                        {initials}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="break-words text-xl font-semibold leading-tight text-cream sm:text-2xl">{CARD.name}</p>
                      <p className="mt-1 text-sm text-accent">{CARD.title}</p>
                    </div>
                  </div>

                  {/* Divider */}
                  <span aria-hidden className="my-6 block h-px w-full bg-gradient-to-r from-transparent via-accent/50 to-transparent" />

                  {/* Details */}
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10">
                        <Phone size={15} weight="bold" className="text-accent" />
                      </span>
                      <span className="min-w-0 break-words text-cream">{CARD.phone}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10">
                        <EnvelopeSimple size={15} weight="bold" className="text-accent" />
                      </span>
                      <span className="min-w-0 break-all text-cream">{CARD.email}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10">
                        <MapPin size={15} weight="bold" className="text-accent" />
                      </span>
                      <span className="min-w-0 break-words text-cream">{CARD.location}</span>
                    </div>
                  </div>

                  {/* Footer pill */}
                  <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                    <span className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-[11px] font-medium text-cream">
                      <span className="relative flex h-2 w-2">
                        <span aria-hidden className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                      </span>
                      Open to work
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.25em] text-muted">vCard</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={closePreview}
                className="rounded-full border border-line py-3 text-sm font-semibold text-cream transition-all duration-300 hover:border-accent hover:text-accent active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                data-autofocus
                type="button"
                onClick={confirmSave}
                className="btn-primary group py-3"
              >
                <DownloadSimple size={16} weight="bold" className="transition-transform duration-300 group-hover:translate-y-0.5" />
                Save to contacts
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}