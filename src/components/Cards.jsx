import { Link } from 'react-router-dom'
import { Avatar, Chip } from './UI'
import { IcClock, IcPeople, IcPin, IcShield, IcStar } from './Icons'
import { CAPACITY } from '../data/seed'
import { budgetUpTo, formatLabel, formatsOf, inr, localityName, modesLine, seatsLine, slotShort, STATUS_META, teachesRange } from '../lib/utils'

/* Capacity is shown wherever a teacher appears. It answers
   'why am I contacting someone who cannot take my child?' */
export function capacityLabel(capacity, seatsLeft) {
  const c = CAPACITY[capacity] ?? CAPACITY.open
  return capacity === 'open' && seatsLeft
    ? `Open to Teach · ${seatsLine(seatsLeft)}`
    : capacity === 'limited'
      ? `Limited · ${seatsLine(seatsLeft ?? 1)} left`
      : c.label
}

export function CapacityChip({ capacity, seatsLeft, onTint = false }) {
  const c = CAPACITY[capacity] ?? CAPACITY.open
  return (
    <Chip tone={c.tone || undefined} onTint={!c.tone && onTint}>
      <span className={`dot${capacity === 'open' ? ' dot--pulse' : ''}`} />
      {capacityLabel(capacity, seatsLeft)}
    </Chip>
  )
}

export function VerifiedChip({ verified = [] }) {
  if (!verified.length) return null
  const hasQual = verified.includes('qualification')
  return (
    <Chip tone='indigo' title='Prototype verification state'>
      <IcShield size={13} />
      {hasQual ? 'ID + documents seen' : 'ID checked'}
    </Chip>
  )
}

/* The three numbers a parent compares, in the same place on every card, so
   scanning a list is reading down a column rather than hunting each card.
   Value first on screen, label first for a screen reader. (The stats row of
   the 21st Profile Card.) */
// A tenth of a kilometre matters across town, not across the state.
export const kmShort = (km) =>
  km == null ? '' : km < 1 ? '< 1 km' : `${km >= 10 ? Math.round(km) : km} km`

export function TeacherStats({ teacher: t, km, lg = false }) {
  const items = [
    { k: 'Per month', v: inr(t.fee) },
    t.rating
      ? { k: `${t.reviewCount} ${t.reviewCount === 1 ? 'review' : 'reviews'}`, v: <><IcStar size={lg ? 15 : 13} />{t.rating}</> }
      : { k: 'No reviews yet', v: 'New' },
    km != null ? { k: 'Away', v: kmShort(km) } : { k: 'Teaching', v: `${t.experience} yrs` },
  ]
  return (
    <dl className={`statrow${lg ? ' statrow--lg' : ''}`}>
      {items.map(({ k, v }) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd className='num'>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/* ---------------- Teacher card ---------------- */
export function TeacherCard({ teacher: t, to, reasons = [], km, compact = false }) {
  return (
    <Link to={to} className='card tcard'>
      <div className='u-row' style={{ gap: 14, alignItems: 'center' }}>
        <Avatar name={t.name} photo={t.photo} size={compact ? 44 : 56} />
        <div className='u-grow' style={{ minWidth: 0 }}>
          <div className='tcard__name'>{t.name}</div>
          <div className='tcard__meta'>
            {t.subjects.join(', ')} · {teachesRange(t)}
          </div>
          <div className='tcard__meta u-row' style={{ gap: 5, marginTop: 3 }}>
            <IcPin size={13} />
            <span className='u-truncate'>{localityName(t.locality)}</span>
          </div>
        </div>
      </div>

      <TeacherStats teacher={t} km={km} />

      {/* On the grey card a chip is white, or it has no edge at all. */}
      <div className='u-wrap tcard__chips'>
        <CapacityChip capacity={t.capacity} seatsLeft={t.seatsLeft} />
        {/* The distance is already in the stats row; repeating it as a
            reason put the same fact on the card twice. */}
        {reasons
          .filter((r) => km == null || !/ km away$/.test(r))
          .map((r) => (
            <Chip key={r} onTint>
              {r}
            </Chip>
          ))}
      </div>
    </Link>
  )
}

/* ---------------- Requirement card ---------------- */
export function RequirementCard({ req, to, reasons = [], km, hot = false }) {
  return (
    <Link to={to} className={`rcard${hot ? ' rcard--hot' : ''}`}>
      <div className="u-spread" style={{ gap: 12, alignItems: 'flex-start' }}>
        <div className="rcard__q u-grow">
          {req.subjects.join(' & ')}
          <br />
          {req.classLevel} · {req.board}
        </div>
        <div className="tcard__price">
          {budgetUpTo(req.budgetMax)}
          <span>budget</span>
        </div>
      </div>

      <div className="u-wrap" style={{ marginTop: 14 }}>
        <Chip onTint>
          <IcPin size={12} />
          {localityName(req.locality)}
          {km != null ? ` · ${km} km` : ''}
        </Chip>
        <Chip onTint>
          <IcClock size={12} />
          {req.slots.map(slotShort).join(', ')}
        </Chip>
        <Chip onTint>
          {formatsOf(req).includes('group') ? <IcPeople size={12} /> : null}
          {formatLabel(formatsOf(req))} · {modesLine(req.modes)}
        </Chip>
      </div>

      {req.need && <p className="rcard__need">{req.need}</p>}

      {reasons.length > 0 && (
        <div className="u-wrap" style={{ marginTop: 12 }}>
          {reasons.map((r) => (
            <Chip key={r} tone="fit">
              {r}
            </Chip>
          ))}
        </div>
      )}

      <div className="rcard__foot">
        <span className="xs strong">Posted {req.posted}</span>
        <span className="xs" style={{ color: 'var(--ink-2)' }}>
          {req.responses} {req.responses === 1 ? 'response' : 'responses'}
        </span>
      </div>
    </Link>
  )
}

/* ---------------- Request card ---------------- */
export function RequestCard({ title, sub, status, meta, to, avatarName, avatarPhoto, footer }) {
  const s = STATUS_META[status] ?? STATUS_META.pending
  const inner = (
    <>
      <div className="u-row" style={{ gap: 14, alignItems: 'flex-start' }}>
        <Avatar name={avatarName} photo={avatarPhoto} size={44} />
        <div className="u-grow">
          <div className="u-spread" style={{ gap: 10, alignItems: 'flex-start' }}>
            <span className="h3 u-grow">{title}</span>
            <Chip tone={s.tone || undefined}>{s.label}</Chip>
          </div>
          <p className="sm" style={{ marginTop: 3 }}>
            {sub}
          </p>
          {meta && (
            <p className="xs" style={{ marginTop: 6 }}>
              {meta}
            </p>
          )}
        </div>
      </div>
      {footer}
    </>
  )
  return to ? (
    <Link to={to} className="card">
      {inner}
    </Link>
  ) : (
    <div className="card">{inner}</div>
  )
}
