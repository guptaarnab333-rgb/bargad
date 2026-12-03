# Design

## Visual Theme

**Signal.** Your state is the screen.

Everything in this product comes down to one declaration: a teacher is open to teach, or a family
is looking for a teacher. So that declaration gets the only saturated colour on the screen, at
full strength, as a block you cannot miss, with the number that matters set large on it: seats
open for a teacher, teachers near you for a family. Everything else goes quiet and grey around it.

Three rules follow, and they decide most arguments:

1. A brand colour is a **state**, never decoration. Green means open. Indigo means looking, and
   carries the one action a screen is for. Orange means something needs attention. Blush means
   closed or declined. Nothing is coloured because it would look nice coloured, which is why a
   requirement card is grey and a fee is not orange.
2. The quiet layer is **one grey**. Cards are `--sunk` with no border and no shadow; separation is
   fill, never a line. A card that needs to stand out gets a state colour, not a heavier box.
3. **One typeface.** Product UI has more type roles than a brand surface, and three competing
   families turn that into noise. Instrument Sans carries headings, numbers, labels and body, and
   weight does the work.

This replaced a blackboard-and-chalk theme. That one was charming and it was a school metaphor,
which is the wrong room: Bargad is not a classroom, it is how two adults find each other before
any classroom exists.

## Logo

Two ribbons clasp: each rises from its own side, crosses the other, and finishes on the far side.
It is a handshake and it is banyan aerial roots braiding, and the two colours are not arbitrary:
the green ribbon is the teacher side, the indigo is the family side, matching what those colours
mean everywhere else in the product.

Drawn in Figma (file `Rx7z6ddx`, page **Bargad Logo**, kept separate from the moodboard) and
exported verbatim into `src/assets/bargad-mark.svg` and `BargadMark` in `Brand.jsx`. Stroke
colours are driven by `--mark-a` / `--mark-b` so the mark works on light and dark grounds without
being redrawn.

Three lockups exist: stacked (mark, wordmark, tagline), horizontal (for the app header), and the
app icon (white and mint on `--green-deep`). Wordmark is Bricolage Grotesque ExtraBold at −4.5%
tracking; the tagline "Where learning finds its people." is Plus Jakarta Sans Medium.

The mark was chosen by testing three candidates at 120 / 48 / 24 / 16px. An arch read cleanly but
generically; a tight knot turned to mush below 48px; the crossing ribbons held their shape at
16px and were the only one that still said *two sides meeting* at that size.

## Color Palette

Four states on white, used at full strength. Strategy: **Restrained ground, committed signal**.
One saturated block per screen, and almost no colour anywhere else.

| Token | Hex | Role |
|---|---|---|
| `--ink` | `#0D0F14` | Text, the near-black anchor |
| `--green` | `#00C06A` | **Open to Teach** · accepted · tuition running |
| `--indigo` | `#4B3BFF` | **Looking for a Teacher** · and every primary action |
| `--orange` | `#FF9500` | Limited availability · awaiting reply · needs attention |
| `--blush` | `#FFD3DA` | Closed, paused, declined |
| `--bg` | `#FFFFFF` | Page ground |
| `--sunk` | `#F1F3F7` | The quiet layer: every card, field and chip that is not a state |

Each state names the ink that reads **on it**: `--on-green` is near-black, `--on-indigo` is white.
One `--on-brand` token cannot be both, which is why there are four. Separately, each hue keeps a
`-ink` variant for text on its own soft tint.

Ink ramp: `--ink` → `--ink-2` (#3D4150) → `--ink-3` (#5B6070) → `--ink-4` (#8D93A6). `--ink-3` is
the binding case: it has to clear 4.5:1 on white and on `--sunk`. Placeholders use it. `--ink-4` is
decoration only and never carries text.

The tab bar is frosted glass (`--glass-*`), light in light mode and dark in dark mode, the way
iOS 26 draws it. The selected tab takes the deeper indigo (`--tab-on`), which holds 4.9:1 or
better even when the indigo home block scrolls under the glass. (The earlier Meniscus bar, kept
as an option, is dark in both themes on `--nav-bg`.)

## Light and dark

One design, two grounds. Dark is not a second skin: it is the same components
reading a different set of tokens, swapped by `data-theme="dark"` on `<html>`.
Two rules decide every value in it.

**Ink and ground trade places.** Light is near-black ink on cream, with a raised
surface lighter than the page and a sunk one darker. Dark is near-white ink on a
warm near-black, and a raised surface is still lighter than the page. So
"raised" and "sunk" keep meaning the same thing in both.

**A brand colour used as a fill keeps its hue; used as text it flips.** A brand
fill stays the colour it is, so what prints on one reads `--on-brand`: white in
light, board-dark in dark, because chalk colours are pastels and white vanishes
on them. The colour-ink tokens (`--green-ink` and its siblings) are for text on
that colour's TINT, never on its fill. Putting one on a fill is how the Decline
button became pale pink on pale pink at 1.21:1.

**Chalk is lighter than the board.** A tint in light is its colour mixed towards
the page; in dark the instinct is to mix it towards the board, and that is
wrong. It leaves every tint within about 1.1:1 of the ground, so no card lifts
off the board and all four hues collapse into the same brown-grey. Dark tints
are built UP from the board instead: a uniform 1.55:1 lift at an even 32%
saturation, which is what lets the four read as one family and as four distinct
colours at once.

**A tint carries no second colour, only a lift.** What sits on a tinted card is
the same board raised: `--on-tint` for a quiet panel, `--on-tint-hi` for the
emphasised one, each with its own ink. Light lifts with white, dark lifts with
chalk dust, because a marker block on a whiteboard is ordinary and a chalk block
on a blackboard is a glare.

Anything painted on an ink block reads `--on-ink`, never `#fff`. Ink is the one
token that inverts, so a hardcoded white on it is a bug waiting for dark mode:
white text on a near-white button. The same trap caught the fit chips and the
requirement note, which were literal `rgba(255,255,255,…)` on a tint: the white
stayed put, the ink turned to chalk, and the two met at 1.05:1. If a surface is
themed, its colour is a token. No exceptions except the map, which is somebody
else's photograph.

**Every pair is measured, not eyeballed.** Body text clears 4.5:1 and large text
3:1 on the surface it actually sits on, composited through any translucency
above it. `--ink-3` is the binding case: it has to clear 4.5:1 on the board and
on all four tints, which is why raising the tints meant raising it too.

## Typography

Two families, split by job.

- **Bricolage Grotesque**: headings, intent titles, the wordmark. Weight 700–800, tracking −0.03em.
- **Plus Jakarta Sans**: everything a user reads or acts on: body, labels, buttons, prices, data.
  Tabular numerals on anything numeric.

Display type never appears in buttons, labels or data. Scale is a fixed rem ramp, not fluid clamps.

## Voice

Write the way a person would say it out loud.

Controls are short because a control has one job. Labels name the thing. Buttons are a verb and
its object: "Send request", "Start tuition", "Ask a question". A toast says what happened, or what
is missing, in the user's own words.

Everything longer is a sentence, not a fragment. This replaced a hard word budget (headlines of 3
to 5 words, body of 12, buttons of 3) that had produced a page of clipped lines nobody speaks in:
"A clear no beats silence", "One question, no chat yet", "No agency, no commission, no charge to
reply". The facts were right and the voice was not, so the limits went and the facts stayed.

Four habits to avoid, because they are what the word budget kept producing:

- The punchy closer that restates the line above it.
- "Not X, but Y", and its clipped tail, "..., no guessing".
- The aphorism standing in for the specific claim.
- Three parallel fragments where one sentence would do.

No marketing language, no exclamation marks, no em dashes.

Three kinds of text run long on purpose, because the second sentence carries a commitment the
product is built on, and cutting it would delete the promise rather than shorten the copy:

- What Bargad has and has not checked.
- What stays private until a request is accepted.
- That neither side is ever charged.

Search placeholders teach the search grammar by example ("Class 9 maths in Dalanwala"), and the
onboarding "Still needed" line names every missing field, because a button that refuses to say
why is what stranded people in the first place.

## Shape

Three shapes, used consistently:

- **Block**: a continuous corner (superellipse, n = 4, the curve Apple uses), never a quarter
  circle. Cards, fields, sheets, tinted panels.
- **Pill**: fully rounded ends. Buttons, chips, filter controls.
- **Arch**: `999px 999px 20px 20px`. Photo avatars and a few brand moments. This is the signature.

A block's radius is never a fixed number. It is a share of the element's own shorter side,
measured live by `src/lib/squircle.js`, kept inside a band for its kind:

| Kind | Share of the shorter side | Band | Examples |
|---|---|---|---|
| Small controls | 13.5% | 12–16px | Icon tiles, the sponsored art tile, the time-wheel band |
| Cards | 11% | 24–28px | Teacher and requirement cards, the sponsored card, the action bar |
| Medium surfaces | 11% | 14–28px | Inputs, rows, stat and fact cells, notices, chat bubbles |
| Tab bar | 11% | 20–24px | The floating bar |
| Large containers | 9% | 24–36px | Sheets, the home block, the profile card |
| Pills | 50% | | Buttons, chips, options, the search field, toasts |

The bands exist because a bare percentage scales linearly and fails at both ends. It gave a
36px option a 4px corner, and a superellipse already looks tighter than a circle of the same
radius, so small things read as sharp rectangles beside the pills. It also gave two cards of
different heights in one list visibly different corners. Within its band, each corner still
follows the element's size.

**Concentric corners.** When an element sits inside the corner of another, its corner is the outer
radius minus the gap between them, so the two curves run parallel. The last row of the home
block is the clearest case: its bottom corners are the block's radius minus the block's padding.

Where the browser supports `corner-shape` (Chrome) the curve is drawn natively. Elsewhere,
Safari included, the script writes the same curve as a `clip-path`; focus rings on those
elements are drawn just inside the edge, and the floating action bar takes its shadow from a
wrapper so the clip cannot remove it. Pills keep round ends, because a superellipse at 50%
squares them off.

## Components

- **No borders anywhere.** Not on cards, inputs, chips, the tab bar or the top bar. Separation is
  fill: on the white page an object is `--sunk`; on a `--sunk` card it is lifted (`--on-tint`).
  Nothing is white on white, because a phone has no hover to reveal an edge. Focus rings are the
  sole exception (accessibility), and on a coloured block the ring takes that block's own ink.
- **Buttons**: solid pill, no icon token, no arrow. Label is verb + object.
- **Cards**: one level only. Never a card inside a card; nested content uses a tinted block.
- **Avatars**: photograph in an arch or circle, with an initials-on-tint fallback if the image fails.
- **States**: every interactive element has default / hover / focus / active / disabled.

### Version 4 parts

Six parts were chosen from 21st.dev examples. Two were ported from their code (Meniscus, Drawer);
four were rebuilt from their previews. All six are painted in Signal's tokens, not theirs.

- **Tab bar (iOS 26 glass).** A frosted capsule with the current tab held in a smaller capsule
  4px inside it, so the two curves are concentric. Tapping a tab lifts the selection into a
  glass lens that slides on a spring (a few pixels of overshoot, settled in about half a second)
  and stretches along its travel; pressing and dragging scrubs the lens across the tabs. On a
  screen no tab owns, the selection is hidden. `GlassTabBar.jsx`; switch in `App.jsx`.
- **Tab bar (Meniscus), kept as an option.** The bar's top edge dips under a bead that marks the
  current tab; the icon rises into the bead. Drawn as a capsule or with continuous corners
  (`SHAPE` in `TabBar.jsx`).
- **Sheet (Drawer).** Pull down from the handle or the title to close; pull down inside the
  content only once it is scrolled to the top. Sliders, text fields, the map and the time wheels
  never start a drag. No half-height stop: every sheet ends in the button it exists for.
- **Stats row (Profile Card).** Three lifted cells, value over label: fee, rating, distance on a
  search card; fee, rating, experience on a teacher's page. Same position on every card, so a list
  is compared by reading down a column.
- **Profile card (Profile Card, full).** A band in the teacher's capacity colour, the face over
  its edge, facts centred. The band is that screen's one saturated block.
- **Home block (Statistics Card).** State, then the figure that matters, a pill for what changed,
  and two tappable rows for what is waiting. Rows lift white on green and orange, and go deeper on
  indigo, so their text keeps its contrast.
- **Applied filters (Chip).** Anything narrowing a list, typed or set in the sheet, shows above it
  with its own ✕.
- **Empty state (Empty State with Marquee).** Faint outlines of what will appear here drift upward
  behind the message. They move rather than shimmer, because a shimmer means loading.

## Motion

150–250ms, ease-out. Motion communicates state change only: sheets rising, toasts, switch throws,
capacity changes. **No page-load choreography, no staggered list entrances.** Everything respects
`prefers-reduced-motion`.

Two things the hand moves get their own motion. A sheet opens over 500ms and closes in 250ms on
`--ease-sheet` (almost all the travel at the start, then a slow settle), and while a finger is on
it, it follows the finger exactly. The tab bar's bead runs on a critically damped spring: it
arrives without overshoot or wobble. With reduced motion, both arrive instantly.

## Imagery

Two kinds, each with one job.

**Photographs** carry identity. Teacher portraits sit in the arch shape, cropped square with
`object-position: 50% 22%` so faces are not cut off. They appear only where a person is the
subject: profile headers, teacher cards, connections. Never as texture. Sourced from Pexels,
stored in `public/portraits/` so the installed PWA works offline, each with an initials fallback.

**Doodles** carry meaning where a photograph would be a lie. Hand-drawn line art from the
Educational Doodles Pack (Figma community file), exported as SVG to `src/assets/doodles/` and
inlined so they inherit `currentColor`. Five are in use, each assigned a fixed meaning:

| Doodle | Where | Why |
|---|---|---|
| Open book | Sponsored slot, teacher onboarding | Teaching |
| Globe | Family onboarding, sign-in | Looking around you |
| Paper plane | Welcome composition, sign-in | A request in flight |
| Beaker | Welcome composition | A subject |
| Pencil | Sponsored slot, welcome composition | Writing |

Inside the app's own screens they have stepped back: the home blocks carry a figure instead (V3),
and the empty states show outlines of what will appear (V4).

The exports are used verbatim apart from three mechanical fixes: `stroke="black"` becomes
`currentColor`, `preserveAspectRatio="none"` is removed so nothing stretches, and width/height
attributes are dropped so CSS controls size. Strokes are drawn with `vector-effect:
non-scaling-stroke` at 1.3–1.6 screen px, because the pack draws at 2–4px on a large canvas and
that reads as blobby once scaled down. Nothing is redrawn by hand.

Not every node in the pack exports as a complete drawing: several doodles are assembled from
sibling vectors in Figma, so exporting one node gives a fragment. Anything with a single path was
checked by eye before use; the backpack and laptop were dropped for this reason.
