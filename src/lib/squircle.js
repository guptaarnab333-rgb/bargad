/* ============================================================
   Continuous corners
   ------------------------------------------------------------
   Every rounded surface in Bargad uses an Apple-style continuous corner: a
   superellipse with exponent n = 4 (|x|⁴ + |y|⁴ = 1) in place of a quarter
   circle. A circular corner joins its straight edge with a sudden jump in
   curvature; the superellipse starts with zero curvature, so the edge eases
   into the bend (G2 continuity). It is why an iPhone icon looks poured
   rather than cut.

   Radius is never a fixed number. It is a share of the element's own
   shorter side, measured live, so a card on a 320px phone and the same card
   on a tablet keep the same proportion:

     control    icon tiles, small controls      13.5%, kept between 12 and 16px
     card       cards in lists, floating panels  11%,   kept between 24 and 28px
     surface    inputs, rows, cells, bubbles     11%,   kept between 14 and 28px
     container  sheets, large blocks             9%,    kept between 24 and 36px
     pill       buttons, chips, options          50%, left to CSS

   Concentric: when an element sits inside the corner of another rounded
   element, its corner is the outer radius minus the gap between them, so
   the two curves run parallel instead of meeting at an odd angle.

   Rendering:
   - Browsers with CSS corner-shape (Chrome) draw it natively: the computed
     radius goes on border-radius and `corner-shape: squircle` (which is
     superellipse n = 4) shapes it. Shadows and focus rings follow.
   - Everywhere else, Safari included, the same curve is written as a
     clip-path. A clip also cuts whatever paints outside the box, so focus
     rings on clipped elements are drawn just inside the edge (see
     components.css) and the one floating panel that needs a shadow takes it
     from a wrapper.

   Pills, circles, the arch avatar and the decorative blobs are left alone:
   a superellipse at 50% squares a capsule's ends off, and the others are
   shapes rather than corners.
   ============================================================ */

export const RATIO = { control: 0.135, surface: 0.11, card: 0.11, container: 0.09 }

/* A pure percentage scales linearly, and that fails at both ends. A 36px
   control at 13.5% gets a 5px corner, and a superellipse already looks
   tighter than a circle of the same radius (at 45° it sits 0.16r in from
   the corner, a circle 0.29r), so small things read as sharp rectangles
   next to the pills. At the other end, two cards of different heights in
   one list got visibly different corners.

   So each kind keeps its percentage but lives inside a band: a floor that
   keeps a small element soft, and a ceiling that keeps large ones of the
   same kind identical. Nothing is a single fixed value; within the band
   the corner still follows the element's size. */
export const BAND = {
  control: { floor: 12, cap: 16 },
  surface: { floor: 14, cap: 28 },
  // Cards sit next to each other in lists, so their band is narrow: a short
  // card and a tall one beside it must read as the same object.
  card: { floor: 24, cap: 28 },
  container: { floor: 24, cap: 36 },
}

/* A chat bubble's tail corner: small, never a hard point. */
const TAIL = 4

export function radiusFor(role, shorter, band = BAND[role]) {
  const r = Math.min(Math.max(RATIO[role] * shorter, band.floor), band.cap)
  return Math.min(r, shorter / 2)
}

/* Corner order everywhere is CSS's: top-left, top-right, bottom-right,
   bottom-left. A 0 in `corners` keeps that corner square on purpose. */
const RULES = [
  // The phone frame on a desktop. On a phone the shell is the screen itself
  // and has no corners of its own. Never clipped: its bezel is a shadow.
  {
    sel: '.shell',
    role: 'container',
    band: { floor: 44, cap: 48 },
    clip: false,
    when: () => window.matchMedia('(min-width: 600px) and (min-height: 700px)').matches,
  },
  // A bottom sheet is anchored to the bottom of the screen.
  { sel: '.sheet', role: 'container', corners: [1, 1, 0, 0] },
  { sel: '.intent, .pcard', role: 'container' },
  // A chat bubble's tail is the small corner on the speaker's side.
  { sel: '.bub--them', role: 'surface', corners: [1, 1, 1, 'tail'] },
  { sel: '.bub--me', role: 'surface', corners: [1, 1, 'tail', 1] },
  { sel: '.card, .rcard, .promo, .chatcard, .actionbar__panel, .lmap, .cal, .dtile--block', role: 'card' },
  {
    sel: [
      '.rcard__need',
      '.notice',
      '.review',
      '.prow',
      '.sharerow',
      '.kv > div',
      '.statrow > div',
      '.intent__row',
      '.input',
      '.textarea',
      '.select',
      '.otp__box',
      '.phonerow__cc',
      '.composer__input',
      '.lpick__field',
      '.lpick__row',
      '.picker__other',
      '.ghost',
    ].join(', '),
    role: 'surface',
  },
  {
    sel: '.icontile, .promo__art, .lpick__gps, .wheels__band, .skip, .lmap .leaflet-control-zoom a',
    role: 'control',
  },
]

const ALL = RULES.map((r) => r.sel).join(', ')
const ruleFor = (el) => RULES.find((r) => el.matches(r.sel))

/* ---- The curve ---- */

const STEPS = 12
const half = Math.PI / 2
const root = (v) => Math.sqrt(Math.max(0, v)) // |v|^(2/n) with n = 4
const f = (v) => +v.toFixed(2)

/* Points along one corner, in path order (clockwise from top-left). Each
   corner runs from the end of one straight edge to the start of the next,
   and is a quarter of the superellipse centred r in from both edges. */
function corner(which, w, h, r) {
  if (r <= 0) {
    const at = { tl: [0, 0], tr: [w, 0], br: [w, h], bl: [0, h] }[which]
    return [at]
  }
  const pts = []
  for (let i = 0; i <= STEPS; i++) {
    const p = (i / STEPS) * half
    const c = root(Math.cos(p))
    const s = root(Math.sin(p))
    if (which === 'tl') pts.push([r - r * c, r - r * s])
    else if (which === 'tr') pts.push([w - r + r * s, r - r * c])
    else if (which === 'br') pts.push([w - r + r * c, h - r + r * s])
    else pts.push([r - r * s, h - r + r * c])
  }
  return pts
}

/* The whole outline as an SVG path, in the element's own pixels. */
export function squirclePath(w, h, [tl, tr, br, bl]) {
  const pts = [
    ...corner('tl', w, h, tl),
    ...corner('tr', w, h, tr),
    ...corner('br', w, h, br),
    ...corner('bl', w, h, bl),
  ]
  return `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`
}

/* One corner as raw points, for drawings that need to trim it. */
export function squircleCornerPoints(which, w, h, r) {
  return corner(which, w, h, r)
}

/* One corner as path segments, for drawings that build their own outline
   (the tab bar). Starts with L, so it continues whatever came before. */
export function squircleCorner(which, w, h, r) {
  return corner(which, w, h, r)
    .map(([x, y]) => `L${f(x)} ${f(y)}`)
    .join('')
}

/* ---- Measuring and applying ---- */

const NATIVE =
  typeof CSS !== 'undefined' && CSS.supports && CSS.supports('corner-shape', 'squircle')

const radii = new WeakMap() // element -> [tl, tr, br, bl] from the current pass
const applied = new WeakMap() // element -> what was last written, to skip no-op writes

function clear(el) {
  radii.delete(el)
  if (!applied.has(el)) return
  el.style.removeProperty('border-radius')
  el.style.removeProperty('clip-path')
  delete el.dataset.sq
  applied.delete(el)
}

function shape(el) {
  const rule = ruleFor(el)
  if (!rule || (rule.when && !rule.when())) {
    clear(el)
    return
  }
  const w = el.offsetWidth
  const h = el.offsetHeight
  if (!w || !h) return

  const shorter = Math.min(w, h)
  const band = rule.band ?? BAND[rule.role]
  const base = radiusFor(rule.role, shorter, band)
  const r = (rule.corners ?? [1, 1, 1, 1]).map((k) => (k === 'tail' ? TAIL : base * k))

  // Concentric with the nearest rounded element around it, at any corner
  // that sits inside that element's own curve.
  let up = el.parentElement
  while (up && !radii.has(up)) up = up.parentElement
  if (up) {
    const R = radii.get(up)
    const a = el.getBoundingClientRect()
    const b = up.getBoundingClientRect()
    const L = a.left - b.left
    const T = a.top - b.top
    const Rt = b.right - a.right
    const B = b.bottom - a.bottom
    ;[
      [L, T],
      [Rt, T],
      [Rt, B],
      [L, B],
    ].forEach(([x, y], i) => {
      if (rule.corners && typeof rule.corners[i] !== 'number') return
      if (rule.corners && rule.corners[i] === 0) return
      const gap = Math.max(x, y)
      // Outer radius minus the gap, kept inside this element's own band so
      // a deep inset never turns the inner corner into a point.
      if (x > -0.5 && y > -0.5 && R[i] > 0 && gap < R[i]) {
        r[i] = Math.min(Math.max(R[i] - Math.max(0, gap), band.floor), band.cap, shorter / 2)
      }
    })
  }
  radii.set(el, r)

  const clip = !NATIVE && rule.clip !== false
  const key = `${r.map(f).join(' ')}|${clip ? `${w}x${h}` : ''}`
  if (applied.get(el) === key) return
  applied.set(el, key)

  el.style.borderRadius = r.map((v) => `${f(v)}px`).join(' ')
  el.dataset.sq = NATIVE ? 'native' : clip ? 'clip' : 'round'
  if (clip) el.style.clipPath = `path('${squirclePath(w, h, r)}')`
  else el.style.removeProperty('clip-path')
}

/* Document order puts every ancestor before its descendants, so an outer
   radius is always known by the time its inner element asks for it. */
function shapeAll() {
  for (const el of document.querySelectorAll(ALL)) shape(el)
}

let started = false

export function installSquircles() {
  if (started || typeof window === 'undefined' || !('ResizeObserver' in window)) return
  started = true

  // Any size change can move a corner, and an outer element's change moves
  // its inner ones, so one pass over everything. It runs after layout and
  // before paint, so a new or resized element never shows its old corners.
  const ro = new ResizeObserver(shapeAll)

  const take = (node) => {
    if (node.nodeType !== 1) return
    if (node.matches(ALL)) ro.observe(node)
    node.querySelectorAll(ALL).forEach((el) => ro.observe(el))
  }
  const drop = (node) => {
    if (node.nodeType !== 1) return
    if (node.matches(ALL)) ro.unobserve(node)
    node.querySelectorAll(ALL).forEach((el) => ro.unobserve(el))
  }

  // A class change can move an element in or out of a rule without changing
  // its size, so the resize observer would never hear about it. One pass is
  // queued for the end of the current task instead: still before paint.
  let queued = false
  const soon = () => {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      shapeAll()
    })
  }

  new MutationObserver((records) => {
    for (const rec of records) {
      rec.addedNodes.forEach(take)
      rec.removedNodes.forEach(drop)
      if (rec.type === 'attributes' && rec.target.nodeType === 1) {
        const el = rec.target
        if (el.matches(ALL)) {
          ro.observe(el)
          soon()
        } else if (applied.has(el)) {
          clear(el)
          soon()
        }
      }
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })

  take(document.body)
}
