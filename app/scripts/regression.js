import { chromium, webkit, firefox, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
const base = 'http://127.0.0.1:' + (process.env.PORT || 4173)
const folder = '../qa/final/'
const log = []
function pass(test) {
  log.push(test)
  console.log(test)
}
const dir = mkdtempSync(tmpdir() + '/oz-tab-')
const ctx = await chromium.launchPersistentContext(dir, {
  channel: 'chrome',
  baseURL: base,
  viewport: { width: 1440, height: 900 },
})
const p = ctx.pages()[0],
  errors = []
p.setDefaultTimeout(4500)
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text())
})
const $ = (s) => p.locator(s).first(),
  click = (s) => $(s).click(),
  wait = (ms) => p.waitForTimeout(ms)
const shot = async (n) => {
  await wait(300)
  await p.screenshot({ path: folder + n + '.jpg', quality: 90 })
}
const slide = async (index) => {
  await expect($('.counter')).toHaveText('0' + index)
  await expect($('.scene.active img')).toHaveAttribute('alt', await $('.caption strong').innerText())
  assert(await $('.scene.active img').evaluate((img) => img.complete && img.naturalWidth > 0))
}
async function axe(label) {
  const res = await new AxeBuilder({ page: p }).analyze()
  const problems = res.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
  console.log(label, JSON.stringify(problems))
  assert.deepEqual(problems, [])
}
try {
  await p.goto('/az')
  await p.mouse.move(0, 0)
  await slide(1)
  await p.evaluate(() => {
    window.framesSeen = 0
    window.blank = 0
    function frame() {
      const visible = Array.from(document.querySelectorAll('.scene')).some(
        (el) => Number(getComputedStyle(el).opacity) > 0.35 && el.querySelector('img').naturalWidth,
      )
      window.framesSeen++
      if (!visible) window.blank++
      if (window.framesSeen < 650) requestAnimationFrame(frame)
    }
    frame()
  })
  await wait(6800)
  await slide(2)
  await wait(620)
  await shot('iced')
  await expect($('.scene.active')).toHaveAttribute('data-left', 'true')
  await expect(p.locator('.scene.active .mist')).toHaveCount(0)
  assert((await $('.intro').boundingBox()).x > 720)
  await expect($('.actions a')).toHaveAttribute('href', '#menu')
  await expect($('.actions .lucide-book-open-text')).toBeVisible()
  const frames = await p.evaluate(() => [window.framesSeen, window.blank])
  assert.equal(frames[1], 0)
  pass(
    'Autoplay advanced at 6.4s, matching label, image and index, no blank in ' +
      frames[0] +
      ' frame samples',
  )
  await $('.hero').hover()
  await wait(6600)
  await slide(2)
  await click('.pause')
  await p.mouse.move(0, 0)
  await expect($('.track i')).toHaveCSS('animation-play-state', 'paused')
  await click('.pause')
  await p.mouse.move(0, 0)
  await expect($('.track i')).toHaveCSS('animation-play-state', 'running')
  await click('.slider button:last-child')
  await slide(3)
  await wait(920)
  await shot('espresso')
  const vaporFrame = () => $('.scene.active .mist').evaluate((canvas) => canvas.toDataURL())
  const firstFrame = await vaporFrame()
  await wait(250)
  assert(firstFrame !== (await vaporFrame()))
  await click('.pause')
  await wait(100)
  const frozen = await vaporFrame()
  await wait(250)
  assert(frozen === (await vaporFrame()))
  await click('.pause')
  await click('.slider button:last-child')
  await slide(1)
  await wait(1140)
  assert((await $('.intro').boundingBox()).x > 720)
  await expect($('.scene.active')).toHaveAttribute('data-left', 'true')
  await expect($('.scene.active .mist')).toBeVisible()
  await click('.slider button')
  await slide(3)
  await wait(1140)
  assert((await $('.intro').boundingBox()).x < 720)
  await expect($('.scene.active')).toHaveAttribute('data-left', 'false')
  pass(
    'Menu book, animated hot steam, pause, iced exclusion, alternating desktop layout across forward and reverse wrap',
  )
  await click('.slider button')
  await slide(2)
  await p.keyboard.press('Tab')
  await p.mouse.move(0, 0)
  await expect($('.track i')).toHaveCSS('animation-play-state', 'paused')
  await p.keyboard.press('ArrowLeft')
  await slide(1)
  await p.evaluate(() => document.activeElement.blur())
  await p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect($('.track i')).toHaveCSS('animation-play-state', 'paused')
  await p.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect($('.track i')).toHaveCSS('animation-play-state', 'running')
  pass('Hover dwell, pause, play, arrows, keyboard focus and simulated document visibility events')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await expect($('.track i')).toHaveCSS('animation-name', 'none')
  for (const trigger of ['.caption', '.pick', '.product', '.bag', '.finderLink']) {
    for (let i = 0; i < 5; i++) {
      await $(trigger).scrollIntoViewIfNeeded()
      await $(trigger).focus()
      if (i === 3) await p.keyboard.press('Enter')
      else if (['.caption', '.product', '.pick'].includes(trigger)) await click(trigger + ' .round')
      else await click(trigger)
      await expect($('dialog')).toBeVisible()
      await expect($('.close')).toBeFocused()
      assert(await p.evaluate(() => getComputedStyle(document.body).overflow === 'hidden'))
      if (i === 1) await p.keyboard.press('Escape')
      else if (i === 2) await p.mouse.click(4, 240)
      else if (i === 3) await p.keyboard.press('Enter')
      else await click('.close')
      await expect($('dialog')).toHaveCount(0)
      await expect($(trigger)).toBeFocused()
      assert(await p.evaluate(() => getComputedStyle(document.body).overflow !== 'hidden'))
    }
  }
  pass(
    '25 plus/close, Escape, backdrop and keyboard cycles, product, picks, cart and finder. Focus and scroll restored',
  )
  await click('.finderLink')
  await shot('finder')
  for (let i = 0; i < 5; i++) {
    await p.locator('.choices button').nth(i).click()
    await expect($('.finder .product')).toBeVisible()
    if (i === 0) {
      await click('.finder .textlink')
      await expect($('.finder .product')).toContainText('Espresso')
    }
    await click('.finder .textlink:last-child')
  }
  await click('.choices button')
  await click('.finder .product')
  await axe('product')
  await click('.close')
  for (const el of await p.locator('.pick').all()) {
    await el.click()
    await expect($('.pad h2')).toHaveText(await el.locator('strong').innerText())
    await click('.close')
  }
  await click('.picks a')
  await expect(p).toHaveURL(/#menu$/)
  await click('#menu .textlink')
  await axe('finder')
  await click('.close')
  for (const tab of await p.locator('.tabs button').all()) {
    await tab.click()
    for (const product of await p.locator('#menu .product').all()) {
      await product.click()
      await expect($('.pad h2')).toHaveText(await product.locator('strong').innerText())
      for (const size of await p.locator('.options button').all()) {
        await size.click()
        await expect(size).toHaveAttribute('aria-pressed', 'true')
      }
      await click('.buy .qty button:last-child')
      await click('.buy .qty button')
      await click('.close')
    }
  }
  await click('.actions a')
  await click('.tabs button')
  await click('.product')
  await click('.buy .btn')
  await click('.line .qty button:last-child')
  await expect($('.line .qty')).toHaveText('2')
  await click('.line .qty button')
  await axe('cart')
  await click('.line .round')
  await click('.basket a')
  await expect($('dialog')).toHaveCount(0)
  await click('.ritual a')
  await expect(p).toHaveURL(/#menu$/)
  await click('footer .btn')
  await expect(p).toHaveURL(/#menu$/)
  await click('.footline .round')
  await expect(p).toHaveURL(/#home$/)
  await click('header a')
  await axe('desktop')
  pass(
    'All nine products, sizes, quantity, basket edits, five finder paths, alternative recommendation, featured links and CTAs. Axe desktop and dialogs',
  )
  for (const width of [1440, 390]) {
    await p.setViewportSize({ width, height: 844 })
    if (width === 390) {
      await click('.hamburger')
      await shot('navigation')
      await click('.hamburger')
      await click('.hamburger')
      await p.keyboard.press('Escape')
      await expect($('.hamburger')).toBeFocused()
      await click('.hamburger')
      await p.mouse.click(30, 600)
      await expect($('nav')).toBeHidden()
    }
    for (const id of ['menu', 'about', 'visit', 'home']) {
      if (width === 390) await click('.hamburger')
      const dest = 'nav a[href="#' + id + '"]'
      await click(dest)
      await expect($(dest)).toHaveAttribute('aria-current', 'location')
      await expect(p).toHaveURL(new RegExp('#' + id + '$'))
      if (width === 390) await expect($('nav')).toBeHidden()
    }
  }
  pass(
    'Desktop and mobile destinations, active state, menu toggle, Escape, outside click, footer and logo',
  )
  for (const l of ['ru', 'en', 'az']) {
    await $('.languages select').selectOption(l)
    await p.waitForURL((url) => url.pathname === '/' + l)
    await p.reload()
    await expect($('html')).toHaveAttribute('lang', l)
    await p.goto('/')
    await expect(p).toHaveURL(base + '/' + l)
    assert.equal(await $('link[rel=canonical]').getAttribute('href'), base + '/' + l)
    assert.equal(await p.locator('link[hreflang]').count(), 4)
    assert.equal(await $('meta[property="og:title"]').getAttribute('content'), await p.title())
    assert.equal(JSON.parse(await $('script[type="application/ld+json"]').textContent()).name, 'ÖZ-CUP')
    for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
      await p.setViewportSize({ width, height: width > 900 ? 900 : 844 })
      await p.evaluate(() => document.fonts.ready)
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
      for (const sel of ['.caption', '.finderLink', '.bag']) {
        await click(sel)
        assert(await $('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth))
        await click('.close')
      }
    }
  }
  for (const path of [
    '/sitemap.xml',
    '/robots.txt',
    '/favicon.svg',
    '/favicon.ico',
    '/favicon-16.png',
    '/favicon-32.png',
    '/apple-touch-icon.png',
    '/site.webmanifest',
    '/favicon-192.png',
    '/favicon-512.png',
  ])
    assert((await p.request.get(base + path)).ok())
  assert.equal((await p.request.get(base + '/missing')).status(), 404)
  pass(
    'AZ RU EN persistence, metadata, hreflang, schema, icons, sitemap, robots, 404, 27 layout and 81 dialog overflow checks',
  )
  assert.deepEqual(errors, [])
  await p.route('**/media/iced.avif', (r) => r.abort())
  await p.goto('/az')
  await click('.slider button:last-child')
  await expect($('.scene.active img')).toHaveAttribute('src', '/media/ice.webp')
  await slide(2)
  pass('Deliberately missing AVIF recovered with corresponding menu image')
  errors.splice(0, errors.length, ...errors.filter((e) => !e.includes('net::ERR_FAILED')))
} finally {
  writeFileSync(folder + 'regression.json', JSON.stringify({ log, errors }, null, 2))
  await ctx.close()
}
const db = new DatabaseSync(dir + '/Default/Favicons')
const icons = db
  .prepare(
    'select page_url,url,width,image_data from icon_mapping join favicons on icon_mapping.icon_id=favicons.id join favicon_bitmaps on favicon_bitmaps.icon_id=favicons.id',
  )
  .all()
assert(icons.some((icon) => icon.width === 16) && icons.some((icon) => icon.width === 32))
for (const { page_url, url, width, image_data } of icons) {
  assert(url.endsWith('favicon.svg'))
  writeFileSync(folder + 'tab-' + width + '.png', image_data)
}
pass(
  'Chrome tab icon cache ' +
    JSON.stringify(icons.map(({ page_url, url, width }) => ({ page_url, url, width }))),
)
db.close()
rmSync(dir, { recursive: true })
for (const engine of process.env.WITH_FIREFOX ? [webkit, firefox] : [webkit]) {
  const b = await engine.launch()
  try {
    const page = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    page.setDefaultTimeout(5000)
    await page.goto(base + '/az')
    await page.locator('.caption .round').click()
    await page.locator('.close').click()
    await page.locator('.slider button:last-child').click()
    await expect(page.locator('.caption')).toContainText('Buzlu')
    await page.screenshot({ path: folder + engine.name() + '.jpg' })
    await page.locator('.pick').first().click()
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog')).toHaveCount(0)
    pass(engine.name() + ' 390 slider, plus, close and Escape')
  } finally {
    await b.close()
  }
}
writeFileSync(folder + 'regression.json', JSON.stringify({ log, errors }, null, 2))
