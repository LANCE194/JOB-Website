import { useEffect, useRef, useState } from 'react'
import loopMp4 from '../assets/video/hero-loop.mp4'
import loopWebm from '../assets/video/hero-loop.webm'
import poster from '../assets/video/hero-poster.jpg'

// Looping motion-video background (aurora light + drifting particles, rendered by
// scripts/make_hero_video.py). Muted + playsInline so it autoplays everywhere.
//
// - Plays only while on screen (saves battery/CPU when scrolled away)
// - Fades in once the first frame is ready, so there's no black flash
// - Reduced-motion or data-saver visitors get the still poster instead
//
// EDIT: to use your own footage, drop an .mp4 (and optionally .webm) into
// src/assets/video/ and change the imports above.
const prefersStill = () => {
  if (typeof window === 'undefined') return true
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const saveData = navigator.connection?.saveData === true
  return reduced || saveData
}

export default function MotionVideo({ className = '', opacity = 1 }) {
  const ref = useRef(null)
  const [still] = useState(prefersStill)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const video = ref.current
    if (still || !video) return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {})
        else video.pause()
      },
      { threshold: 0 },
    )
    io.observe(video)
    return () => io.disconnect()
  }, [still])

  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {/* poster sits underneath, so there's always something on screen */}
      <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ opacity }} />
      {!still && (
        <video
          ref={ref}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
          style={{ opacity: ready ? opacity : 0 }}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          poster={poster}
          onCanPlay={() => setReady(true)}
          disablePictureInPicture
        >
          <source src={loopWebm} type="video/webm" />
          <source src={loopMp4} type="video/mp4" />
        </video>
      )}
    </div>
  )
}
