import { chromium } from 'playwright'
import sharp from 'sharp'
const b = await chromium.launch({ channel: 'chrome' })
const urls = [
  'https://www.stereoscopecoffee.com/',
  'https://arabica.com/',
  'https://arabica.com/design',
  'https://bluebottlecoffee.com/our-story',
  'https://lacabra.com/',
  'https://onyxcoffeelab.com/',
  'https://drxlr.com/ceremony-coffee-nominated-for-awwwards-ecommerce-of-the-year/',
  'https://monarqeg.com/case-studies/khufus/',
]
await Promise.all(
  urls.map(async (url, i) => {
    if (i === 3) return
    const p = await b.newPage({ viewport: { width: 1366, height: 840 }, ignoreHTTPSErrors: true })
    try {
      await p.goto(url, { waitUntil: 'commit', timeout: 15000 })
      await p.waitForTimeout(4200)
      await p
        .getByRole('button', { name: /^(decline all|reject all|only necessary)$/i })
        .first()
        .click({ timeout: 1500 })
        .catch(() => {})
      await p.waitForTimeout(1000)
      const stats = () =>
        p.evaluate(() => ({
          animations: document.getAnimations().filter((a) => a.playState === 'running').length,
          video: [...document.querySelectorAll('video')]
            .map((v) => Math.round(v.currentTime * 10) / 10)
            .slice(0, 4),
          canvases: document.querySelectorAll('canvas').length,
        }))
      const start = await stats()
      await p.waitForTimeout(1750)
      console.log(i, JSON.stringify([start, await stats()]))
      await p.mouse.wheel(0, i === 6 ? 1050 : 800)
      await p.waitForTimeout(1100)
      await sharp(await p.screenshot({ timeout: 4000 }))
        .resize(420)
        .jpeg()
        .toFile('../research/views/' + i + '-flow.jpg')
    } catch (e) {
      console.log(i, e.message.slice(0, 140))
    }
    await p.close()
  }),
)
await b.close()
