import sharp from 'sharp'
import { writeFileSync } from 'node:fs'
// Isolate the cup directly from the supplied horizontal raster. Trace scanline runs
// into an SVG mask so browser tab artwork has no JPEG halo on the ivory ground.
const cup = await sharp('../logo.jpg')
  .extract({ left: 0, top: 0, width: 3300, height: 1797 })
  .resize(880)
  .greyscale()
  .raw()
  .toBuffer()
let path = ''
for (let y = 0; y < cup.length / 880; y++) {
  for (let x = 0; x < 880; x++) {
    if (cup[y * 880 + x] >= 145) continue
    const start = x
    while (x < 880 && cup[y * 880 + x] < 145) x++
    path += 'M' + (start + 60) + ' ' + (y + 260) + 'h' + (x - start) + 'v1.1H' + (start + 60) + 'Z'
  }
}
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000"><rect width="1000" height="1000" rx="200" fill="#fff7e8"/><path fill="#411e0d" d="' +
  path +
  '"/></svg>'
writeFileSync('public/favicon.svg', svg)
const frames = []
for (const n of [16, 32, 48, 180, 192, 512]) {
  const file = n === 180 ? 'apple-touch-icon' : 'favicon-' + n
  const png = await sharp(Buffer.from(n >= 180 ? svg.replace('rx="200"', '') : svg))
    .resize(n)
    .png()
    .toBuffer()
  writeFileSync('public/' + file + '.png', png)
  if (n <= 48) frames.push(png)
}
const header = Buffer.alloc(54)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(3, 4)
let offset = 54
for (const [i, png] of frames.entries()) {
  const j = 6 + 16 * i
  header[j] = header[j + 1] = (i + 1) * 16
  header.writeUInt16LE(1, j + 4)
  header.writeUInt16LE(32, j + 6)
  header.writeUInt32LE(png.length, j + 8)
  header.writeUInt32LE(offset, j + 12)
  offset += png.length
}
writeFileSync('public/favicon.ico', Buffer.concat([header, ...frames]))
for (const [name, left] of [
  ['cappuccino', 881],
  ['iced', 920],
  ['espresso', 860],
]) {
  const scene = sharp('../assets/masters/' + name + '.png')
  const file = 'public/media/' + name
  await scene
    .clone()
    .webp({ quality: 86 })
    .toFile(file + '.webp')
  await scene
    .clone()
    .avif({ quality: 58 })
    .toFile(file + '.avif')
  await scene
    .clone()
    .extract({ left, top: 0, width: 910, height: 846 })
    .webp({ quality: 83 })
    .toFile(file + '-mobile.webp')
}
for (const id of ['cap', 'ice', 'shot']) {
  await sharp('../assets/masters/' + id + '.png')
    .resize(880)
    .webp({ quality: 82 })
    .toFile('public/media/' + id + '-feature.webp')
}
