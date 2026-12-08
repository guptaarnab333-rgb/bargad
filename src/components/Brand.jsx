import Doodle from './Doodle'
import markLight from '../assets/bargad-mark.webp'
import markDark from '../assets/bargad-mark-dark.webp'

/**
 * The Bargad mark: a tree growing out of a pencil, hand-drawn in crayon by
 * Arnab. The drawing is kept exactly as supplied in
 * assets/bargad-mark-source.webp; scripts/make-mark.mjs only lifts it off its
 * white paper. The dark theme gets the same drawing with the graphite tip
 * lightened, because a near-black tip vanishes on a near-black ground. Do not
 * redraw or recolour it.
 */
const RATIO = 992 / 1234

export function BargadMark({ size = 34, className = '' }) {
  return (
    <span className={`mark ${className}`} style={{ width: size * RATIO, height: size }} aria-hidden="true">
      <img className="mark__img mark__img--light" src={markLight} alt="" draggable="false" />
      <img className="mark__img mark__img--dark" src={markDark} alt="" draggable="false" />
    </span>
  )
}

export function Logo({ size = 34, showWord = true, wordStyle }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
      {/* The old mark was 1.82:1 wide, so 0.82 of the lockup height gave it
          plenty of area. This one is nearly square and at that multiplier it
          read as half the logo it used to be. A square mark carries the full
          height of the lockup. */}
      <BargadMark size={size * 1.15} />
      {showWord && (
        <span
          className="logo__word"
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: size * 0.53,
            letterSpacing: '-0.045em',
            ...wordStyle,
          }}
        >
          Bargad
        </span>
      )}
    </span>
  )
}

/**
 * Background motif on an intent banner. A doodle, sized large and set faint,
 * so it reads as texture rather than an icon competing with the status.
 */
export function BannerDoodle({ name }) {
  return (
    <span className="intent__motif">
      <Doodle name={name} size="100%" weight={1.3} />
    </span>
  )
}

/**
 * Welcome composition: the palette reference's flat shapes, each holding one
 * doodle. Four shapes, four things the product connects.
 */
export function DoodleStack() {
  return (
    <div
      className="dstack"
      role="img"
      aria-label="A teacher, a lesson, a place and a student"
    >
      <div className="dtile dtile--arch">
        <Doodle name="book" size={64} weight={1.5} />
      </div>
      <div className="dstack__col">
        <div className="dtile dtile--pill" style={{ flex: 1 }}>
          <Doodle name="pencil" size={40} weight={1.5} />
        </div>
        <div className="dtile dtile--circle">
          <Doodle name="globe" size={42} weight={1.5} />
        </div>
      </div>
      <div className="dtile dtile--block">
        <Doodle name="plane" size={84} weight={1.6} />
      </div>
    </div>
  )
}
