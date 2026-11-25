import { useEffect, useRef, useState } from 'react'

// EDIT: `duration` is in milliseconds — raise it to slow the count-up down.
// `from` is the starting number (handy for years, which look odd counting up from 0).
export default function useCountUp(target, { duration = 1400, from = 0 } = {}) {
  const ref = useRef(null)
  const [value, setValue] = useState(from)

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined
    let raf = 0

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.unobserve(node)

        const start = performance.now()
        const tick = (now) => {
          const progress = Math.min((now - start) / duration, 1)
          const eased = 1 - Math.pow(1 - progress, 3) // ease-out cubic
          setValue(Math.round(from + (target - from) * eased))
          if (progress < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      },
      { threshold: 0.4 },
    )

    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [target, duration, from])

  return [ref, value]
}
