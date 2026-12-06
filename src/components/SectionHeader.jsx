import useReveal from '../hooks/useReveal'
import WordReveal from './WordReveal'

// Shared section heading: numbered eyebrow, title, short lead.
// The eyebrow rule draws in, the title reveals word by word, then the lead fades up.
// `highlight` is an optional last phrase drawn in the blue → cyan gradient.
export default function SectionHeader({ index, eyebrow, title, highlight, lead, children, className = '' }) {
  const [ref, inView] = useReveal()
  const titleWords = title.split(' ').length
  const leadDelay = 150 + (titleWords + (highlight ? highlight.split(' ').length : 0)) * 55

  const fade = (ms) => ({
    className: 'transition-[opacity,transform] duration-700 ease-out',
    style: {
      transitionDelay: inView ? `${ms}ms` : '0ms',
      opacity: inView ? 1 : 0,
      transform: inView ? 'translateY(0)' : 'translateY(12px)',
    },
  })

  return (
    <div ref={ref} className={`max-w-2xl ${className}`}>
      <p className={`eyebrow ${fade(0).className}`} style={fade(0).style}>
        <span className="tabular-nums text-muted">{index}</span>
        <span
          aria-hidden
          className="h-px bg-gradient-to-r from-accent to-accent2 transition-[width] delay-200 duration-700 ease-out"
          style={{ width: inView ? '2.5rem' : '0rem' }}
        />
        {eyebrow}
      </p>
      <h2 className="mt-4 text-3xl font-bold leading-tight text-cream sm:text-4xl lg:text-[2.75rem]">
        <WordReveal text={title} show={inView} delay={120} />
        {highlight && (
          <>
            {' '}
            <WordReveal text={highlight} show={inView} delay={120 + titleWords * 55} wordClassName="text-gradient animate-gradientShift" />
          </>
        )}
      </h2>
      {lead && (
        <p className={`mt-4 max-w-xl text-base leading-relaxed text-muted ${fade(leadDelay).className}`} style={fade(leadDelay).style}>
          {lead}
        </p>
      )}
      {children && (
        <div className={fade(leadDelay + 100).className} style={fade(leadDelay + 100).style}>
          {children}
        </div>
      )}
    </div>
  )
}
