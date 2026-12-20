import test from 'node:test'
import assert from 'node:assert/strict'
test('Instagram API adapter handles video previews, cache, failure and retry', async (t) => {
  Object.assign(process.env, {
    IG_TOKEN: 'test-token',
    IG_USER_ID: 'test-account',
    IG_VERSION: 'test-version',
  })
  const mock = t.mock.method(globalThis, 'fetch', async (url, params) => {
    assert.equal(params.headers.Authorization, 'Bearer test-token')
    assert(url.startsWith('https://graph.instagram.com/test-version/test-account/media?'))
    return {
      ok: true,
      json: async () => ({
        data: [
          {
            media_type: 'VIDEO',
            thumbnail_url: 'https://example.org/still',
            permalink: 'https://www.instagram.com/p/TEST/',
          },
        ],
      }),
    }
  })
  const { feed } = await import('../server/instagram.js')
  const manual = [{ image: 'manual' }]
  assert.deepEqual(feed(manual), manual)
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(feed(manual)[0].image, 'https://example.org/still')
  assert.equal(mock.mock.callCount(), 1)
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  mock.mock.mockImplementation(async () => ({ ok: false }))
  now += 40000000
  assert.deepEqual(feed(manual), manual)
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(feed(manual), manual)
  assert.equal(mock.mock.callCount(), 2)
  now += 61000
  feed(manual)
  assert.equal(mock.mock.callCount(), 3)
})
