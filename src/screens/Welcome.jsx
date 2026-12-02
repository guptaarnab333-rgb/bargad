import { useNavigate } from 'react-router-dom'
import { Logo } from '../components/Brand'
import Doodle from '../components/Doodle'
import { useApp } from '../store/AppContext'
import { useThemeColor } from '../lib/useThemeColor'

/**
 * The whole point of this screen is one choice. So the choice is the biggest
 * thing on it, and the decoration sits behind it in light tints rather than
 * pushing the two options down the page.
 */
const ROLES = [
  {
    id: 'teacher',
    title: 'I teach',
    body: 'You set your subjects, your area and your fee.',
    cls: 'rolecard--teach',
  },
  {
    id: 'family',
    title: 'I need a teacher',
    body: 'You say what your child needs help with.',
    cls: 'rolecard--find',
  },
]

export default function Welcome() {
  const nav = useNavigate()
  const { state } = useApp()
  // This screen ends on the page ground, so the phone's toolbars do too.
  useThemeColor('--bg')

  const go = (role) => {
    const done = role === 'teacher' ? state.teacher : state.family
    nav(done ? (role === 'teacher' ? '/t' : '/f') : `/onboard/${role}`)
  }

  return (
    <main id="main" tabIndex={-1} className="shell__scroll">
      <div className="welcome">
        {/* Background only. Nothing in here competes with the choice. */}
        <div className="welcome__bg" aria-hidden="true">
          <span className="blob blob--a" />
          <span className="blob blob--b" />
          <span className="burst" />
          <Doodle name="pencil" size={92} weight={1.2} className="wdood wdood--1" />
          <Doodle name="beaker" size={104} weight={1.2} className="wdood wdood--2" />
          <Doodle name="plane" size={78} weight={1.2} className="wdood wdood--3" />
        </div>

        <div className="welcome__top">
          <Logo size={38} />
          {/* No hardcoded break. At this size the line cannot hold "Teachers
              and families" on one row at 375px, so a forced break produced a
              stranded middle line. Letting the browser balance it is the only
              way the bigger size reads as a block rather than as a mistake. */}
          <h1 className="display welcome__head">
            Teachers and families connect <em>directly</em>.
          </h1>
          <p className="welcome__sub">Local tuition, anywhere in India.</p>
        </div>

        <div className="welcome__choice">
          {ROLES.map(({ id, title, body, cls }) => (
            <div key={id} className="rolepick">
              <span className="rolecard__lead">{body}</span>
              <button className={`rolecard ${cls}`} onClick={() => go(id)}>
                {title}
              </button>
            </div>
          ))}

          {(state.teacher || state.family) && (
            <p className="xs" style={{ textAlign: 'center', marginTop: 14 }}>
              You have set up both accounts on this device. Pick the one you want.
            </p>
          )}
        </div>

        <div className="welcome__foot">
          <button className="welcome__login" onClick={() => nav('/auth?mode=login')}>
            Already here? <strong>Log in</strong>
          </button>
          <p className="xs" style={{ textAlign: 'center' }}>
            This is a prototype. Everyone in it is made up.
          </p>
        </div>
      </div>
    </main>
  )
}
