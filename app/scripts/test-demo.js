import { chromium, expect } from '@playwright/test'
import { languages } from '../src/catalog.js'
import words from '../src/words.js'

const port = Number(process.env.DEMO_PORT || 4174)
const baseURL = 'http://127.0.0.1:' + port
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ baseURL })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('request', (req) => {
    if (!req.url().startsWith(baseURL + '/') || req.url().includes('/api/')) errors.push(req.url())
  })
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url())
  })
  for (const route of ['/admin', '/api/catalog', '/.local/password', '/server/seed.js']) {
    expect((await page.request.get(route)).status()).toBe(404)
  }
  for (const lang of languages) {
    const html = await (await page.request.get('/' + lang)).text()
    expect(html).toContain('<html lang="' + lang + '">')
    expect(html).toContain('noindex,nofollow')
    expect(html).toContain('<h1')
  }
  await page.goto('/')
  const $ = (selector) => page.locator(selector)
  await expect($('html')).toHaveAttribute('lang', 'az')
  await expect($('.scene.active canvas')).toBeVisible()
  await $('.slider button').last().click()
  await expect($('.hero')).toHaveAttribute('data-cup-left', 'true')
  await $('.caption').click()
  await $('.options button').last().click()
  await $('.buy .btn').click()
  await expect($('.basket')).toContainText(words.az.offline)
  await $('.close').click()
  for (const [lang, width] of [
    ['ru', 320],
    ['en', 768],
    ['az', 1440],
  ]) {
    await page.setViewportSize({ width, height: 900 })
    await $('.languages select').selectOption(lang)
    await expect($('html')).toHaveAttribute('lang', lang)
    await page.goto('/')
    await expect($('html')).toHaveAttribute('lang', lang)
    await expect($('.bag b')).toHaveText('1')
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.images].map((img) => {
          img.loading = 'eager'
          return img.decode()
        }),
      )
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.screenshot({ path: '../qa/demo/' + lang + '.jpg' })
    await $('.bag').click()
    await expect($('.basket')).toContainText(words[lang].offline)
    await $('.close').click()
    await $('.actions a').click()
    await $('.tabs button').last().click()
    await $('.product').first().click()
    await expect($('.close')).toBeVisible()
    await $('.close').click()
    console.log(lang, width, 'HTML, gallery, basket, menu and offline checkout passed')
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
