import { useEffect, useRef } from 'react'

// Parallax: moves the element vertically as its section scrolls through the viewport.
// `range` is the total travel in px across the section's whole pass: positive moves
// slower than the page (background depth), negative moves faster (foreground).
// The element is offset by -range/2 … +range/2, so oversize a background layer by
// half the range top and bottom to keep its edges hidden.
//
// Writes the transform straight to the DOM in a rAF (no React re-renders) and only
// while the section is near the viewport. Off for reduced-motion visitors.
export default function useParallax(range = 120) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const section = el.closest('section') || el.parentElement
    let raf = 0
    let visible = true

    const update = () => {
      raf = 0
      const r = section.getBoundingClientRect()
      const vh = window.innerHeight
      // 0 when the section's top enters at the bottom, 1 when its bottom leaves at the top
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)))
      el.style.transform = `translate3d(0, ${((p - 0.5) * range).toFixed(1)}px, 0)`
    }
    const schedule = () => {
      if (visible && !raf) raf = requestAnimationFrame(update)
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule()
    }, { rootMargin: '200px 0px' })
    io.observe(section)

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [range])

  return ref
}
