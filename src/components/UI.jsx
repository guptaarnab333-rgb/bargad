import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { IcBack, IcCamera, IcCheck, IcSearch, IcSliders, IcStar, IcX } from './Icons'
import Doodle from './Doodle'
import { initials, subjectCategory, tintFor } from '../lib/utils'
import { ACADEMIC_SUBJECTS, ACTIVITY_SUBJECTS, CATEGORIES, SUBJECTS } from '../data/seed'

/* ---------------- Button ----------------
   Solid pill, label only. No icon token, no arrow. */
export function Button({
  children,
  variant = 'primary',
  size,
  block = false,
  className = '',
  ...p
}) {
  const cls = [
    'btn',
    variant !== 'primary' && `btn--${variant}`,
    size === 'sm' && 'btn--sm',
    block && 'btn--block',
    // Not-ready: muted, but still tappable, and tapping says what is missing.
    p['aria-disabled'] === true && 'btn--waiting',
    className,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button className={cls} {...p}>
      {children}
    </button>
  )
}

/* ---------------- Chip ---------------- */
export function Chip({ tone, children, lg, onTint, className = '', ...p }) {
  const cls = ['chip', tone && `chip--${tone}`, lg && 'chip--lg', onTint && 'chip--onTint', className]
    .filter(Boolean)
    .join(' ')
  return (
    <span className={cls} {...p}>
      {children}
    </span>
  )
}

/* ---------------- Avatar ----------------
   Round, with an initials fallback if the file is missing or the network is
   down. The arch shape from the reference poster survives on the welcome tiles,
   but on a face it read as a headstone. */
export function Avatar({ name = '', size = 44, shape = 'round', photo, className = '' }) {
  const [failed, setFailed] = useState(false)
  const showPhoto = photo && !failed
  const cls = [
    'avatar',
    `avatar--${size}`,
    shape === 'arch' && 'avatar--arch',
    shape === 'round' && 'avatar--round',
    className,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <span className={cls} style={showPhoto ? undefined : { background: tintFor(name) }}>
      {showPhoto ? (
        <img src={photo} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        initials(name)
      )}
    </span>
  )
}

/* ---------------- Avatar you can change ----------------
   A photo is picked from the camera roll, centre-cropped square and scaled to
   400px before it is stored, because the whole profile lives in localStorage
   and a phone photo straight off the sensor is several megabytes of base64.
   At this size it is about 40KB, which the quota carries comfortably. */
export function AvatarInput({ name, photo, size = 96, onChange }) {
  const file = useRef(null)
  const [busy, setBusy] = useState(false)

  const take = (f) => {
    if (!f) return
    setBusy(true)
    const url = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => {
      const S = 400
      const side = Math.min(img.width, img.height)
      const c = document.createElement('canvas')
      c.width = S
      c.height = S
      const ctx = c.getContext('2d')
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S)
      URL.revokeObjectURL(url)
      onChange(c.toDataURL('image/jpeg', 0.82))
      setBusy(false)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      setBusy(false)
    }
    img.src = url
  }

  return (
    <span className="avatarin">
      <Avatar name={name} photo={photo} size={size} />
      <button
        type="button"
        className="avatarin__btn"
        aria-label={photo ? 'Change your photo' : 'Add a photo'}
        onClick={() => file.current?.click()}
      >
        {busy ? '…' : <IcCamera size={15} />}
      </button>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          take(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {photo && (
        <button type="button" className="avatarin__clear" onClick={() => onChange(null)}>
          Remove
        </button>
      )}
    </span>
  )
}

/* ---------------- Top bar ---------------- */
export function TopBar({ title, back, right, onBack }) {
  const nav = useNavigate()
  return (
    <header className="topbar">
      {back && (
        <button
          className="iconbtn"
          aria-label="Go back"
          onClick={() => (onBack ? onBack() : nav(-1))}
        >
          <IcBack size={20} />
        </button>
      )}
      {/* Find Teachers, Messages and Requests had no heading of any level,
          because the only title on them was rendered as a span. */}
      <h1 className="topbar__title u-grow u-truncate">{title}</h1>
      {right}
    </header>
  )
}

/* ---------------- Segmented control ---------------- */
export function Segmented({ items, value, onChange }) {
  return (
    <div className="seg" role="tablist">
      {items.map((it) => (
        <button
          key={it.id}
          role="tab"
          aria-selected={value === it.id}
          className="seg__item"
          onClick={() => onChange(it.id)}
        >
          {it.label}
          {it.count > 0 && <span className="seg__count num">{it.count}</span>}
        </button>
      ))}
    </div>
  )
}

/* ---------------- Switch ---------------- */
export function Switch({ checked, onChange, label }) {
  return (
    <button
      className="switch"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    />
  )
}

/* ---------------- Fields ---------------- */
/**
 * A labelled field.
 *
 * A <label> wrapping one input is right: tapping the words focuses the input.
 * A <label> wrapping a GROUP of controls is a trap. Clicking anywhere inside a
 * label that is not itself a control forwards the click to the label's first
 * labelable descendant, so a tap on the field's heading, its padding, or the
 * gap between two chips silently selected the first chip. Pick "Online", miss
 * the chip by four pixels on the way back, and the answer quietly became "At
 * our home".
 *
 * So a field that holds a group says so, and is a group rather than a label.
 */
export function Field({ label, hint, children, group = false }) {
  const inner = (
    <>
      {label && <span className="field__label">{label}</span>}
      {children}
      {hint && <span className="field__hint">{hint}</span>}
    </>
  )
  return group ? (
    <div className="field" role="group" aria-label={typeof label === 'string' ? label : undefined}>
      {inner}
    </div>
  ) : (
    <label className="field">{inner}</label>
  )
}

/**
 * A group of choices, optionally with a way out of the list.
 *
 * India has around sixty school boards and plenty of children who are not in
 * Class 1 to 12 at all, so a closed list of four boards and twelve classes is a
 * wall for a real family. `allowOther` opens the same escape hatch the subject
 * picker already has.
 *
 * What is typed becomes the value itself, not a flag meaning "other". That is
 * what keeps it matchable: a family on "Bihar Board" matches a teacher on
 * "Bihar Board", while a shared "Other" bucket would have matched a family on
 * Bihar to a teacher on IB and called it a result.
 */
export function OptionGroup({
  options,
  value,
  onChange,
  multi = false,
  wide = false,
  allowOther = false,
  otherPlaceholder = 'Something else',
}) {
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  /* Typed names stay on screen even after being deselected. Deriving the chips
     from the value alone meant one mis-tap deleted what you had just typed, and
     you had to type it again. */
  const [extras, setExtras] = useState([])

  const isOn = (v) => (multi ? (value || []).includes(v) : value === v)
  const toggle = (v) => {
    if (!multi) return onChange(v)
    const cur = value || []
    onChange(cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v])
  }

  const known = options.map((o) => (typeof o === 'string' ? o : o.id))
  /* Something typed in earlier is a choice like any other, so it keeps a chip
     rather than vanishing the moment the field is reopened. */
  const chosen = multi ? value || [] : value ? [value] : []
  const typed = [...new Set([...extras, ...chosen])].filter((v) => v && !known.includes(v))

  const commit = () => {
    const clean = draft.trim().replace(/\s+/g, ' ').slice(0, 28)
    if (!clean) return setAdding(false)
    // A typed name that already exists is that one, not a near-identical twin.
    const match = known.find((k) => String(k).toLowerCase() === clean.toLowerCase())
    const name = match ?? clean.replace(/\b\w/g, (c) => c.toUpperCase())
    if (!match) setExtras((e) => (e.includes(name) ? e : [...e, name]))
    if (multi) {
      const cur = value || []
      if (!cur.includes(name)) onChange([...cur, name])
    } else {
      onChange(name)
    }
    setDraft('')
    setAdding(false)
  }

  return (
    <>
      <div className="optgrid">
        {[...options, ...typed].map((o) => {
          const val = typeof o === 'string' ? o : o.id
          const lbl = typeof o === 'string' ? o : o.label
          return (
            <button
              key={val}
              type="button"
              className={`opt${wide ? ' opt--wide' : ''}`}
              aria-pressed={isOn(val)}
              onClick={() => toggle(val)}
            >
              {lbl}
            </button>
          )
        })}
        {allowOther && !adding && (
          <button type="button" className="opt opt--add" onClick={() => setAdding(true)}>
            + Something else
          </button>
        )}
      </div>
      {allowOther && adding && (
        <div className="picker__add">
          <input
            className="input"
            autoFocus
            maxLength={28}
            placeholder={otherPlaceholder}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commit()
              }
              if (e.key === 'Escape') {
                setDraft('')
                setAdding(false)
              }
            }}
          />
          <Button size="sm" onClick={commit}>
            Add
          </Button>
        </div>
      )}
    </>
  )
}

/* ---------------- Filter chip row ---------------- */
export function FilterRow({ options, value, onChange, allLabel = 'All' }) {
  return (
    <div className="u-scroll-x chiprow chiprow--tight">
      <button className="fchip" aria-pressed={!value} onClick={() => onChange(null)}>
        {allLabel}
      </button>
      {options.map((o) => {
        const val = typeof o === 'string' ? o : o.id
        const lbl = typeof o === 'string' ? o : o.label
        return (
          <button
            key={val}
            className="fchip"
            aria-pressed={value === val}
            onClick={() => onChange(value === val ? null : val)}
          >
            {lbl}
          </button>
        )
      })}
    </div>
  )
}

/* ---------------- Contact details ----------------
   Never part of a profile and never part of matching. They exist only so that
   the moment both sides agree to meet, handing them over is one tap instead of
   a typing exercise. Kept on the device like everything else. */
export const CONTACT_FIELDS = [
  { k: 'phone', label: 'Phone number', type: 'tel', placeholder: '98765 43210', share: 'Phone number' },
  { k: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', share: 'Email' },
  { k: 'address', label: 'Address', type: 'text', placeholder: 'House, street, landmark', share: 'Address' },
]

export function ContactFields({ value = {}, onChange, only }) {
  const list = only ? CONTACT_FIELDS.filter((f) => f.k === only) : CONTACT_FIELDS
  return (
    <>
      {list.map((f) => (
        <Field key={f.k} label={f.label}>
          <input
            className="input"
            type={f.type}
            autoFocus={!!only}
            placeholder={f.placeholder}
            value={value[f.k] ?? ''}
            onChange={(e) => onChange({ ...value, [f.k]: e.target.value })}
          />
        </Field>
      ))}
    </>
  )
}

/* ---------------- Search ----------------
   One field, with the filter beside it rather than hidden in the top bar. The
   placeholder teaches the grammar by example, because nobody reads an
   explanation of a search box. */
export function SearchBar({ value, onChange, placeholder, onFilters, activeCount = 0 }) {
  return (
    <div className="searchbar">
      <span className="searchbar__field">
        <IcSearch size={17} />
        <input
          className="searchbar__input"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          enterKeyHint="search"
        />
        {value && (
          <button className="searchbar__clear" aria-label="Clear search" onClick={() => onChange('')}>
            <IcX size={15} />
          </button>
        )}
      </span>
      <button
        className={`iconbtn${activeCount ? ' iconbtn--on' : ''}`}
        onClick={onFilters}
        aria-label="Filters"
      >
        <IcSliders size={19} />
      </button>
    </div>
  )
}

/* What the search decided you meant, shown back to you and removable. A search
   that silently reinterprets the question is the opaque matchmaker this product
   exists to avoid; this is the same idea as the fit reasons on a card. */
/* V4: the same idea now covers the filters sheet too. Anything narrowing the
   list is shown above it as a chip with its own ✕ (the 21st Chip), so a
   parent can see why there are only three teachers and undo one reason
   without opening the sheet to find it. Typed words and sheet filters look
   the same because to the person reading the list they are the same thing. */
export function RemoveChip({ label, onRemove }) {
  return (
    <button type="button" className="xchip" onClick={onRemove} aria-label={`Remove ${label}`}>
      <span>{label}</span>
      <span className="xchip__x" aria-hidden="true">
        <IcX size={12} />
      </span>
    </button>
  )
}

export function Applied({ items, onClear }) {
  if (!items.length) return null
  return (
    <div className="u-scroll-x chiprow applied" role="group" aria-label="Filters in use">
      <span className="applied__lead">Showing</span>
      {items.map((it) => (
        <RemoveChip key={it.k} label={it.label} onRemove={it.onRemove} />
      ))}
      {items.length > 1 && onClear && (
        <button type="button" className="applied__clear" onClick={onClear}>
          Clear all
        </button>
      )}
    </div>
  )
}

/* ---------------- Subject picker ----------------
   Thirty-three subjects in one grid is a wall, and finding a Maths tutor is a
   different errand from finding a guitar teacher, so the list sits behind a
   switch that shows at most eighteen at a time.

   Anything a person types in is kept on their own profile and never written
   into the shared catalogue, otherwise the taxonomy fragments into "maths",
   "Maths" and "Mathematics" within a week. A typed name that already exists is
   quietly resolved to the real entry instead of creating a duplicate. */
export function SubjectPicker({ value = [], onChange, custom = {}, onCustomChange }) {
  const [cat, setCat] = useState('academic')
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')

  const listed = cat === 'academic' ? ACADEMIC_SUBJECTS : ACTIVITY_SUBJECTS
  const mine = Object.keys(custom).filter((s) => custom[s] === cat)
  const options = [...listed, ...mine]
  // Selected subjects that live on the other tab, so nothing a user picked can
  // silently disappear when they switch.
  const elsewhere = value.filter((s) => subjectCategory(s, custom) !== cat)
  const otherCat = cat === 'academic' ? 'activity' : 'academic'
  const otherLabel = CATEGORIES.find((c) => c.id === otherCat)?.label

  const toggle = (s) =>
    onChange(value.includes(s) ? value.filter((x) => x !== s) : [...value, s])

  const commit = () => {
    const clean = draft.trim().replace(/\s+/g, ' ').slice(0, 28)
    if (!clean) return setAdding(false)
    const known = SUBJECTS.find((s) => s.toLowerCase() === clean.toLowerCase())
    const name = known ?? clean.replace(/\b\w/g, (c) => c.toUpperCase())
    if (!known && custom[name] == null) onCustomChange?.({ ...custom, [name]: cat })
    if (!value.includes(name)) onChange([...value, name])
    if (known) setCat(subjectCategory(known, custom))
    setDraft('')
    setAdding(false)
  }

  return (
    <div className="picker">
      <Segmented items={CATEGORIES} value={cat} onChange={setCat} />
      <div className="optgrid" style={{ marginTop: 12 }}>
        {options.map((s) => (
          <button
            key={s}
            type="button"
            className="opt"
            aria-pressed={value.includes(s)}
            onClick={() => toggle(s)}
          >
            {s}
          </button>
        ))}
        {!adding && (
          <button type="button" className="opt opt--add" onClick={() => setAdding(true)}>
            + Something else
          </button>
        )}
      </div>

      {adding && (
        <div className="picker__add">
          <input
            className="input"
            autoFocus
            maxLength={28}
            placeholder={cat === 'academic' ? 'e.g. Statistics' : 'e.g. Bharatanatyam'}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); commit() }
              if (e.key === 'Escape') { setDraft(''); setAdding(false) }
            }}
          />
          <Button size="sm" onClick={commit}>Add</Button>
        </div>
      )}

      {elsewhere.length > 0 && (
        <button type="button" className="picker__other" onClick={() => setCat(otherCat)}>
          Also in {otherLabel}: <strong>{elsewhere.join(', ')}</strong>
        </button>
      )}
    </div>
  )
}

/* ---------------- Sheet ----------------
   Pull it down to close it. That is the first thing people try, because
   every sheet on their phone works that way, and until V4 nothing happened.

   The motion spec (curve, durations, the scrim following the sheet) comes
   from the 21st Drawer. Its drag physics live in a library this project does
   not use, so the gesture below is our own:

   - Pull down from the handle or the title: always drags.
   - Pull down inside the content: drags only once that content is scrolled
     to the top, otherwise it scrolls, exactly like a native sheet.
   - Sideways, or on a slider, a text field, a map or the time wheels: never
     drags. Those gestures already mean something.
   - Let go past a third of the sheet, or flick it: it closes. Otherwise it
     settles back.

   There is no half-height stop. Every sheet in Bargad ends in the button it
   exists for, and a sheet parked halfway down hides exactly that button. */
const SHEET_OUT_MS = 250
const NO_DRAG = 'input, textarea, select, [contenteditable="true"], .leaflet-container, .wheels, [data-nodrag]'

export function Sheet({ open, onClose, title, subtitle, children, footer }) {
  const ref = useRef(null)
  const scrimRef = useRef(null)
  /* A sheet used to unmount the instant it closed: it had an entrance and no
     exit, so it vanished mid-air. Keeping it mounted for the length of its own
     exit is what makes closing feel like the reverse of opening. */
  const [mounted, setMounted] = useState(open)
  const [phase, setPhase] = useState(open ? 'entering' : 'closing')
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (open) {
      setMounted(true)
      setPhase('entering')
      /* Two frames: the first paints the sheet below the screen, the second
         lets it travel up. One frame is not always enough for the browser to
         have a starting position to transition from. */
      let b = 0
      const a = requestAnimationFrame(() => {
        b = requestAnimationFrame(() => setPhase('open'))
      })
      return () => {
        cancelAnimationFrame(a)
        cancelAnimationFrame(b)
      }
    }
    if (!mounted) return
    setPhase('closing')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = setTimeout(() => setMounted(false), reduced ? 0 : SHEET_OUT_MS)
    return () => clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  /* Move focus into the dialog once, on opening, and never again.

     This used to live in the effect above, which also depends on onClose. Every
     screen passes onClose as an inline arrow, so it is a new function on every
     render: one keystroke in a field re-ran the effect and pulled focus back to
     the dialog. On a phone the keyboard closed each time, and a textarea could
     only ever take one character before you had to tap it again.

     Without preventScroll, focusing the dialog yanks the page behind it. */
  useEffect(() => {
    if (!open) return
    ref.current?.focus({ preventScroll: true })
  }, [open])

  /* ---- Drag to dismiss ---- */
  useEffect(() => {
    if (!mounted) return
    const el = ref.current
    if (!el) return
    let g = null

    // Is any scroller between the finger and the sheet already scrolled? Then
    // a downward pull belongs to that scroller, not to the sheet.
    const scrolledAbove = (target) => {
      for (let n = target; n && n !== el; n = n.parentElement) {
        if (n.scrollTop > 0 && n.scrollHeight > n.clientHeight + 1) return true
      }
      return false
    }
    const place = (y) => {
      el.style.transform = `translate3d(0, ${y}px, 0)`
      const p = clampNum(y / el.offsetHeight, 0, 1)
      if (scrimRef.current) scrimRef.current.style.opacity = String(1 - p)
    }
    const begin = (x, y, target, handle) => {
      if (!handle && target.closest(NO_DRAG)) return
      g = { x0: x, y0: y, handle, on: false, dead: !handle && scrolledAbove(target), dy: 0, trail: [] }
    }
    const follow = (x, y, e) => {
      if (!g || g.dead) return
      const dx = x - g.x0
      const dy = y - g.y0
      if (!g.on) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          g.dead = true
          return
        }
        if (dy > 8) {
          g.on = true
          g.y0 = y
          el.dataset.dragging = ''
          if (scrimRef.current) scrimRef.current.style.transition = 'none'
        } else if (dy < -8) {
          // An upward pull scrolls the content; the sheet is already as high
          // as it goes.
          g.dead = true
          return
        } else return
      }
      if (e.cancelable) e.preventDefault()
      const d = y - g.y0
      // Down follows the finger one to one. Up gives a little and resists,
      // so the sheet feels attached rather than stuck.
      g.dy = d < 0 ? -Math.pow(-d, 0.6) : d
      place(g.dy)
      const now = performance.now()
      g.trail.push({ y, t: now })
      while (g.trail.length > 2 && now - g.trail[0].t > 100) g.trail.shift()
    }
    const end = () => {
      if (!g) return
      const was = g
      g = null
      if (!was.on) return
      delete el.dataset.dragging
      const a = was.trail[0]
      const b = was.trail[was.trail.length - 1]
      const v = a && b && b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0 // px per ms
      const dismiss = was.dy > el.offsetHeight * 0.33 || (v > 0.45 && was.dy > 24)
      if (scrimRef.current) scrimRef.current.style.transition = ''
      if (dismiss) {
        // Leave the inline styles where they are headed: the closing state
        // wants the same place, and clearing them first would make the
        // scrim flash back up before it fades.
        el.style.transition = `transform var(--dur-sheet-out) var(--ease-sheet)`
        el.style.transform = 'translate3d(0, 105%, 0)'
        if (scrimRef.current) scrimRef.current.style.opacity = '0'
        closeRef.current()
      } else {
        el.style.transform = ''
        if (scrimRef.current) scrimRef.current.style.opacity = ''
      }
    }

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return
      const p = e.touches[0]
      begin(p.clientX, p.clientY, e.target, !!e.target.closest('.sheet__grab, .sheet__head'))
    }
    const onTouchMove = (e) => {
      const p = e.touches[0]
      if (p) follow(p.clientX, p.clientY, e)
    }
    // A mouse can only pull the handle and the title: dragging inside the
    // content with a mouse is how you select text.
    const onPointerDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      if (!e.target.closest('.sheet__grab, .sheet__head') || e.target.closest('button')) return
      begin(e.clientX, e.clientY, e.target, true)
      const mv = (ev) => follow(ev.clientX, ev.clientY, ev)
      const up = () => {
        window.removeEventListener('pointermove', mv)
        window.removeEventListener('pointerup', up)
        end()
      }
      window.addEventListener('pointermove', mv)
      window.addEventListener('pointerup', up)
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true })
    // Not passive: once the sheet has the gesture, the page under it must
    // not scroll or bounce as well.
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    el.addEventListener('pointerdown', onPointerDown)
    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
      el.removeEventListener('pointerdown', onPointerDown)
    }
  }, [mounted])

  if (!mounted) return null

  /* The sheet and its scrim are absolutely positioned against the shell, and
     they were rendered wherever the screen happened to sit: inside the
     scrolling column. On iOS that scroller is a containing block, so "bottom:
     0" meant the bottom of the SCROLLED CONTENT rather than the bottom of the
     phone. The further down the page you were when you opened a sheet, the
     higher the sheet sat, and on a long screen its footer was pushed off the
     display entirely: the offer form had no Send offer button.

     A modal does not belong inside the thing it covers. It is mounted on the
     shell, so no scroll position can move it again. */
  const host = document.querySelector('.shell') ?? document.body
  return createPortal(
    <>
      <div className="scrim" data-state={phase} ref={scrimRef} onClick={onClose} />
      <div
        className="sheet"
        data-state={phase}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <span className="sheet__grab" aria-hidden="true" />
        <div className="sheet__head">
          <div className="u-grow">
            <h2 className="h2">{title}</h2>
            {subtitle && (
              <p className="sm" style={{ marginTop: 5 }}>
                {subtitle}
              </p>
            )}
          </div>
          <button className="iconbtn iconbtn--plain" onClick={onClose} aria-label="Close">
            <IcX size={20} />
          </button>
        </div>
        <div className="sheet__body">{children}</div>
        {footer && <div className="sheet__foot">{footer}</div>}
      </div>
    </>,
    host
  )
}

const clampNum = (v, a, b) => (v < a ? a : v > b ? b : v)

/* ---------------- The action a detail screen is for ----------------
   Portalled onto the shell for the same reason the sheet is: anything
   positioned against the shell must not live inside the thing that scrolls,
   or its "bottom" means the bottom of the scrolled content. */
export function ActionBar({ children, note }) {
  /* The host is found after mount, not during render. Unlike a sheet, which
     only ever opens once the app is on screen, this renders on the first pass:
     at that point the shell it portals into is still being built, so looking
     for it during render finds nothing and the bar never appears. */
  const [host, setHost] = useState(null)
  useEffect(() => setHost(document.querySelector('.shell')), [])
  if (!host) return null
  /* Two layers: the panel carries the shape, the outer layer carries the
     shadow. Where corners are drawn with a clip, a shadow on the panel itself
     would be clipped away, and on a white page this panel has no other edge. */
  return createPortal(
    <div className="actionbar">
      <div className="actionbar__panel">
        {children}
        {note && <span className="xs actionbar__note">{note}</span>}
      </div>
    </div>,
    host
  )
}

/* ---------------- Empty state ---------------- */
/* The 21st Empty State with Marquee. Behind the message, faint outlines of
   the thing that will appear here drift slowly upward: teacher cards on a
   search, requirement cards for a teacher, chats in Messages. It shows what
   this space is for, which a doodle of a globe did not.

   The outlines move rather than shimmer in place, because a shimmer is the
   sign for "loading" and this is not loading: there is nothing here yet. The
   title says so in words, and reduced motion holds them still. */
const GHOST_WIDTHS = [
  [72, 46],
  [58, 38],
  [80, 52],
]

function Ghost({ kind, i }) {
  const [a, b] = GHOST_WIDTHS[i % GHOST_WIDTHS.length]
  return (
    <div className="ghost">
      {kind !== 'requirement' && <span className="ghost__av" />}
      <span className="ghost__lines">
        <span className="ghost__line" style={{ width: `${a}%` }} />
        <span className="ghost__line" style={{ width: `${b}%` }} />
        {kind === 'requirement' && (
          <span className="ghost__pills">
            <span className="ghost__pill" />
            <span className="ghost__pill" />
          </span>
        )}
      </span>
      {kind === 'person' && <span className="ghost__pill" />}
      {kind === 'chat' && <span className="ghost__dot" />}
    </div>
  )
}

export function Empty({ title, body, action, ghost = 'person' }) {
  return (
    <div className="empty">
      <div className="empty__ghosts" aria-hidden="true">
        <div className="empty__track">
          {[0, 1, 2, 0, 1, 2].map((n, i) => (
            <Ghost key={i} kind={ghost} i={n} />
          ))}
        </div>
      </div>
      <h3 className="h3">{title}</h3>
      {body && (
        <p className="body" style={{ maxWidth: 290 }}>
          {body}
        </p>
      )}
      {action}
    </div>
  )
}

/* ---------------- Toasts ---------------- */
export function Toasts({ toasts }) {
  if (!toasts.length) return null
  return (
    <div className="toastwrap">
      {toasts.map((t) => {
        const cls = `toast${t.tone ? ` toast--${t.tone}` : ''}`
        const body = (
          <>
            <IcCheck size={17} />
            <span>{t.text}</span>
          </>
        )
        /* A notification you cannot open is only half a notification. */
        return t.to ? (
          <Link key={t.id} to={t.to} className={`${cls} toast--tap`} role="status">
            {body}
          </Link>
        ) : (
          <div key={t.id} className={cls} role="status">
            {body}
          </div>
        )
      })}
    </div>
  )
}

/* ---------------- Stars ---------------- */
export function Stars({ value = 5, size = 13 }) {
  return (
    <span className="stars" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <IcStar key={i} size={size} filled={i <= Math.round(value)} />
      ))}
    </span>
  )
}

/* ---------------- Key–value grid ---------------- */
export function KV({ items, tone = '' }) {
  return (
    <dl className={`kv${tone ? ` kv--${tone}` : ''}`}>
      {items.map((it) => (
        <div key={it.k} style={it.wide ? { gridColumn: '1 / -1' } : undefined}>
          <dt>{it.k}</dt>
          <dd>{it.v}</dd>
        </div>
      ))}
    </dl>
  )
}

/* ---------------- Progress ---------------- */
export function Progress({ step, total }) {
  return (
    <div className="progress" aria-label={`Step ${step} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`progress__seg${i < step ? ' progress__seg--on' : ''}`}>
          <i />
        </span>
      ))}
    </div>
  )
}

/* ---------------- Section head ---------------- */
export function SectionHead({ title, meta, action }) {
  return (
    <div className="sechead">
      <h2 className="h2">{title}</h2>
      {action ?? (meta && <span className="sm">{meta}</span>)}
    </div>
  )
}

/* ---------------- Sponsored slot ----------------
   Bargad is free on both sides; advertising is how it pays for
   itself. Showing one honest, labelled slot keeps the business
   model visible in the product rather than hidden in a deck. */
export function Promo({ doodle = 'book', title, body, cta }) {
  return (
    <div className="promo">
      <span className="promo__art">
        <Doodle name={doodle} size={32} weight={1.6} style={{ color: 'var(--orange-ink)' }} />
      </span>
      <div className="u-grow">
        <span className="promo__tag">Sponsored</span>
        <p className="h3" style={{ marginTop: 3 }}>
          {title}
        </p>
        <p className="sm" style={{ marginTop: 3 }}>
          {body}
        </p>
      </div>
      {cta && (
        <Button size="sm" variant="sunk" onClick={cta.onClick}>
          {cta.label}
        </Button>
      )}
    </div>
  )
}
