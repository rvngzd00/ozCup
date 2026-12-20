import { chromium } from 'playwright'
import sharp from 'sharp'
const b = await chromium.launch({ channel: 'chrome' })
const dir = '../qa/review/' + process.argv[2]
for (const [width, height, lang = 'az'] of [
  [1440, 900],
  [390, 844],
  [768, 1024],
  [320, 700, 'ru'],
  [1024, 768, 'en'],
]) {
  const p = await b.newPage({ viewport: { width, height } })
  p.on('pageerror', (e) => console.log(e.message.slice(0, 200)))
  p.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 180))
  })
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/' + lang, {
    waitUntil: 'networkidle',
  })
  await p.evaluate(() =>
    Promise.all(
      Array.from(document.images, (img) => {
        img.loading = 'eager'
        return img.decode()
      }),
    ),
  )
  await p.screenshot({ path: dir + width + '.jpg', quality: 90 })
  await sharp(await p.screenshot({ fullPage: true }))
    .resize(width > 700 ? 500 : 250)
    .jpeg()
    .toFile(dir + width + '-all.jpg')
  await p.close()
}
await b.close()
