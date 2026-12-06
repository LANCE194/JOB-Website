// Cheap soft drop shadow / glow for a region of an offscreen layer.
// A real blur every frame is expensive, so instead the region is shrunk `down`×,
// tinted to the shadow colour, and stretched back up with smoothing: the stretch
// itself softens the edges. No blur filter, a tiny fraction of the pixels.
//
// All coordinates are in canvas bitmap pixels; `dest` must have an identity transform.
// `spread` > 1 grows the silhouette around its centre (useful for a halo/glow).
const small = typeof document !== 'undefined' ? document.createElement('canvas') : null
const sctx = small?.getContext('2d')

const fit = (c, w, h) => {
  if (c.width < w) c.width = Math.ceil(w * 1.25)
  if (c.height < h) c.height = Math.ceil(h * 1.25)
}

export default function stampShadow(dest, layer, sx, sy, sw, sh, { dx = 0, dy = 0, color = 'rgba(0,0,0,0.5)', down = 6, spread = 1 } = {}) {
  if (!sctx || sw <= 0 || sh <= 0) return
  const w = Math.ceil(sw / down) + 2
  const h = Math.ceil(sh / down) + 2
  fit(small, w, h)

  sctx.globalCompositeOperation = 'source-over'
  sctx.clearRect(0, 0, w, h)
  sctx.drawImage(layer, sx, sy, sw, sh, 1, 1, w - 2, h - 2)
  // keep the shape, replace its colour
  sctx.globalCompositeOperation = 'source-in'
  sctx.fillStyle = color
  sctx.fillRect(0, 0, w, h)
  sctx.globalCompositeOperation = 'source-over'

  const ow = w * down * spread
  const oh = h * down * spread
  const ox = sx - down * spread + dx - (ow - w * down) / 2
  const oy = sy - down * spread + dy - (oh - h * down) / 2
  dest.imageSmoothingEnabled = true
  dest.drawImage(small, 0, 0, w, h, ox, oy, ow, oh)
}
