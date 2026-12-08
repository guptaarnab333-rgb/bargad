import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'

const OUT = 'public/icons'
mkdirSync(OUT, { recursive: true })

/* The Bargad mark, hand-drawn by Arnab. Run scripts/make-mark.mjs first: it
   lifts the drawing off its paper into this cut-out. Never redraw it here.

   The mark's shape is read from the file, so a new drawing with different
   proportions still sits centred in its tile. */
const SRC = 'src/assets/bargad-mark-hires.webp'

/* White, the app's own page colour, which is also the paper it was drawn on. */
const BG = '#ffffff'

/** A square tile of `size` with the mark fitted inside `size * scale`. */
async function tile(size, radius, scale) {
  const box = Math.round(size * scale)
  const mark = await sharp(SRC).resize({ width: box, height: box, fit: 'inside' }).png().toBuffer()
  const { width, height } = await sharp(mark).metadata()
  const ground = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${BG}"/></svg>`
  )
  return sharp(ground)
    .composite([{ input: mark, left: Math.round((size - width) / 2), top: Math.round((size - height) / 2) }])
    .png()
    .toBuffer()
}

const jobs = [
  ['icon-192.png', 192, 42, 0.74],
  ['icon-512.png', 512, 112, 0.74],
  ['icon-maskable-512.png', 512, 0, 0.58], // full bleed + generous safe zone
  ['apple-touch-icon.png', 180, 0, 0.74], // iOS applies its own mask
]

for (const [name, size, radius, scale] of jobs) {
  writeFileSync(`${OUT}/${name}`, await tile(size, radius, scale))
  console.log('✓', name, `${size}×${size}`)
}

/* The favicon stays an SVG so index.html and the manifest need no change; it
   carries the drawing as an embedded image, written from the same source. */
const fav = await tile(128, 28, 0.8)
writeFileSync(
  'public/favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><image href="data:image/png;base64,${fav.toString('base64')}" width="64" height="64"/></svg>\n`
)
console.log('✓ favicon.svg 64×64')
