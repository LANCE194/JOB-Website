// Word-by-word reveal: each word rises, fades and unblurs a beat after the one before.
// `show` starts the animation (pass a scroll-reveal flag, or true to play on mount).
// The text stays a normal, selectable string for screen readers and search engines:
// the animated copy is aria-hidden and an sr-only copy carries the real text.
export default function WordReveal({ text, show, delay = 0, stagger = 55, wordClassName = '' }) {
  const words = text.split(' ').filter(Boolean)
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, i) => (
          <span key={`${word}-${i}`}>
            <span
              className={`inline-block transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${wordClassName}`}
              style={{
                transitionDelay: show ? `${delay + i * stagger}ms` : '0ms',
                opacity: show ? 1 : 0,
                transform: show ? 'translateY(0)' : 'translateY(0.45em)',
                filter: show ? 'blur(0)' : 'blur(8px)',
              }}
            >
              {word}
            </span>
            {i < words.length - 1 && ' '}
          </span>
        ))}
      </span>
    </>
  )
}
