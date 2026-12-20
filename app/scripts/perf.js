import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome' })
const log = {
  chrome: browser.version(),
  viewport: '390x844',
  connection: '4 Mbps down / 1 Mbps up, 70 ms latency',
  cpu: '4x slowdown',
  runs: [],
}
try {
  for (let i = 0; i < 3; i++) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      deviceScaleFactor: 2,
    })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 70,
      downloadThroughput: 500000,
      uploadThroughput: 125000,
    })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await page.addInitScript(() => {
      window.stats = { cls: 0, events: [] }
      new PerformanceObserver((e) => {
        for (const entry of e.getEntries()) if (entry.interactionId) stats.events.push(entry.duration)
      }).observe({ type: 'event', buffered: true, durationThreshold: 16 })
      new PerformanceObserver((e) => {
        for (let item of e.getEntries()) if (!item.hadRecentInput) stats.cls += item.value
      }).observe({ type: 'layout-shift', buffered: true })
      new PerformanceObserver((e) => {
        for (let item of e.getEntries()) {
          stats.lcp = item.startTime
          stats.element = item.element?.tagName
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true })
    })
    await page.goto('http://127.0.0.1:4173/az', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1000)
    await page.locator('.caption').click()
    await page.locator('.options button').last().click()
    await page.locator('.buy .btn').click()
    await page.locator('.close').click()
    await page.waitForTimeout(500)
    const stats = await page.evaluate(() => ({
      ...window.stats,
      fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime,
      bytes: performance
        .getEntriesByType('resource')
        .reduce(
          (s, r) => s + r.transferSize,
          performance.getEntriesByType('navigation')[0].transferSize,
        ),
    }))
    console.log(stats)
    log.runs.push(stats)
    await page.close()
  }
  writeFileSync('../qa/performance.json', JSON.stringify(log, null, 2))
} finally {
  await browser.close()
}
