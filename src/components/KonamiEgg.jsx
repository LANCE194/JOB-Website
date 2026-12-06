import { useEffect, useRef, useState } from 'react'
import { GameController, X } from '@phosphor-icons/react'
import { confettiRain } from '../lib/confetti'

// Konami code easter egg: ↑ ↑ ↓ ↓ ← → ← → B A
// Phones have no arrow keys, so tapping the footer copyright 5 times quickly also works.
// Unlocking it: a confetti shower, a "cheat code" toast, and it summons the dragons
// and a few critters (the same as clicking "Show dragons" / "Surprise me").
const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

export default function KonamiEgg() {
  const [toast, setToast] = useState(false)
  const progress = useRef(0)
  const taps = useRef([])
  const hideTimer = useRef(0)

  useEffect(() => {
    const unlock = () => {
      confettiRain()
      window.dispatchEvent(new CustomEvent('konami'))
      setToast(true)
      clearTimeout(hideTimer.current)
      hideTimer.current = setTimeout(() => setToast(false), 5000)
    }

    const onKey = (e) => {
      // don't hijack typing in form fields
      if (e.target.closest?.('input, textarea, [contenteditable="true"]')) return
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (key === CODE[progress.current]) {
        progress.current += 1
        if (progress.current === CODE.length) {
          progress.current = 0
          unlock()
        }
      } else {
        progress.current = key === CODE[0] ? 1 : 0
      }
    }

    const onTap = (e) => {
      if (!e.target.closest?.('[data-konami-tap]')) return
      const now = performance.now()
      taps.current = [...taps.current.filter((t) => now - t < 2000), now]
      if (taps.current.length >= 5) {
        taps.current = []
        unlock()
      }
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onTap)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onTap)
      clearTimeout(hideTimer.current)
    }
  }, [])

  if (!toast) return null
  return (
    <div
      role="status"
      className="fixed left-1/2 top-6 z-[95] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 animate-popIn"
    >
      <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl border border-accent/40 bg-panel/90 px-4 py-3 shadow-[0_20px_60px_-20px_rgba(79,140,255,0.7)] backdrop-blur-xl">
        <span aria-hidden className="fx-sheen" />
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent2 text-ink">
          <GameController size={22} weight="fill" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-cream">Cheat code unlocked!</p>
          <p className="text-xs text-muted">↑↑↓↓←→←→BA — the dragons have been summoned. 🐉</p>
        </div>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => setToast(false)}
          className="shrink-0 rounded-full p-1 text-muted transition-colors hover:text-cream"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
