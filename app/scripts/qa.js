import AxeBuilder from '@axe-core/playwright'
import { chromium, expect } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = mkdtempSync(tmpdir() + '/oz-check-'),
  base = 'http://127.0.0.1:4891'
let server
async function start() {
  server = spawn(process.execPath, ['server/index.js'], {
    env: {
      ...process.env,
      OZ_DATA: dir,
      PORT: '4891',
      SUPABASE_URL: '',
      SUPABASE_PUBLISHABLE_KEY: '',
      IG_TOKEN: '',
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await once(server.stdout, 'data')
}
async function stop() {
  server.kill()
  await once(server, 'exit')
}
const browser = await chromium.launch({ channel: 'chrome' })
const log = { chrome: browser.version(), issues: [], widths: [], checks: [] }
function check(label) {
  log.checks.push(label)
  console.log(label)
}
try {
  await start()
  const context = await browser.newContext({ baseURL: base, hasTouch: true })
  const page = await context.newPage()
  page.setDefaultTimeout(4000)
  page.on('pageerror', (e) => log.issues.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') log.issues.push(e.text().slice(0, 200))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) log.issues.push(r.url())
  })
  const $ = (s) => page.locator(s),
    click = (s) => $(s).first().click(),
    button = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const shot = async (name, fullPage = false) =>
    page.screenshot({ path: '../qa/final/' + name + '.jpg', quality: 90, fullPage, animations: 'allow' })
  const go = async (path) => {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(160)
  }
  await go('/')
  await page.mouse.move(0, 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page).toHaveURL(base + '/az')
  for (const [width, height] of [
    [320, 700],
    [375, 812],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1280, 800],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(130)
    const details = await page.evaluate(() => ({
      width: innerWidth,
      overflow: document.documentElement.scrollWidth - innerWidth,
      broken: [...document.images].filter((el) => el.complete && !el.naturalWidth).map((el) => el.src),
    }))
    log.widths.push(details)
    assert.equal(details.overflow, 0)
    assert.deepEqual(details.broken, [])
    await shot('home-' + width)
    if (width === 390 || width === 1440) {
      await page.evaluate(async () => {
        for (const img of document.images) {
          img.loading = 'eager'
          await img.decode()
        }
      })
      await shot('full-' + width, true)
    }
  }
  check('Nine viewport widths')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 390, height: 844 })
  for (const path of ['/admin', '/az']) {
    await go(path)
    const result = await new AxeBuilder({ page }).analyze()
    assert.deepEqual(
      result.violations.map((v) => v.id),
      [],
    )
  }
  check('Axe mobile home and admin login')
  await click('.hamburger')
  await click('nav a[href="#menu"]')
  await page.waitForTimeout(850)
  for (const tab of await $('.tabs button').all()) {
    await tab.click()
    assert(await $('.product').count())
  }
  await click('.tabs button')
  await click('.product')
  await page.waitForTimeout(300)
  await shot('detail')
  await button('M')
  await button('+')
  await click('.buy .btn')
  await expect($('.line .qty')).toHaveText('2')
  await expect($('.basket')).toContainText('mümkün deyil')
  await page.waitForTimeout(300)
  await shot('basket')
  await page.keyboard.press('Escape')
  await page.reload()
  await click('.bag')
  await expect($('.line .qty')).toHaveText('2')
  await click('.line .round')
  await click('.close')
  check('Menu, sizes, quantities, persisted cart, unavailable WhatsApp')
  await go('/az')
  const cdp = await page.context().newCDPSession(page)
  for (let x of [300, 260, 220, 180, 140, 100])
    await cdp.send('Input.dispatchTouchEvent', {
      type: x === 300 ? 'touchStart' : 'touchMove',
      touchPoints: [{ x, y: 500 }],
    })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect($('.caption')).toContainText('Buzlu')
  await page.waitForTimeout(850)
  await shot('iced-mobile')
  await click('.slider button:last-of-type')
  await page.waitForTimeout(850)
  await shot('espresso-mobile')
  await page.keyboard.press('ArrowRight')
  await expect($('.caption')).toContainText('Kapuçino')
  await page.evaluate(() => {
    for (let i = 0; i < 30; i++) document.querySelectorAll('.slider button')[i % 2].click()
  })
  await expect($('.caption')).toContainText('Kapuçino')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const lang of ['ru', 'en']) {
    await $('.languages select').selectOption(lang)
    await page.waitForURL(base + '/' + lang)
    await go('/')
    await expect($('html')).toHaveAttribute('lang', lang)
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: width > 900 ? 900 : 844 })
      await page.waitForTimeout(120)
      assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth))
      if (width === 390 || width === 1440) await shot(lang + '-' + width)
    }
  }
  check('Swipe, keyboard, rapid selection, reduced motion, RU and EN preference')
  const api = page.request
  assert.equal((await api.get(base + '/api/admin')).status(), 401)
  assert.equal((await api.post(base + '/api/save')).status(), 403)
  const headers = { Origin: base, 'X-Oz': '1' }
  assert.equal(
    (
      await api.post(base + '/api/login', { headers, data: { email: 'admin', password: 'invalid' } })
    ).status(),
    401,
  )
  async function login() {
    await go('/admin')
    await $('input[name=email][value=admin]').waitFor()
    await $('input[name=password]').fill(readFileSync(dir + '/password', 'utf8'))
    await click('form button')
    await $('.adminrow').first().waitFor()
  }
  await login()
  await shot('admin')
  for (const lang of ['ru', 'az', 'en']) {
    await $('.admin select').first().selectOption(lang)
    await page.reload()
    await $('.name').first().waitFor()
    await expect($('html')).toHaveAttribute('lang', lang)
  }
  await page.getByLabel('Sample menu (noindex)').uncheck()
  await click('.savebar button')
  await expect($('.savebar')).toContainText('Set all prices')
  await page.getByLabel('Sample menu (noindex)').check()
  check('Admin language selection across reload and rejection of unpriced publication')
  for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 844 })
    for (const tab of ['Categories', 'Content', 'Contact and social', 'Menu']) {
      await button(tab)
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth === innerWidth),
        width + ' ' + tab,
      )
    }
    await click('.name')
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth === innerWidth),
      width + ' edit',
    )
    if (width === 390) await shot('admin-mobile')
    await button('← Menu')
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await button('Categories')
  await button('+ Add category')
  const last = $('.groupRow').last()
  for (const input of await last.locator('input').all()) await input.fill('Test category')
  await last.locator('button').first().click()
  await click('.savebar button')
  await expect($('.savebar')).toContainText('Saved')
  await page.reload()
  await button('Categories')
  await expect($('.groupRow').nth(4).locator('input').first()).toHaveValue('Test category')
  page.once('dialog', (d) => d.accept())
  await $('.groupRow').nth(4).locator('button').last().click()
  await button('Menu')
  check(
    'Admin panels and product editor at nine widths, localized category create, sort, reload and remove',
  )
  await click('.name')
  await shot('edit')
  await page.getByLabel('M AZN').fill('4.25')
  await page.getByLabel('S AZN').fill('3')
  await page.getByLabel('L AZN').fill('5.5')
  await click('.savebar button')
  await expect($('.savebar')).toContainText('Saved')
  await button('← Menu')
  await button('+ Add product')
  for (const l of ['AZ', 'RU', 'EN']) {
    await button(l)
    await page.getByLabel('Name', { exact: true }).fill('QA ' + l)
  }
  await $('input[type=file]').first().setInputFiles('public/media/cake.webp')
  await $('.photos img[src^="/uploads/"]').waitFor()
  await click('.savebar button')
  await expect($('.savebar')).toContainText('Saved')
  await page.reload()
  await expect($('.name').first()).toContainText('QA EN')
  await click('.adminrow button:last-child')
  await click('.savebar button')
  await expect($('.savebar')).toContainText('Saved')
  check('Access restrictions, owner login, edit, create, upload and reorder')
  await stop()
  await start()
  await login()
  await expect($('.name').nth(1)).toContainText('QA EN')
  const row = await (await api.get(base + '/api/admin')).json()
  const file = row.data.products[1].image
  assert.equal((await api.get(base + file)).status(), 200)
  assert.equal(
    (await api.post(base + '/api/upload', { headers, data: Buffer.from('bad') })).status(),
    400,
  )
  assert.equal(
    (await api.post(base + '/api/save', { headers, data: { ...row, revision: 0 } })).status(),
    409,
  )
  await button('Media')
  await click('.library button')
  await expect($('.savebar')).toContainText('Image is in use')
  await button('Menu')
  const catalog = async () =>
    (await (await api.get(base + '/api/catalog')).json()).products.find(
      (x) => x.id === row.data.products[1].id,
    )
  assert(!(await catalog()))
  await $('.name').nth(1).click()
  page.once('dialog', (d) => d.dismiss())
  await button('Remove · Product')
  await expect($('.photos')).toBeVisible()
  await page.getByLabel('Show in menu').check()
  await page.getByLabel('Available', { exact: true }).uncheck()
  await page.getByLabel('Feature on stage').check()
  await $('.admin fieldset select').first().selectOption('tea')
  await $('.prices input[type=checkbox]').first().check()
  await page.getByLabel('S AZN').fill('2.25')
  await page.getByLabel('kcal').fill('1')
  await page.getByLabel('Ingredients').fill('Fixture')
  await click('.savebar button')
  await expect($('.savebar')).toContainText('Saved')
  const updated = await catalog()
  assert(
    !updated.available &&
      updated.featured &&
      updated.category === 'tea' &&
      updated.prices.S === 225 &&
      updated.calories === 1 &&
      updated.en.ingredients === 'Fixture',
  )
  await page.getByLabel('Available', { exact: true }).check()
  await page.getByLabel('Feature on stage').uncheck()
  await $('.prices input[type=checkbox]').first().uncheck()
  await click('.savebar button')
  await expect($('.savebar')).toContainText('Saved')
  const visible = await catalog()
  assert(visible.available && !visible.featured && !Object.hasOwn(visible.prices, 'S'))
  check(
    'Draft filtering, live visibility, stock, featured state, category assignment, sizes, nutrition, ingredients, in-use file protection and deletion cancellation',
  )
  page.on('dialog', (d) => d.accept())
  await button('Remove · Product')
  await click('.savebar button')
  await expect($('.savebar')).toContainText('Saved')
  await button('Media')
  await click('.library button')
  await expect($('.library img')).toHaveCount(0)
  assert.equal((await api.get(base + file)).status(), 404)
  check('Restart persistence, upload validation, stale edit protection, product and file deletion')
  await button('Menu')
  await click('.name')
  await $('.photos input[type=file]').first().setInputFiles('public/media/cap-feature.webp')
  await $('.photos img[src^="/uploads/"]').waitFor()
  await page
    .getByRole('textbox', { name: /Description/ })
    .first()
    .fill('Updated text')
  await click('.savebar button')
  await expect($('.savebar')).toContainText('Saved')
  await button('Contact and social')
  await $('.admin fieldset input').first().fill('10000000000')
  await button('+ Add post')
  await page.getByLabel('Image URL').fill('/media/cap.webp')
  await page.getByLabel('Post URL').fill('https://www.instagram.com/p/TEST/')
  await button('Content')
  await page.getByLabel('Address').fill('QA')
  await page.getByLabel('Hours').first().fill('Test hours')
  await page.getByLabel('Headline', { exact: true }).fill('Test cup.')
  await page.getByLabel('SEO title').fill('Test title')
  await $('.admin fieldset input[type=file]').first().setInputFiles('public/media/beans.webp')
  await $('.library img').waitFor()
  await click('.savebar button')
  await expect($('.savebar')).toContainText('Saved')
  const publicPage = await context.newPage()
  await publicPage.goto('/en')
  await publicPage.reload()
  await expect(publicPage.locator('#menu .product').first()).toContainText('4.25')
  await expect(publicPage.locator('#menu .product').first()).toContainText('Updated text')
  await expect(publicPage.locator('#menu .product img').first()).toHaveAttribute('src', /^\/uploads\//)
  await expect(publicPage.locator('h1')).toContainText('Test cup.')
  await expect(publicPage.locator('footer')).toContainText('Test hours')
  await expect(publicPage).toHaveTitle('Test title')
  await expect(publicPage.locator('main > .gallery img')).toHaveCount(1)
  check(
    'Replaced photo, localized description, headline, gallery, hours and SEO title visible on public page',
  )
  await publicPage.close()
  // Only release a fully priced fixture and intercept all outbound WhatsApp requests.
  const fixture = await (await api.get(base + '/api/admin')).json()
  fixture.data.site.preview = false
  for (const x of fixture.data.products) x.enabled = x.id === 'cap'
  assert.equal((await api.post(base + '/api/save', { headers, data: fixture })).status(), 200)
  check('Owner price edit visible after storefront refresh')
  fixture.revision++
  fixture.data.site.instagram = 'https://www.instagram.com/fixture/'
  fixture.data.site.social = 'https://example.org/fixture'
  fixture.data.site.phone = '+10000000000'
  assert.equal((await api.post(base + '/api/save', { headers, data: fixture })).status(), 200)
  await button('Log out')
  await $('form').waitFor()
  assert.equal((await api.get(base + '/api/admin')).status(), 401)
  await go('/en')
  assert(await $('a[href*="google.com/maps"]').count())
  assert(await $('a[href*="/p/TEST/"]').count())
  for (const selector of [
    'a[href*="google.com/maps"]',
    'a[href*="/p/TEST/"]',
    'a[href*="/fixture/"]',
    'a[href*="example.org/fixture"]',
    'footer a[href*="wa.me"]',
  ]) {
    const href = await $(selector).first().getAttribute('href')
    const seen = []
    await page.route(href, (r) => {
      seen.push(r.request().url())
      return r.fulfill({ status: 204 })
    })
    await click(selector)
    await expect.poll(() => seen.length).toBe(1)
    await page.unroute(href)
  }
  assert.equal(await $('a[href^="tel:"]').getAttribute('href'), 'tel:+10000000000')
  check(
    'Intercepted map, gallery, Instagram profile, social and WhatsApp contact links. Phone href verified',
  )
  await click('.caption')
  await expect($('.buy .btn')).toContainText('3.00')
  await click('.options button:nth-of-type(2)')
  await expect($('.buy .btn')).toContainText('4.25')
  await button('+')
  await click('.buy .btn')
  await expect($('.basket')).toContainText('8.50')
  await $('.basket input').fill('QA')
  await $('.basket textarea').fill('A & B')
  let sent
  await page.route('https://wa.me/**', (r) => {
    sent = new URL(r.request().url())
    return r.fulfill({ status: 204 })
  })
  await page.route(
    '**/api/catalog',
    async (r) => {
      const fresh = await (await r.fetch()).json()
      fresh.products[0].prices.M = 500
      await r.fulfill({ json: fresh })
    },
    { times: 1 },
  )
  await button('Send via WhatsApp')
  await expect($('.basket [role=status]')).toContainText('menu changed', { ignoreCase: true })
  await expect($('.basket')).toContainText('10.00')
  assert(!sent)
  await button('Send via WhatsApp')
  await expect($('.basket')).toContainText('8.50')
  assert(!sent)
  check('Changed prices require review before handoff')
  await button('Send via WhatsApp')
  await expect.poll(() => sent?.searchParams.get('text')).toContain('2 × 4.25 ₼ = 8.50 ₼')
  assert(sent.searchParams.get('text').includes('A & B'))
  assert(sent.searchParams.get('text').includes('ÖZ-CUP'))
  await click('.close')
  for (const lang of ['ru', 'az']) {
    await go('/' + lang)
    await click('.bag')
    sent = null
    await click('.basket button.btn')
    await expect
      .poll(() => sent?.searchParams.get('text'))
      .toContain(lang === 'ru' ? 'Капучино' : 'Kapuçino')
    await click('.close')
  }
  check(
    'Per-size prices, localized WhatsApp intercepted in three languages, business name, note and total',
  )
  check('Logout, manual Instagram, directions and intercepted WhatsApp URL')
  assert.deepEqual(log.issues, [])
} finally {
  writeFileSync('../qa/final/browser.json', JSON.stringify(log, null, 2))
  await browser.close()
  if (server?.exitCode === null && !server.killed) await stop()
  rmSync(dir, { recursive: true, force: true })
}
