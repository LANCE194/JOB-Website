import { useEffect, useRef } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'

// Shared modal behaviour: Escape closes, page scroll is locked, focus moves into the
// dialog (an element with `data-autofocus` wins), Tab stays inside it, and focus goes
// back to whatever opened it on close. Attach the returned ref to the dialog element.
export default function useModal(open, onClose) {
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    const node = dialogRef.current
    const opener = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusables = () => (node ? [...node.querySelectorAll(FOCUSABLE)] : [])
    const first = node?.querySelector('[data-autofocus]') || focusables()[0] || node
    first?.focus({ preventScroll: true })

    const onKey = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current?.()
      } else if (e.key === 'Tab') {
        const items = focusables()
        if (!items.length) return
        const head = items[0]
        const tail = items[items.length - 1]
        if (e.shiftKey && document.activeElement === head) {
          e.preventDefault()
          tail.focus()
        } else if (!e.shiftKey && document.activeElement === tail) {
          e.preventDefault()
          head.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      opener?.focus?.({ preventScroll: true })
    }
  }, [open])

  return dialogRef
}
