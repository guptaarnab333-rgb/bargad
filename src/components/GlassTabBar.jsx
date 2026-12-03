import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { IcChat, IcHome, IcRequests, IcSearch, IcUser } from './Icons'

/* ============================================================
   Bottom navigation: the iOS 26 tab bar
   ------------------------------------------------------------
   A capsule of frosted glass floating over the page, with the current tab
   marked by a smaller capsule inside it. Light glass in light mode, dark
   glass in dark mode, the way iOS draws it.

   The selection is concentric with the bar: it sits 4px inside, so its
   radius is the bar's radius minus 4 and the two curves run parallel. At
   Home and Profile it fits into the bar's round end exactly.

   Motion, as on iOS:
   - Tap a tab and the selection lifts into a glass lens, slides there on a
     spring with a slight overshoot, stretches along the way it is moving,
     and settles back into the bar.
   - Press and drag along the bar and the lens follows your finger, the tab
     under it brightening, then snaps to the nearest tab when you let go.
   - Touching the tab you are already on swells the lens and lets it settle.

   One spring drives the position, a second the lift. Both run outside
   React, writing transforms directly, so nothing re-renders per frame.
   ============================================================ */

const LABELS = {
  teacher: { discover: 'Students', requests: 'Requests' },
  family: { discover: 'Teachers', requests: 'Requests' },
}

/* iOS-like springs. Position: about a 0.4s response at a damping ratio of
   0.72, which overshoots by a few pixels and comes back. Lift: quicker and
   nearly critical, so the lens swells and subsides without wobbling. */
const MOVE = { k: 250, zeta: 0.72 }
const DRAG = { k: 900, zeta: 0.9 }
const LIFT = { k: 420, zeta: 0.85 }
/* How far the lens grows when lifted. */
const LENS = 0.16
const INSET = 4

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smooth = (t) => t * t * (3 - 2 * t)
const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function GlassTabBar({ role, badges = {} }) {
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

  // Which tab owns this screen, decided the way NavLink decides it.
  const path = pathname.replace(/\/+$/, '') || '/'
  const current = tabs.findIndex((t) =>
    t.end ? path === t.to : path === t.to || path.startsWith(`${t.to}/`)
  )
  const present = current >= 0

  const [ready, setReady] = useState(false)
  const barRef = useRef(null)
  const pillRef = useRef(null)
  const lensRef = useRef(null)
  const tabRefs = useRef([])

  const geo = useRef({ slots: [], span: 60, w: 60, h: 56 })
  const sim = useRef({ x: 0, v: 0, target: 0, lift: 0, lv: 0, liftTo: 0, dragging: false, pressing: false, raf: 0, last: 0 })
  const drag = useRef({ pid: -1, startX: 0, suppress: false })
  const presentRef = useRef(present)
  presentRef.current = present
  const currentRef = useRef(current)
  currentRef.current = current

  const paint = useCallback(() => {
    const g = geo.current
    const s = sim.current
    const pill = pillRef.current
    if (!pill || !g.slots.length) return

    // Stretch along the travel, a little thinner across it, so the lens
    // reads as something liquid being pulled rather than a box sliding.
    const speed = Math.abs(s.v)
    const stretch = 1 + Math.min(speed / 2600, 0.32)
    const squash = 1 - Math.min(speed / 9000, 0.07)
    const grow = 1 + LENS * s.lift
    pill.style.transform =
      `translate3d(${(s.x - g.w / 2).toFixed(2)}px,0,0) ` +
      `scale(${(stretch * grow).toFixed(4)},${(squash * grow).toFixed(4)})`
    if (lensRef.current) lensRef.current.style.opacity = s.lift.toFixed(3)

    // Each tab is "on" by how close the selection is to it; the one under the
    // lens is magnified a little, as glass would.
    g.slots.forEach((slot, i) => {
      const t = presentRef.current || s.dragging ? smooth(clamp(1 - Math.abs(s.x - slot) / (g.span * 0.6), 0, 1)) : 0
      const el = tabRefs.current[i]
      if (!el) return
      el.style.setProperty('--g-t', t.toFixed(3))
      el.style.setProperty('--g-mag', (1 + 0.1 * s.lift * t).toFixed(3))
    })
  }, [])

  const loop = useCallback(
    (now) => {
      const s = sim.current
      s.raf = 0
      const dt = Math.min((now - s.last) / 1000, 1 / 30)
      s.last = now
      const P = s.dragging ? DRAG : MOVE
      const kx = P.k
      const cx = 2 * P.zeta * Math.sqrt(kx)
      const kl = LIFT.k
      const cl = 2 * LIFT.zeta * Math.sqrt(kl)
      let step = dt
      while (step > 0) {
        const h = Math.min(step, 1 / 240)
        s.v += (-kx * (s.x - s.target) - cx * s.v) * h
        s.x += s.v * h
        s.lv += (-kl * (s.lift - s.liftTo) - cl * s.lv) * h
        s.lift += s.lv * h
        step -= h
      }
      s.lift = clamp(s.lift, 0, 1.15)
      // The lens comes down once it has nearly arrived, unless a finger is
      // still holding it up.
      if (!s.dragging && !s.pressing && Math.abs(s.x - s.target) < 4 && Math.abs(s.v) < 260) s.liftTo = 0
      const moving =
        Math.abs(s.x - s.target) > 0.05 ||
        Math.abs(s.v) > 0.5 ||
        Math.abs(s.lift - s.liftTo) > 0.002 ||
        Math.abs(s.lv) > 0.01 ||
        s.dragging ||
        s.pressing
      if (moving) {
        paint()
        s.raf = requestAnimationFrame(loop)
      } else {
        s.x = s.target
        s.v = 0
        s.lift = s.liftTo
        s.lv = 0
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

  const moveTo = useCallback(
    (x, { lift = true, animate = true } = {}) => {
      const s = sim.current
      s.target = x
      if (!animate || reducedMotion()) {
        if (s.raf) cancelAnimationFrame(s.raf)
        s.raf = 0
        s.x = x
        s.v = 0
        s.lift = s.liftTo = 0
        s.lv = 0
        paint()
        return
      }
      if (lift) s.liftTo = 1
      run()
    },
    [paint, run]
  )

  const measure = useCallback(() => {
    const bar = barRef.current
    if (!bar) return false
    const g = geo.current
    g.slots = tabRefs.current.map((t) => (t ? t.offsetLeft + t.offsetWidth / 2 : 0))
    g.span = g.slots.length > 1 ? g.slots[1] - g.slots[0] : bar.offsetWidth
    g.w = tabRefs.current[0]?.offsetWidth ?? 60
    g.h = bar.offsetHeight - INSET * 2
    const pill = pillRef.current
    if (pill) {
      pill.style.width = `${g.w}px`
      pill.style.height = `${g.h}px`
    }
    return g.slots.length > 0 && bar.offsetWidth > 40
  }, [])

  useLayoutEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const layout = () => {
      if (!measure()) return
      const s = sim.current
      if (s.raf) cancelAnimationFrame(s.raf)
      s.raf = 0
      const slot = geo.current.slots[currentRef.current]
      if (slot !== undefined) s.x = s.target = slot
      s.v = 0
      s.lift = s.liftTo = 0
      s.lv = 0
      paint()
      setReady(true)
    }
    layout()
    const ro = new ResizeObserver(layout)
    ro.observe(bar)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(sim.current.raf)
      sim.current.raf = 0
    }
  }, [measure, paint, role])

  // Follow the route. Arriving from a screen no tab owns, the selection
  // appears in place instead of sliding in from wherever it last was.
  const wasPresent = useRef(present)
  const first = useRef(true)
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      wasPresent.current = present
      return
    }
    const slot = geo.current.slots[current]
    if (slot === undefined) paint()
    else moveTo(slot, { animate: wasPresent.current })
    wasPresent.current = present
  }, [current, present, moveTo, paint])

  /* ---- Touch: press, drag, release ---- */
  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    drag.current = { pid: e.pointerId, startX: e.clientX, suppress: false }
    // Touching the tab you are on swells the lens straight away.
    const s = sim.current
    const bar = barRef.current
    if (!bar || !presentRef.current || reducedMotion()) return
    const x = e.clientX - bar.getBoundingClientRect().left
    if (Math.abs(x - s.x) < geo.current.w / 2) {
      s.pressing = true
      s.liftTo = 1
      run()
    }
  }
  const onPointerMove = (e) => {
    const d = drag.current
    const s = sim.current
    const bar = barRef.current
    if (e.pointerId !== d.pid || !bar) return
    if (!s.dragging && Math.abs(e.clientX - d.startX) < 6) return
    if (!s.dragging) {
      s.dragging = true
      d.suppress = true
      // Capture keeps the drag alive if the finger leaves the bar. A browser
      // may refuse it (an unknown pointer); the drag still works without.
      try {
        bar.setPointerCapture(d.pid)
      } catch {}
    }
    e.preventDefault()
    const g = geo.current
    s.target = clamp(e.clientX - bar.getBoundingClientRect().left, g.slots[0], g.slots[g.slots.length - 1])
    s.liftTo = 1
    run()
  }
  const release = (e) => {
    const d = drag.current
    const s = sim.current
    if (e.pointerId !== d.pid) return
    d.pid = -1
    s.pressing = false
    if (!s.dragging) {
      run() // let a pressed lens settle
      return
    }
    s.dragging = false
    let near = 0
    let nd = Infinity
    geo.current.slots.forEach((slot, i) => {
      const dist = Math.abs(s.target - slot)
      if (dist < nd) {
        nd = dist
        near = i
      }
    })
    if (near === currentRef.current) moveTo(geo.current.slots[near])
    else navigate(tabs[near].to)
    setTimeout(() => {
      drag.current.suppress = false
    }, 0)
  }

  return (
    <nav
      className="gbar"
      aria-label="Main"
      ref={barRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <span className="gbar__glass" aria-hidden="true" />
      <span
        ref={pillRef}
        className="gbar__pill"
        aria-hidden="true"
        style={{ opacity: ready && present ? 1 : 0 }}
      >
        <span ref={lensRef} className="gbar__lens" />
      </span>

      {tabs.map(({ to, end, label, Icon, badge }, i) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className="gtab"
          ref={(el) => {
            tabRefs.current[i] = el
          }}
          onClick={(e) => {
            if (drag.current.suppress) e.preventDefault()
            // Tapping the tab you are on: the lens swells and settles.
            else if (i === currentRef.current) moveTo(geo.current.slots[i])
          }}
          draggable={false}
        >
          {({ isActive }) => (
            <span className="gtab__in">
              <span className="gtab__icon">
                <Icon size={22} sw={isActive ? 2.3 : 1.8} />
                {badge > 0 && <span className="tab__badge num">{badge}</span>}
              </span>
              <span className="gtab__label">{label}</span>
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
