import { chromium } from 'playwright'
import sharp from 'sharp'
const browser = await chromium.launch({ channel: 'chrome' })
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
for (const width of [1366, 390]) {
  await Promise.all(
    urls.map(async (url, i) => {
      const p = await browser.newPage({ viewport: { width, height: 840 }, ignoreHTTPSErrors: true })
      try {
        let res = await p.goto(url, { waitUntil: 'commit', timeout: 18000 })
        await p.waitForTimeout(5100)
        console.log(
          i,
          width,
          res.status(),
          p.url(),
          (await p.locator('body').innerText({ timeout: 2000 })).slice(0, 320),
        )
        await sharp(await p.screenshot({ timeout: 8000 }))
          .resize(width > 500 ? 490 : 215)
          .jpeg()
          .toFile('../research/views/' + i + '-' + width + '.jpg')
      } catch (e) {
        console.log(i, String(e).slice(0, 160))
      }
      await p.close()
    }),
  )
}
await browser.close()
