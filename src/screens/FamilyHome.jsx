import { HomeHeader } from '../components/HomeHeader'
import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { useApp } from '../store/AppContext'
import { TEACHERS } from '../data/seed'
import { TeacherCard, RequestCard } from '../components/Cards'
import { Avatar, Button, Sheet, SectionHead, Switch } from '../components/UI'
import { IcArrow, IcSliders } from '../components/Icons'
import { budgetUpTo, dayLabel, formatLabel, formatsOf, greeting, isNoBudgetLimit, localityName, scoreTeacherForRequirement, slotShort, teacherById } from '../lib/utils'

export default function FamilyHome() {
  const { state, dispatch, toast } = useApp()
  const f = state.family
  const [editing, setEditing] = useState(false)

  const requestedTo = state.requests
    .filter((r) => r.from === 'me-family')
    .map((r) => r.toTeacher)

  const matches = useMemo(() => {
    return TEACHERS.filter((t) => !requestedTo.includes(t.id))
      .map((t) => ({ t, ...scoreTeacherForRequirement(t, f) }))
      .filter((x) => x.score >= 70)
      .sort((a, b) => b.score - a.score)
  }, [f, requestedTo.join()])

  const pending = state.requests.filter(
    (r) => r.from === 'me-family' && (r.status === 'pending' || r.status === 'clarify')
  )
  const live = state.threads.filter((th) => th.withId)
  const inBudget = matches.filter(({ t }) => t.fee <= f.budgetMax).length

  return (
    <div className="page" style={{ paddingTop: 'calc(var(--safe-t) + 20px)' }}>
      <HomeHeader
        name={f.parentName}
        photo={f.photo}
        profileTo="/f/profile"
        greeting={greeting()}
      />

      {/* ---- Intent banner ----
          The 21st Statistics Card layout, as on the teacher side. The figure
          is how many teachers fit; the pill says how many of those are inside
          the budget, because that is the filter a parent most often has to
          revisit, and it is better learned here than from an empty search.
          The count lives here now, so the list below is titled by what it
          is rather than repeating the number. */}
      <div
        className={`intent ${f.looking ? 'intent--indigo' : 'intent--off'}`}
        style={{ marginTop: 18 }}
      >
        <div className="intent__top">
          <span className="intent__label">
            <span className={`dot${f.looking ? ' dot--pulse' : ''}`} />
            {f.looking ? 'Looking for a Teacher' : 'Search paused'}
          </span>
          <Button size="sm" variant="quiet" onClick={() => setEditing(true)}>
            <IcSliders size={16} />
            Change
          </Button>
        </div>
        <h2 className="intent__title">
          {f.subjects.join(' & ')}
          <br />
          {f.classLevel}
        </h2>
        <p className="intent__sub">
          {f.board} · {localityName(f.locality)} · {f.slots.map(slotShort).join(', ')}
          <br />
          {budgetUpTo(f.budgetMax)}/month ·{' '}
          {formatLabel(formatsOf(f))}
        </p>

        {f.looking ? (
          <>
            <p className="intent__figure">
              <span className="intent__n num">{matches.length}</span>
              <span className="intent__unit">
                {matches.length === 1 ? 'teacher near you' : 'teachers near you'}
              </span>
              {matches.length > 0 && !isNoBudgetLimit(f.budgetMax) && (
                <span className="intent__trend">
                  {inBudget === matches.length ? 'All' : inBudget} within your budget
                </span>
              )}
            </p>
          </>
        ) : (
          <p className="intent__off">Hidden from teachers</p>
        )}

        <div className="intent__rows">
          <Link to="/f/requests" className="intent__row">
            <span>Waiting on a reply</span>
            <span className="intent__rowv num">
              {pending.length}
              <IcArrow size={16} />
            </span>
          </Link>
          <Link to="/f/messages" className="intent__row">
            <span>Connections</span>
            <span className="intent__rowv num">
              {live.length}
              <IcArrow size={16} />
            </span>
          </Link>
        </div>
        {f.looking && <p className="intent__note">Teachers nearby can see this.</p>}
      </div>

      {/* ---- Matched teachers ---- */}
      <SectionHead
        title={
          matches.length
            ? 'Top matches'
            : 'No matches today'
        }
        action={
          matches.length > 3 ? (
            <Link to="/f/discover" className="sechead__link">
              See all
            </Link>
          ) : null
        }
      />
      {matches.length ? (
        <div className="cardlist">
          {matches.slice(0, 3).map(({ t, reasons, km }) => (
            <TeacherCard
              key={t.id}
              teacher={t}
              km={km}
              reasons={reasons}
              to={`/f/teacher/${t.id}`}
            />
          ))}
        </div>
      ) : (
        <div className="notice">
          <span style={{ flex: 'none', fontSize: 17 }}>🌱</span>
          <span>
            Nothing in {localityName(f.locality)} matches everything. Try widening your budget.
          </span>
        </div>
      )}

      {/* ---- Requests in flight ---- */}
      {pending.length > 0 && (
        <>
          <SectionHead
            title="Your requests"
            action={
              <Link to="/f/requests" className="sechead__link">
                See all
              </Link>
            }
          />
          <div className="cardlist">
            {pending.slice(0, 2).map((req) => {
              const t = teacherById(req.toTeacher)
              if (!t) return null
              return (
                <RequestCard
                  key={req.id}
                  to="/f/requests"
                  avatarName={t.name}
                  title={t.name}
                  sub={`${t.subjects.join(', ')} · ${localityName(t.locality)}`}
                  meta={
                    req.status === 'clarify'
                      ? 'They asked a question'
                      : `Sent ${req.createdAt} · replies in ${t.responseHrs}h`
                  }
                  status={req.status}
                />
              )
            })}
          </div>
        </>
      )}

      {/* ---- Connections ---- */}
      {live.length > 0 && (
        <>
          <SectionHead title="Your connections" />
          <div className="cardlist">
            {live.map((th) => {
              const t = teacherById(th.withId)
              return (
                <Link key={th.id} to={`/f/messages/${th.id}`} className="card">
                  <div className="u-row" style={{ gap: 14 }}>
                    <Avatar name={t?.name ?? 'Teacher'} photo={t?.photo} size={44} />
                    <div className="u-grow">
                      <span className="h3">{t?.name}</span>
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

      {/* ---- Intent sheet ---- */}
      <Sheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Looking for a teacher?"
        subtitle="Nearby teachers can see this and offer to teach."
        footer={
          <Button block onClick={() => setEditing(false)}>
            Done
          </Button>
        }
      >
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="u-spread" style={{ gap: 14 }}>
            <div className="u-grow">
              <span className="h3">Looking for a Teacher</span>
              <p className="sm" style={{ marginTop: 3 }}>
                {f.looking
                  ? 'Teachers nearby can see this.'
                  : 'Hidden. You can still browse teachers.'}
              </p>
            </div>
            <Switch
              checked={!!f.looking}
              label="Looking for a teacher"
              onChange={(v) => {
                dispatch({ type: 'SET_LOOKING', looking: v })
                toast(v ? 'Teachers can see this' : 'Search paused')
              }}
            />
          </div>
        </div>
        <div className="notice" style={{ marginBottom: 24 }}>
          <span style={{ flex: 'none', fontSize: 17 }}>🔒</span>
          <span>
            Teachers see <strong className="strong">{f.classLevel} · {f.board}</strong> and your
            area. Not {f.learner}’s name, your address or your number.
          </span>
        </div>
        <Link to="/f/profile" className="btn btn--quiet btn--block" style={{ marginBottom: 24 }}>
          Edit requirement
        </Link>
      </Sheet>
    </div>
  )
}
