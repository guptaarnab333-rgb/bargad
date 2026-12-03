import { HomeHeader } from '../components/HomeHeader'
import { Link, useNavigate } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { useApp } from '../store/AppContext'
import { CAPACITY, REQUIREMENTS, SEATS_CAP } from '../data/seed'
import { RequirementCard, RequestCard } from '../components/Cards'
import { Button, Sheet, OptionGroup, SectionHead, Avatar } from '../components/UI'
import { IcArrow, IcSliders } from '../components/Icons'
import { dayLabel, greeting, inr, localityName, postedAgoHours, requirementById, scoreRequirementForTeacher, seatsLabel, slotShort, teachesRange } from '../lib/utils'

export default function TeacherHome() {
  const { state, dispatch, toast } = useApp()
  const t = state.teacher
  const nav = useNavigate()
  const [editing, setEditing] = useState(false)

  const respondedTo = state.requests
    .filter((r) => r.from === 'me-teacher')
    .map((r) => r.toRequirement)

  const matches = useMemo(() => {
    return REQUIREMENTS.filter((r) => !respondedTo.includes(r.id))
      .map((r) => ({ r, ...scoreRequirementForTeacher(r, t) }))
      .filter((x) => x.score >= 55)
      .sort((a, b) => b.score - a.score)
  }, [t, respondedTo.join()])

  const incoming = state.requests.filter(
    (r) => r.direction === 'received' && r.status === 'pending'
  )
  const live = state.threads.filter((th) => th.withRequirement)

  /* Families who posted in the last seven days and fit this teacher,
     answered or not: it measures demand nearby, not the to-do list. */
  const fresh = useMemo(
    () =>
      REQUIREMENTS.filter((r) => postedAgoHours(r.posted) < 168).filter(
        (r) => scoreRequirementForTeacher(r, t).score >= 55
      ).length,
    [t]
  )

  const cap = CAPACITY[t.capacity] ?? CAPACITY.open
  /* The tint behind the banner and the ink on it are the same decision, so
     they are made once. They used to be made twice, and the second one was
     written `var(--)`: an empty variable name, which the browser throws away
     whole. The status dot, its label and the doodle behind them have been
     inheriting plain ink since the first version, on the one banner whose
     entire job is to show the status as a colour. */
  /* The tint and the ink are now the state block's own, set by its class in
     CSS, so nothing here has to name a colour. */
  const bannerClass =
    t.capacity === 'open'
      ? 'intent--green'
      : t.capacity === 'limited'
        ? 'intent--orange'
        : 'intent--off'
  const isOn = t.capacity === 'open' || t.capacity === 'limited'

  return (
    <div className="page" style={{ paddingTop: 'calc(var(--safe-t) + 20px)' }}>
      <HomeHeader
        name={t.name}
        photo={t.photo}
        profileTo="/t/profile"
        greeting={greeting()}
      />

      {/* ---- Intent banner: the product's centre of gravity ----
          Laid out as the 21st Statistics Card: the state, then the one figure
          that matters set large, a small pill for what changed, and two rows
          for what is waiting. The seats figure used to sit behind the block
          as a faint watermark; it is the number a teacher manages, so it is
          now readable rather than decorative. */}
      <div className={`intent ${bannerClass}`} style={{ marginTop: 18 }}>
        <div className="intent__top">
          <span className="intent__label">
            <span className={`dot${t.capacity === 'open' ? ' dot--pulse' : ''}`} />
            Your status
          </span>
          <Button size="sm" variant="quiet" onClick={() => setEditing(true)}>
            <IcSliders size={16} />
            Change
          </Button>
        </div>
        <h2 className="intent__title">{cap.label}</h2>
        <p className="intent__sub">
          {t.subjects.join(', ')} · {teachesRange(t)}
          <br />
          {localityName(t.locality)} · {t.slots.map(slotShort).join(', ')} · {inr(t.fee)}/month
        </p>

        {isOn ? (
          <>
            <p className="intent__figure">
              <span className="intent__n num">{seatsLabel(t.seatsLeft)}</span>
              <span className="intent__unit">{t.seatsLeft === 1 ? 'seat' : 'seats'} open</span>
              {fresh > 0 && (
                <span className="intent__trend">
                  {fresh} new {fresh === 1 ? 'family' : 'families'} this week
                </span>
              )}
            </p>
          </>
        ) : (
          <p className="intent__off">Hidden from new requests</p>
        )}

        <div className="intent__rows">
          <Link to="/t/requests" className="intent__row">
            <span>Waiting for your reply</span>
            <span className="intent__rowv num">
              {incoming.length}
              <IcArrow size={16} />
            </span>
          </Link>
          <Link to="/t/messages" className="intent__row">
            <span>Connections</span>
            <span className="intent__rowv num">
              {live.length}
              <IcArrow size={16} />
            </span>
          </Link>
        </div>
      </div>

      {/* ---- Matched requirements ---- */}
      {isOn ? (
        <>
          <SectionHead
            title={
              matches.length
                ? `${matches.length} ${matches.length === 1 ? 'family' : 'families'} near you`
                : 'No matches today'
            }
            action={
              matches.length > 2 ? (
                <Link to="/t/discover" className="sechead__link">
                  See all
                </Link>
              ) : null
            }
          />
          {matches.length ? (
            <div className="cardlist">
              {matches.slice(0, 3).map(({ r, reasons, km }) => (
                <RequirementCard
                  key={r.id}
                  req={r}
                  km={km}
                  reasons={reasons}
                  to={`/t/requirement/${r.id}`}
                />
              ))}
            </div>
          ) : (
            <div className="notice">
              <span style={{ flex: 'none', fontSize: 17 }}>🌱</span>
              <span>
                Nothing nearby today. Widening your travel radius usually helps.
              </span>
            </div>
          )}
        </>
      ) : (
        <div className="notice" style={{ marginTop: 26 }}>
          <span style={{ flex: 'none', fontSize: 17 }}>🔕</span>
          <span>
            Marked <strong className="strong">{cap.label.toLowerCase()}</strong>, so families
            cannot send requests.
          </span>
        </div>
      )}

      {/* ---- Requests waiting ---- */}
      {incoming.length > 0 && (
        <>
          <SectionHead
            title="Waiting for your reply"
            action={
              <Link to="/t/requests" className="sechead__link">
                All requests
              </Link>
            }
          />
          <div className="cardlist">
            {incoming.slice(0, 2).map((req) => {
              const r = requirementById(req.fromFamily)
              if (!r) return null
              return (
                <RequestCard
                  key={req.id}
                  to="/t/requests"
                  avatarName={r.family}
                  title={`${r.subjects.join(' & ')} · ${r.classLevel}`}
                  sub={`${r.family} · ${localityName(r.locality)}`}
                  meta={`Received ${req.createdAt}`}
                  status="pending"
                />
              )
            })}
          </div>
        </>
      )}

      {/* ---- Running ---- */}
      {live.length > 0 && (
        <>
          <SectionHead title="Your connections" />
          <div className="cardlist">
            {live.map((th) => {
              const r = requirementById(th.withRequirement)
              return (
                <Link key={th.id} to={`/t/messages/${th.id}`} className="card">
                  <div className="u-row" style={{ gap: 14 }}>
                    <Avatar name={r?.family ?? 'Family'} size={44} />
                    <div className="u-grow">
                      <span className="h3">{r?.family}</span>
                      <p className="sm u-truncate">
                        {th.active
                          ? 'Tuition running'
                          : th.demo?.status === 'confirmed'
                            ? `Demo confirmed · ${dayLabel(th.demo.date)}`
                            : th.messages[th.messages.length - 1]?.text}
                      </p>
                    </div>
                    <IcArrow size={18} />
                  </div>
                </Link>
              )
            })}
          </div>
        </>
      )}

      {/* ---- Capacity sheet ---- */}
      <Sheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Are you taking students?"
        subtitle="Families only see teachers who can accept them."
        footer={
          <Button block onClick={() => setEditing(false)}>
            Done
          </Button>
        }
      >
        <OptionGroup
          options={[
            { id: 'open', label: 'Open to Teach' },
            { id: 'limited', label: 'Limited availability' },
            { id: 'full', label: 'Currently full' },
            { id: 'paused', label: 'Not looking right now' },
          ]}
          value={t.capacity}
          onChange={(v) => {
            dispatch({ type: 'SET_CAPACITY', capacity: v })
            toast(CAPACITY[v].label)
          }}
          wide
        />
        {(t.capacity === 'open' || t.capacity === 'limited') && (
          <div style={{ marginTop: 22 }}>
            <span className="field__label">Seats open: {seatsLabel(t.seatsLeft)}</span>
            <input
              className="range"
              type="range"
              min="1"
              max={SEATS_CAP}
              value={t.seatsLeft}
              onChange={(e) => dispatch({ type: 'SET_SEATS', seats: +e.target.value })}
            />
          </div>
        )}
        <div className="notice" style={{ margin: '18px 0 24px' }}>
          <span style={{ flex: 'none', fontSize: 17 }}>⚖️</span>
          <span>Being full does not hurt your profile.</span>
        </div>
      </Sheet>
    </div>
  )
}
