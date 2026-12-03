import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store/AppContext'
import { AGE_BANDS, BOARDS, CATEGORIES, CLASSES, FORMATS, LOCALITIES, REQUIREMENTS } from '../data/seed'
import { RequirementCard } from '../components/Cards'
import { Applied, Button, Empty, OptionGroup, SearchBar, Segmented, Sheet, TopBar } from '../components/UI'
import { ageBandLabel, filterRequirements, localityName, modeLabel, modesFor, parseSearch, postedAgoHours, scoreRequirementForTeacher, subjectCategory } from '../lib/utils'

const SORTS = [
  { id: 'fit', label: 'Best fit' },
  { id: 'near', label: 'Nearest' },
  { id: 'new', label: 'Newest' },
  { id: 'pay', label: 'Highest budget' },
]

export default function TeacherDiscover() {
  const { state } = useApp()
  const t = state.teacher
  const [category, setCategory] = useState('academic')
  const [q, setQ] = useState('')
  const [dropped, setDropped] = useState([])
  const [sort, setSort] = useState('fit')
  const [open, setOpen] = useState(false)
  const [adv, setAdv] = useState({
    classLevel: null,
    board: null,
    mode: null,
    locality: null,
    format: null,
    ageBand: null,
  })

  const responded = state.requests
    .filter((r) => r.from === 'me-teacher')
    .map((r) => r.toRequirement)

  const parsed = useMemo(() => parseSearch(q), [q])
  // Searching "guitar" while Academics is showing would return nothing, so the
  // named subject decides the half rather than contradicting it.
  useEffect(() => {
    if (!parsed.subject) return
    const c = subjectCategory(parsed.subject)
    if (c !== category) switchCategory(c)
  }, [parsed.subject])
  const chips = parsed.chips.filter((c) => !dropped.includes(c.k))
  const live = useMemo(() => {
    const out = {}
    for (const c of chips) out[c.k] = parsed[c.k]
    if (!dropped.includes('text')) out.text = parsed.text
    return out
  }, [parsed, dropped])

  /* Class and board mean nothing under Activities, and an age group means
     nothing under Academics, so switching drops whichever no longer applies.
     Leaving them set returns zero results and looks like a broken switch. */
  const switchCategory = (c) => {
    setCategory(c)
    setAdv((s) => ({ ...s, classLevel: null, board: null, ageBand: null }))
  }

  const results = useMemo(() => {
    const base = filterRequirements(REQUIREMENTS, {
      ...adv,
      category,
      subject: live.subject ?? null,
      locality: live.locality ?? adv.locality,
      city: live.city ?? null,
      board: live.board ?? adv.board,
      classLevel: live.classLevel ?? adv.classLevel,
      mode: live.mode ?? adv.mode,
      slot: live.slot ?? null,
      maxFee: live.maxFee ?? null,
      text: live.text,
    })
    const scored = base.map((r) => ({
      r,
      ...scoreRequirementForTeacher(r, t),
      done: responded.includes(r.id),
    }))
    const by = {
      fit: (a, b) => b.score - a.score,
      near: (a, b) => (a.km ?? 99) - (b.km ?? 99),
      new: (a, b) => postedAgoHours(a.r.posted) - postedAgoHours(b.r.posted),
      pay: (a, b) => b.r.budgetMax - a.r.budgetMax,
    }[sort]
    return scored.sort(by)
  }, [live, adv, category, sort, t, responded.join()])

  const activeCount = Object.values(adv).filter(Boolean).length

  const resetFilters = () => {
    setAdv({ classLevel: null, board: null, mode: null, locality: null, format: null, ageBand: null })
    setQ('')
    setDropped([])
  }

  /* Everything narrowing the list, each with its own way out. */
  const unset = (k) => setAdv((s) => ({ ...s, [k]: null }))
  const applied = [
    ...chips.map((c) => ({
      k: `q-${c.k}`,
      label: c.label,
      onRemove: () => setDropped((d) => [...d, c.k]),
    })),
    adv.classLevel && { k: 'classLevel', label: adv.classLevel, onRemove: () => unset('classLevel') },
    adv.ageBand && { k: 'ageBand', label: ageBandLabel(adv.ageBand), onRemove: () => unset('ageBand') },
    adv.board && { k: 'board', label: adv.board, onRemove: () => unset('board') },
    adv.mode && { k: 'mode', label: modeLabel(adv.mode, 'teacher'), onRemove: () => unset('mode') },
    adv.format && {
      k: 'format',
      label: FORMATS.find((x) => x.id === adv.format)?.label ?? adv.format,
      onRemove: () => unset('format'),
    },
    adv.locality && { k: 'locality', label: localityName(adv.locality), onRemove: () => unset('locality') },
  ].filter(Boolean)

  return (
    <>
      <TopBar title="Find Students" />

      <SearchBar
        value={q}
        onChange={(v) => { setQ(v); setDropped([]) }}
        placeholder="Class 9 maths in Dalanwala"
        onFilters={() => setOpen(true)}
        activeCount={activeCount}
      />
      <div className="catrow">
        <Segmented items={CATEGORIES} value={category} onChange={switchCategory} />
      </div>
      <Applied items={applied} onClear={resetFilters} />
      <div className="u-scroll-x chiprow">
        {SORTS.map((s) => (
          <button
            key={s.id}
            className="fchip"
            aria-pressed={sort === s.id}
            onClick={() => setSort(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="page" style={{ paddingTop: 16 }}>
        <p className="sm" style={{ marginBottom: 14 }}>
          <span className="strong">{results.length}</span>{' '}
          {results.length === 1 ? 'family' : 'families'} looking · replying is free
        </p>

        {results.length ? (
          <div className="cardlist">
            {/* A card you have already answered used to be faded to half
                strength, which took every line on it below readable contrast.
                It says so in words instead, and keeps its place. */}
            {results.map(({ r, reasons, km, done }) => (
              <RequirementCard
                key={r.id}
                req={r}
                km={km}
                reasons={done ? ['Already responded'] : sort === 'fit' ? reasons : []}
                to={`/t/requirement/${r.id}`}
              />
            ))}
          </div>
        ) : (
          <Empty
            ghost="requirement"
            title="No matches"
            body="Clearing one filter usually brings some back."
            action={
              <Button variant="quiet" onClick={resetFilters}>
                Clear filters
              </Button>
            }
          />
        )}
      </div>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Narrow it down"
        subtitle="Only what you can genuinely take on."
        footer={
          <>
            <Button variant="quiet" onClick={resetFilters}>
              Clear
            </Button>
            <Button block onClick={() => setOpen(false)}>
              Show {results.length}
            </Button>
          </>
        }
      >
        {category === 'academic' ? (
          <>
            <div className="field">
              <span className="field__label">Class</span>
              <OptionGroup
                options={CLASSES}
                value={adv.classLevel}
                onChange={(v) => setAdv((s) => ({ ...s, classLevel: s.classLevel === v ? null : v }))}
              />
            </div>
            <div className="field">
              <span className="field__label">Board</span>
              <OptionGroup
                options={BOARDS}
                value={adv.board}
                onChange={(v) => setAdv((s) => ({ ...s, board: s.board === v ? null : v }))}
              />
            </div>
          </>
        ) : (
          /* An activity has no syllabus year and no board. Asking for either
             would be a question from the wrong half of the network. */
          <div className="field">
            <span className="field__label">Age group</span>
            <OptionGroup
              options={AGE_BANDS}
              value={adv.ageBand}
              onChange={(v) => setAdv((s) => ({ ...s, ageBand: s.ageBand === v ? null : v }))}
            />
          </div>
        )}
        <div className="field">
          <span className="field__label">Mode</span>
          <OptionGroup
            options={modesFor('teacher')}
            value={adv.mode}
            onChange={(v) => setAdv((s) => ({ ...s, mode: s.mode === v ? null : v }))}
            wide
          />
        </div>
        <div className="field">
          <span className="field__label">Format</span>
          <OptionGroup
            options={FORMATS}
            value={adv.format}
            onChange={(v) => setAdv((s) => ({ ...s, format: s.format === v ? null : v }))}
          />
        </div>
        <div className="field" style={{ marginBottom: 24 }}>
          <span className="field__label">Area</span>
          <OptionGroup
            options={LOCALITIES.map((l) => ({ id: l.id, label: l.name }))}
            value={adv.locality}
            onChange={(v) => setAdv((s) => ({ ...s, locality: s.locality === v ? null : v }))}
          />
        </div>
      </Sheet>
    </>
  )
}
