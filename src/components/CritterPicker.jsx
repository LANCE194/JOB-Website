import { useEffect, useRef, useState } from 'react'
import { PawPrint, X, Shuffle } from '@phosphor-icons/react'
import { CRITTERS } from '../data/critters'
import CritterArt from './CritterArt'

// Pop-up opened from the sidebar "Critters" button. Tap animals to toggle them on/off.
export default function CritterPicker({ open, onClose, selected, onChange }) {
  const panelRef = useRef(null)
  const [hovered, setHovered] = useState(null)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    const onDown = (e) => {
      if (panelRef.current?.contains(e.target)) return
      if (e.target.closest?.('[data-critter-toggle]')) return
      onClose()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [open, onClose])

  if (!open) return null

  const toggle = (id) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])

  const shuffle = () => {
    const ids = CRITTERS.map((c) => c.id).sort(() => Math.random() - 0.5)
    onChange(ids.slice(0, 5))
  }

  const label = hovered ? CRITTERS.find((c) => c.id === hovered)?.name : 'Tap an animal to invite it'

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Choose mythical animals"
      className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-3 right-3 z-[75] animate-popIn rounded-2xl border border-line bg-panel/95 p-4 shadow-[0_20px_60px_-15px_rgba(61,255,138,0.25)] backdrop-blur md:bottom-6 md:left-24 md:right-auto md:w-[23rem]"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-cream">
          <PawPrint size={18} weight="fill" className="text-accent" />
          Mythical critters
          <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] text-accent">
            {selected.length}/{CRITTERS.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-full p-1 text-muted transition-colors hover:text-cream"
        >
          <X size={16} />
        </button>
      </div>

      <div className="mt-3 flex gap-2 text-xs">
        <button
          type="button"
          onClick={() => onChange(CRITTERS.map((c) => c.id))}
          className="rounded-full border border-line px-3 py-1 text-muted transition-colors hover:border-accent/50 hover:text-accent"
        >
          All
        </button>
        <button
          type="button"
          onClick={() => onChange([])}
          className="rounded-full border border-line px-3 py-1 text-muted transition-colors hover:border-accent/50 hover:text-accent"
        >
          None
        </button>
        <button
          type="button"
          onClick={shuffle}
          className="flex items-center gap-1 rounded-full border border-line px-3 py-1 text-muted transition-colors hover:border-accent/50 hover:text-accent"
        >
          <Shuffle size={12} /> Surprise me
        </button>
      </div>

      <div className="mt-4 grid grid-cols-5 gap-2">
        {CRITTERS.map((c) => {
          const on = selected.includes(c.id)
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => toggle(c.id)}
              onMouseEnter={() => setHovered(c.id)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(c.id)}
              onBlur={() => setHovered(null)}
              aria-pressed={on}
              aria-label={c.name}
              title={c.name}
              className={`flex aspect-square items-center justify-center rounded-xl border p-1 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
                on ? 'border-accent bg-accent/10' : 'border-line bg-ink opacity-60 hover:opacity-100'
              }`}
              style={on ? { boxShadow: `0 0 14px -4px ${c.glow}` } : undefined}
            >
              <CritterArt art={c.art} className="h-full w-full" />
            </button>
          )
        })}
      </div>

      <p className="mt-3 h-4 text-center text-xs text-muted">{label}</p>
    </div>
  )
}
