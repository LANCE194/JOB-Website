import useMagnetic from '../hooks/useMagnetic'

// Wrap a CTA to make it lean toward the cursor (see hooks/useMagnetic.js).
// A wrapper keeps the pull separate from the button's own hover transitions.
export default function Magnetic({ children, strength = 0.25, className = 'inline-flex' }) {
  const ref = useMagnetic(strength)
  return (
    <span ref={ref} className={`fx-magnetic ${className}`}>
      {children}
    </span>
  )
}
