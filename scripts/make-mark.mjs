/* The Bargad mark, hand-drawn by Arnab: a tree growing out of a pencil, in
   crayon. The drawing is kept exactly as supplied in
   src/assets/bargad-mark-source.webp; this script only lifts it off its white
   paper and crops it. Never redraw or recolour the artwork here.

     node scripts/make-mark.mjs

   Writes
     src/assets/bargad-mark.webp      the drawing, paper made transparent
     src/assets/bargad-mark-dark.webp the same, with the graphite tip lightened
                                      so it still reads on the dark theme (the
                                      old vector mark did the same with
                                      currentColor)
     src/assets/bargad-mark-hires.webp 1024px cut-out, for the icons */
import sharp from 'sharp'

const SRC = 'src/assets/bargad-mark-source.webp'
const OUT = 'src/assets'

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true })
const W = info.width
const H = info.height

/* Paper to transparency. How far a pixel is from white decides how opaque it
   is: the solid crayon stays fully opaque in its own colour, the soft edges
   fade, and the specks of paper inside the strokes show through, as they do on
   paper. Colour is un-mixed from the white it was drawn on. */
const LOW = 14 // within this of white: paper
const HIGH = 90 // beyond this: solid crayon
const rgba = Buffer.alloc(W * H * 4)
let x0 = W, y0 = H, x1 = 0, y1 = 0
for (let i = 0, p = 0; i < W * H; i++, p += 3) {
  const r = data[p], g = data[p + 1], b = data[p + 2]
  const d = 255 - Math.min(r, g, b)
  const a = Math.max(0, Math.min(1, (d - LOW) / (HIGH - LOW)))
  const o = i * 4
  if (a <= 0.01) continue
  const un = (c) => Math.max(0, Math.min(255, Math.round((c - (1 - a) * 255) / a)))
  rgba[o] = un(r); rgba[o + 1] = un(g); rgba[o + 2] = un(b); rgba[o + 3] = Math.round(a * 255)
  if (a > 0.2) {
    const x = i % W, y = (i / W) | 0
    if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y
  }
}
const PAD = 12
const crop = {
  left: Math.max(0, x0 - PAD),
  top: Math.max(0, y0 - PAD),
  width: Math.min(W, x1 + PAD + 1) - Math.max(0, x0 - PAD),
  height: Math.min(H, y1 + PAD + 1) - Math.max(0, y0 - PAD),
}
const cut = sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract(crop)
await cut.clone().resize({ height: 1024 }).webp({ quality: 92, alphaQuality: 100 }).toFile(`${OUT}/bargad-mark-hires.webp`)

/* The app shows the mark at up to about 45px tall, so 256px covers a 3x
   screen with room to spare. */
const APP_H = 256
await cut.clone().resize({ height: APP_H }).webp({ quality: 90, alphaQuality: 100 }).toFile(`${OUT}/bargad-mark.webp`)

/* Dark theme: only the near-black graphite changes, eased in so the join with
   the green wood stays soft. */
const { data: c, info: ci } = await cut.clone().raw().toBuffer({ resolveWithObject: true })
const LIGHT = [233, 236, 239]
for (let p = 0; p < c.length; p += 4) {
  if (c[p + 3] === 0) continue
  const lum = 0.3 * c[p] + 0.59 * c[p + 1] + 0.11 * c[p + 2]
  const t = Math.max(0, Math.min(1, (110 - lum) / 50))
  if (t === 0) continue
  for (let k = 0; k < 3; k++) c[p + k] = Math.round(c[p + k] + (LIGHT[k] - c[p + k]) * t)
}
await sharp(c, { raw: { width: ci.width, height: ci.height, channels: 4 } })
  .resize({ height: APP_H })
  .webp({ quality: 90, alphaQuality: 100 })
  .toFile(`${OUT}/bargad-mark-dark.webp`)

console.log(`crop ${crop.width}x${crop.height}, ratio ${(crop.width / crop.height).toFixed(4)}`)
