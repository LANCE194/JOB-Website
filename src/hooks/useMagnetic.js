import { useEffect, useRef } from 'react'

// Makes an element lean toward the mouse while hovered, then spring back on leave.
// Mouse/trackpad only (no effect on touch), and off for "reduce motion" visitors.
// Uses the standalone CSS `translate` property, so it stacks with Tailwind's
// transform utilities (hover:scale, translate-y...) instead of overwriting them.
export default function useMagnetic(strength = 0.25) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const fine = window.matchMedia('(pointer: fine)').matches
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduce) return undefined

    let raf = 0
    const move = (e) => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - (r.left + r.width / 2)) * strength
      const y = (e.clientY - (r.top + r.height / 2)) * strength
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
      })
    }
    const leave = () => {
      cancelAnimationFrame(raf)
      el.style.translate = ''
    }

    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [strength])

  return ref
}
