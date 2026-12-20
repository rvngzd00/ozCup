import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import * as store from './store.js'
import { valid } from './validate.js'
import { feed } from './instagram.js'

const sessions = new Map(),
  attempts = new Map()
setInterval(() => {
  for (const map of [sessions, attempts])
    for (const [id, s] of map) if (s.until < Date.now()) map.delete(id)
}, 60000).unref()
export async function catalog() {
  const { data } = await store.read()
  return {
    site: data.site,
    products: data.products.filter((p) => p.enabled),
    posts: feed(data.site.posts),
  }
}
export const cookie = (req, name) =>
  req.headers.cookie
    ?.split('; ')
    .find((s) => s.startsWith(name + '='))
    ?.split('=')[1]
async function body(req, raw = false) {
  const parts = []
  let n = 0
  for await (const part of req) {
    n += part.length
    if (n > (raw ? 8388608 : 1048576)) throw Error('Too large')
    parts.push(part)
  }
  const b = Buffer.concat(parts)
  return raw ? b : JSON.parse(b.toString())
}
export async function api(req, res, path, origin) {
  const send = (status, value = {}) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(value))
  }
  const post = req.method === 'POST'
  if (post && (req.headers.origin !== origin || req.headers['x-oz'] !== '1')) return send(403)
  if (!post && req.method !== 'GET') return send(405)
  if (path === '/api/catalog') return send(200, await catalog())
  const sid = cookie(req, 'oz_session'),
    session = sessions.get(sid)
  const setCookie = (id, ttl) =>
    res.setHeader(
      'Set-Cookie',
      'oz_session=' +
        id +
        '; Path=/; Max-Age=' +
        ttl +
        '; HttpOnly; SameSite=Strict' +
        (origin.startsWith('https:') ? '; Secure' : ''),
    )
  if (post && path === '/api/login') {
    const ip = req.socket.remoteAddress,
      now = Date.now()
    const rate = attempts.get(ip)
    if (rate && rate.until > now && rate.count >= 8) return send(429)
    attempts.set(
      ip,
      rate && rate.until > now ? { ...rate, count: rate.count + 1 } : { count: 1, until: now + 300000 },
    )
    try {
      const { email, password } = await body(req)
      const { token, ttl } = await store.login(email, password)
      const id = randomUUID()
      sessions.delete(sid)
      sessions.set(id, { token, until: now + ttl * 1000 })
      setCookie(id, ttl)
      attempts.delete(ip)
      return send(200, { ok: true })
    } catch {
      return send(401)
    }
  }
  if (path === '/api/session')
    return send(200, { demo: store.demo, active: !!session && session.until > Date.now() })
  if (!session || session.until <= Date.now()) return send(401)
  const token = session.token
  if (post && path === '/api/logout') {
    sessions.delete(sid)
    setCookie('', 0)
    try {
      await store.logout(token)
    } catch {}
    return send(200)
  }
  if (!post && path === '/api/admin') return send(200, await store.read(token))
  if (!post && path === '/api/media') return send(200, await store.media(token))
  if (post && path === '/api/delete') {
    const { file } = await body(req)
    if (!/^[a-f0-9-]{36}\.webp$/.test(file)) return send(400)
    if (JSON.stringify((await store.read(token)).data).includes(file)) return send(409)
    await store.remove(token, file)
    return send(200)
  }
  if (post && path === '/api/upload') {
    let bytes
    try {
      const img = sharp(await body(req, true), { limitInputPixels: 24000000, failOn: 'warning' })
      const info = await img.metadata()
      if (!['jpeg', 'webp', 'png', 'avif', 'heif'].includes(info.format)) return send(415)
      bytes = await img
        .rotate()
        .resize(2000, 2000, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer()
    } catch {
      return send(400)
    }
    return send(200, { url: await store.upload(token, randomUUID() + '.webp', bytes) })
  }
  if (post && path === '/api/save') {
    const { revision, data } = await body(req)
    if (!valid(data)) return send(422)
    if (!(await store.save(token, revision, data))) return send(409)
    return send(200, { revision: revision + 1 })
  }
  send(404)
}
