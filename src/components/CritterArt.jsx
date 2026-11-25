// Renders one creature's SVG markup (trusted, static strings from data/critters.js).
export default function CritterArt({ art, className = '' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: art }}
    />
  )
}
