import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { IcChat, IcHome, IcRequests, IcSearch, IcUser } from './Icons'
import { radiusFor, squircleCorner, squircleCornerPoints } from '../lib/squircle'

/* ============================================================
   Bottom navigation: Meniscus
   ------------------------------------------------------------
   Ported from "Meniscus, Liquid Bottom Navigation Bar" by Code and Chill
   (a free piece on 21st.dev). The geometry and the spring are theirs; the
   paint is Bargad's.

   The bar's top edge is a liquid surface and the tab you are on is a bead
   the surface dips under. The dip is one socket cut into a single SVG path,
   so it leans into the direction of travel and stretches with speed. One
   critically damped spring drives it: it arrives without overshoot or
   wobble, which is the only kind of motion Signal allows.

   What changed in the port:
   - Every tab keeps its name. The original shows a label only under the
     selected tab; a parent opening this for the second time should not
     have to guess what an icon means.
   - One bead colour, not a colour per tab. A colour here is a state, and
     "which tab you are on" is not one of the four.
   - No gradient plate, rim or glow. The bar is the flat nav ink it was.
   - The stretch is turned down (LIQUID below), so it reads as the bar
     moving rather than as jelly.
   - They are links, not tabs: each one goes somewhere and has an address,
     so it stays a nav of links with aria-current.
   ============================================================ */

const LABELS = {
  teacher: { discover: 'Students', requests: 'Requests' },
  family: { discover: 'Teachers', requests: 'Requests' },
}

/* Spring stiffness for a tap. Lower is slower. */
const STIFFNESS = 170
/* How much the surface leans and stretches with speed. The original runs
   at 1; this is just over half, enough to see, not enough to wobble. */
const LIQUID = 0.55

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smooth = (t) => t * t * (3 - 2 * t)
// Half-width of a socket built from a shoulder of radius s tangent to the top
// edge and a bowl of radius rb centred at (·, by): external tangency.
const reach = (s, rb, by) => Math.sqrt(Math.max((s + rb) ** 2 - (s - by) ** 2, 1))
const n2 = (v) => v.toFixed(2)

/* The bar with no dip: shown on a screen that no tab owns, like a teacher's
   profile opened from a search. */
/* The bar's four corners are continuous (superellipse, n = 4) like every
   other rounded surface in the app; see src/lib/squircle.js. */
const sq = (which, { W, H, R }) => squircleCorner(which, W, H, R)

/* The last 40% of a superellipse corner is flat to within 0.007 of its
   radius (0.13px on this bar), so the dip may begin there. That gives the
   end tabs back the width a softer corner would otherwise take from them. */
const FLAT = 0.6
const through = (pts) => pts.map(([x, y]) => `L${n2(x)} ${n2(y)}`).join('')

/* Which outline the bar draws. Both are kept so they can be compared; the
   rest of the bar (bead, dip, spring, labels) is the same for either.
   'capsule'   the ends are full half circles, the shape of the iOS 26 tab
               bar: the radius is half the bar's height.
   'squircle'  continuous corners sized from the bar's height (11%, kept
               between 20 and 24px), as in the rest of the app. */
const SHAPE = 'capsule'

function plainPath(g) {
  if (SHAPE === 'capsule') return capsulePlain(g)
  return `M0 ${n2(g.R)}` + sq('tl', g) + sq('tr', g) + sq('br', g) + sq('bl', g) + 'Z'
}

/* ---- Capsule ---- */

const half = Math.PI / 2

function capsulePlain({ W, H }) {
  const R = H / 2
  return (
    `M0 ${n2(R)}A${n2(R)} ${n2(R)} 0 0 1 ${n2(R)} 0` +
    `L${n2(W - R)} 0A${n2(R)} ${n2(R)} 0 0 1 ${n2(W - R)} ${n2(H)}` +
    `L${n2(R)} ${n2(H)}A${n2(R)} ${n2(R)} 0 0 1 0 ${n2(R)}Z`
  )
}

/* A capsule's ends are curved all the way to the top, so there is no flat
   run near Home or Profile for the dip to sit on, and pushing the tabs in
   far enough to make one squeezes the labels on a 360px phone. So the top
   edge is drawn as whichever is deeper at each point: the capsule's own
   curve, or the dip. Near the middle that is just the dip; near an end the
   dip eats into the round end, the way a drop pressed into the end of a
   tube would. */
function capsuleSocket({ W, H }, bx, rb, sL, sR) {
  const R = H / 2
  const wing = (s, side) => {
    const sx = bx + side * reach(s, rb, 0)
    return { sx, tx: sx + ((bx - sx) / (s + rb)) * s }
  }
  const A = wing(sL, -1)
  const B = wing(sR, 1)
  // How far below the bar's top line the dip is at x: shoulder, bowl,
  // shoulder, each tangent to the next.
  const dip = (x) => {
    if (x <= A.sx || x >= B.sx) return 0
    if (x <= A.tx) {
      const d = x - A.sx
      return sL - Math.sqrt(Math.max(0, sL * sL - d * d))
    }
    if (x >= B.tx) {
      const d = B.sx - x
      return sR - Math.sqrt(Math.max(0, sR * sR - d * d))
    }
    const d = x - bx
    return Math.sqrt(Math.max(0, rb * rb - d * d))
  }
  const pts = []
  const N = 32
  // Left end, from the middle of its edge up to the top.
  for (let i = 0; i <= N; i++) {
    const p = (i / N) * half
    const x = R - R * Math.cos(p)
    pts.push([x, Math.max(R - R * Math.sin(p), dip(x))])
  }
  // The straight top, sampled only where the dip is.
  const from = Math.max(R, A.sx)
  const to = Math.min(W - R, B.sx)
  for (let x = from; x < to; x += 1.25) pts.push([x, dip(x)])
  if (to > from) pts.push([to, dip(to)])
  // Right end, from the top down to the middle of its edge.
  for (let i = 0; i <= N; i++) {
    const p = (i / N) * half
    const x = W - R + R * Math.sin(p)
    pts.push([x, Math.max(R - R * Math.cos(p), dip(x))])
  }
  return (
    `M${pts.map(([x, y]) => `${n2(x)} ${n2(y)}`).join('L')}` +
    `A${n2(R)} ${n2(R)} 0 0 1 ${n2(W - R)} ${n2(H)}` +
    `L${n2(R)} ${n2(H)}A${n2(R)} ${n2(R)} 0 0 1 0 ${n2(R)}Z`
  )
}

/* One closed path. Along the top edge the flat run is interrupted by a socket
   of three tangent arcs: a convex shoulder down, a concave bowl that wraps the
   bead, and a shoulder back up. The two shoulder radii are independent; that
   is where the liquid lives. */
function socketPath(g, bx, rb, sL, sR) {
  if (SHAPE === 'capsule') return capsuleSocket(g, bx, rb, sL, sR)
  const { W, H, R } = g
  const by = 0
  const wing = (s, side) => {
    const L = s + rb
    const sx = bx + side * reach(s, rb, by)
    return { sx, tx: sx + ((bx - sx) / L) * s, ty: s + ((by - s) / L) * s }
  }
  const A = wing(sL, -1)
  const B = wing(sR, 1)
  const a0 = Math.atan2(A.ty - by, A.tx - bx)
  const a1 = Math.atan2(B.ty - by, B.tx - bx)
  let sweep = ((a0 - a1) * 180) / Math.PI
  while (sweep < 0) sweep += 360
  const large = sweep > 180 ? 1 : 0
  const sxL = clamp(A.sx, R * FLAT, W - R * FLAT)
  const sxR = clamp(B.sx, R * FLAT, W - R * FLAT)
  const tl = squircleCornerPoints('tl', W, H, R).filter(([x]) => x <= sxL)
  const tr = squircleCornerPoints('tr', W, H, R).filter(([x]) => x >= sxR)
  return (
    `M0 ${n2(R)}` +
    through(tl) +
    `L${n2(sxL)} 0` +
    `A${n2(sL)} ${n2(sL)} 0 0 1 ${n2(A.tx)} ${n2(A.ty)}` +
    `A${n2(rb)} ${n2(rb)} 0 ${large} 0 ${n2(B.tx)} ${n2(B.ty)}` +
    `A${n2(sR)} ${n2(sR)} 0 0 1 ${n2(sxR)} 0` +
    through(tr) +
    sq('br', g) +
    sq('bl', g) +
    'Z'
  )
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function TabBar({ role, badges = {} }) {
  const base = role === 'teacher' ? '/t' : '/f'
  const L = LABELS[role]
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const tabs = [
    { to: base, end: true, label: 'Home', Icon: IcHome },
    { to: `${base}/discover`, label: L.discover, Icon: IcSearch },
    { to: `${base}/requests`, label: L.requests, Icon: IcRequests, badge: badges.requests },
    { to: `${base}/messages`, label: 'Messages', Icon: IcChat, badge: badges.messages },
    { to: `${base}/profile`, label: 'Profile', Icon: IcUser },
  ]

  // Which tab owns this screen, decided the same way NavLink decides it.
  const path = pathname.replace(/\/+$/, '') || '/'
  const current = tabs.findIndex((t) =>
    t.end ? path === t.to : path === t.to || path.startsWith(`${t.to}/`)
  )
  const present = current >= 0

  const [ready, setReady] = useState(false)
  const dockRef = useRef(null)
  const pathRef = useRef(null)
  const svgRef = useRef(null)
  const beadRef = useRef(null)
  const tabRefs = useRef([])
  const iconRefs = useRef([])

  // Mutable animation state lives in refs: the spring runs outside React.
  const geo = useRef({ W: 0, H: 0, R: 22, D: 44, RB: 28, S: 10, slots: [], span: 70 })
  const sim = useRef({ x: 0, v: 0, target: 0, dragging: false, raf: 0, last: 0 })
  const drag = useRef({ pid: -1, startX: 0, suppress: false })
  const presentRef = useRef(present)
  presentRef.current = present

  const paint = useCallback(() => {
    const g = geo.current
    const s = sim.current
    const path = pathRef.current
    const bead = beadRef.current
    if (!path || !bead || !g.slots.length) return

    if (!presentRef.current && !s.dragging) {
      path.setAttribute('d', plainPath(g))
      tabRefs.current.forEach((t) => t?.style.setProperty('--mn-t', '0'))
      return
    }

    // q = signed speed, −1…1. The trailing shoulder draws out long, the
    // leading one tightens, so the socket smears behind the weight in it.
    const q = clamp(s.v / 1100, -1, 1) * (s.dragging ? 0.5 : 1) * LIQUID
    const mag = Math.abs(q)
    const sL = clamp(g.S * (1 + 0.06 * mag + 0.4 * q), g.S * 0.55, g.S * 2.1)
    const sR = clamp(g.S * (1 + 0.06 * mag - 0.4 * q), g.S * 0.55, g.S * 2.1)
    path.setAttribute('d', socketPath(g, s.x, g.RB, sL, sR))

    // Volume-preserving squash along the travel.
    const sx = 1 + 0.06 * Math.min(mag, 1)
    bead.style.transform = `translate3d(${s.x.toFixed(2)}px,0,0) scale(${sx.toFixed(3)},${(1 / sx).toFixed(3)})`

    // Icons rise into the bead as it passes over them.
    g.slots.forEach((slot, i) => {
      const dx = Math.abs(s.x - slot)
      tabRefs.current[i]?.style.setProperty(
        '--mn-t',
        smooth(clamp(1 - dx / (g.span * 0.55), 0, 1)).toFixed(3)
      )
    })
  }, [])

  const loop = useCallback(
    (now) => {
      const s = sim.current
      s.raf = 0
      const dt = Math.min((now - s.last) / 1000, 1 / 30)
      s.last = now
      // Critically damped (ζ = 1): it arrives without overshoot or wobble.
      const K = s.dragging ? 900 : STIFFNESS
      const C = 2 * Math.sqrt(K)
      let step = dt
      while (step > 0) {
        const h = Math.min(step, 1 / 240)
        s.v += (-K * (s.x - s.target) - C * s.v) * h
        s.x += s.v * h
        step -= h
      }
      if (Math.abs(s.x - s.target) > 0.05 || Math.abs(s.v) > 0.6 || s.dragging) {
        paint()
        s.raf = requestAnimationFrame(loop)
      } else {
        s.x = s.target
        s.v = 0
        paint()
      }
    },
    [paint]
  )

  const run = useCallback(() => {
    const s = sim.current
    if (s.raf) return
    s.last = performance.now()
    s.raf = requestAnimationFrame(loop)
  }, [loop])

  const jumpTo = useCallback(
    (to, animate) => {
      const s = sim.current
      s.target = to
      if (!animate || (reducedMotion() && !s.dragging)) {
        if (s.raf) cancelAnimationFrame(s.raf)
        s.raf = 0
        s.x = to
        s.v = 0
        paint()
        return
      }
      run()
    },
    [paint, run]
  )

  // Every dimension is derived from the measured bar.
  const measure = useCallback(() => {
    const dock = dockRef.current
    if (!dock) return false
    const r = dock.getBoundingClientRect()
    const W = Math.round(r.width)
    const H = Math.round(r.height)
    if (W < 40 || H < 30) return false
    const g = geo.current
    g.slots = tabRefs.current.map((t) => (t ? t.offsetLeft + t.offsetWidth / 2 : 0))
    g.span = g.slots.length > 1 ? g.slots[1] - g.slots[0] : W
    g.W = W
    g.H = H
    let D = Math.min(H * 0.68, g.span * 0.78)
    if (SHAPE === 'capsule') {
      // Half the height: a full half circle at each end. The dip may cut into
      // those ends, so the bead never has to shrink to make room.
      g.R = H / 2
    } else {
      // A medium surface, with its own band: below about 20px a 64px dark bar
      // reads as a toolbar slab rather than something floating over the page.
      g.R = radiusFor('surface', H, { floor: 20, cap: 24 })
      const room = g.slots[0] - g.R * FLAT - 6
      for (let i = 0; i < 3; i++) {
        const hw = reach(D * 0.22, D / 2 + 6, 0)
        if (hw <= room) break
        D *= room / hw
      }
    }
    g.D = Math.max(Math.round(D), 30)
    g.S = g.D * 0.22
    g.RB = g.D / 2 + 6
    svgRef.current?.setAttribute('viewBox', `0 0 ${W} ${H}`)
    dock.style.setProperty('--mn-bead', `${g.D}px`)
    // The icon rises from where it rests to the bar's top edge, which is
    // where the bead's centre sits. Measured from layout, not from the
    // bounding box, because the box already includes the rise.
    const tab = tabRefs.current[0]
    const icon = iconRefs.current[0]
    if (tab && icon) {
      dock.style.setProperty('--mn-rise', `${(tab.offsetTop + icon.offsetTop + icon.offsetHeight / 2).toFixed(1)}px`)
    }
    return true
  }, [])

  const currentRef = useRef(current)
  currentRef.current = current

  useLayoutEffect(() => {
    const dock = dockRef.current
    if (!dock) return
    const layout = () => {
      if (!measure()) return
      const s = sim.current
      if (s.raf) cancelAnimationFrame(s.raf)
      s.raf = 0
      const slot = geo.current.slots[currentRef.current]
      if (slot !== undefined) s.x = s.target = slot
      s.v = 0
      paint()
      setReady(true)
    }
    layout()
    const ro = new ResizeObserver(layout)
    ro.observe(dock)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(sim.current.raf)
      sim.current.raf = 0
    }
  }, [measure, paint, role])

  // Follow the route with the spring. Arriving from a screen no tab owns,
  // the bead appears in place rather than sliding in from wherever it was.
  const wasPresent = useRef(present)
  const first = useRef(true)
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      wasPresent.current = present
      return
    }
    const slot = geo.current.slots[current]
    if (slot === undefined) {
      paint()
    } else {
      jumpTo(slot, wasPresent.current)
    }
    wasPresent.current = present
  }, [current, present, jumpTo, paint])

  // Drag the bead: the surface follows the finger, and letting go opens the
  // tab it is nearest to.
  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if (!presentRef.current) return
    drag.current = { pid: e.pointerId, startX: e.clientX, suppress: false }
  }
  const onPointerMove = (e) => {
    const d = drag.current
    const s = sim.current
    const dock = dockRef.current
    if (e.pointerId !== d.pid || !dock) return
    if (!s.dragging && Math.abs(e.clientX - d.startX) < 7) return
    if (!s.dragging) {
      s.dragging = true
      d.suppress = true
      dock.dataset.dragging = ''
      // Capture keeps the drag alive if the finger leaves the bar. A browser
      // may refuse it (an unknown pointer); the drag still works without.
      try {
        dock.setPointerCapture(d.pid)
      } catch {}
    }
    e.preventDefault()
    const g = geo.current
    s.target = clamp(
      e.clientX - dock.getBoundingClientRect().left,
      g.slots[0],
      g.slots[g.slots.length - 1]
    )
    run()
  }
  const release = (e) => {
    const d = drag.current
    const s = sim.current
    if (e.pointerId !== d.pid) return
    d.pid = -1
    if (!s.dragging) return
    s.dragging = false
    delete dockRef.current?.dataset.dragging
    let near = 0
    let nd = Infinity
    geo.current.slots.forEach((slot, i) => {
      const dist = Math.abs(s.target - slot)
      if (dist < nd) {
        nd = dist
        near = i
      }
    })
    if (near === currentRef.current) jumpTo(geo.current.slots[near], true)
    else navigate(tabs[near].to)
    // The click that follows a drag must not also navigate.
    setTimeout(() => {
      drag.current.suppress = false
    }, 0)
  }

  return (
    <nav
      className="tabbar"
      data-shape={SHAPE}
      aria-label="Main"
      ref={dockRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {/* The shadow sits under the bar's lower half only, so the dip never
          shows a shadow edge through it. */}
      <span className="tabbar__ground" aria-hidden="true" />
      <svg ref={svgRef} className="tabbar__plate" aria-hidden="true" focusable="false" preserveAspectRatio="none">
        <path ref={pathRef} />
      </svg>
      <span
        ref={beadRef}
        className="tabbar__bead"
        aria-hidden="true"
        style={{ opacity: ready && present ? 1 : 0 }}
      />

      {tabs.map(({ to, end, label, Icon, badge }, i) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className="tab"
          ref={(el) => {
            tabRefs.current[i] = el
          }}
          onClick={(e) => {
            if (drag.current.suppress) e.preventDefault()
          }}
          draggable={false}
        >
          {({ isActive }) => (
            <>
              <span
                className="tab__icon"
                ref={(el) => {
                  iconRefs.current[i] = el
                }}
              >
                <Icon size={22} sw={isActive ? 2.3 : 1.8} />
                {badge > 0 && <span className="tab__badge num">{badge}</span>}
              </span>
              <span className="tab__label">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
