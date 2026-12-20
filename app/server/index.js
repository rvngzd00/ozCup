import http from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { api, catalog, cookie } from './api.js'
import { demo, localFile } from './store.js'
import { head, json, sitemap } from './seo.js'
import { languages } from '../src/catalog.js'
const dev = process.argv.includes('--dev'),
  port = Number(process.env.PORT || (dev ? 5173 : 4173))
const host = demo || dev ? '127.0.0.1' : process.env.HOST || '127.0.0.1'
const local = 'http://127.0.0.1:' + port
const base = demo || dev || !process.env.SITE_URL ? local : new URL(process.env.SITE_URL).origin
if (!demo && !dev && !base.startsWith('https://')) throw Error('Provide HTTPS SITE_URL')
const vite = dev
  ? await (await import('vite')).createServer({ server: { middlewareMode: true }, appType: 'custom' })
  : null
const template = () => readFileSync(dev ? 'index.html' : 'dist/index.html', 'utf8')
const types = {
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  webmanifest: 'application/manifest+json',
  webp: 'image/webp',
  avif: 'image/avif',
  png: 'image/png',
  woff2: 'font/woff2',
  woff: 'font/woff',
  css: 'text/css',
  js: 'application/javascript',
  txt: 'text/plain',
}
http
  .createServer(async (req, res) => {
    try {
      const path = new URL(req.url, base).pathname
      const send = (type, value, status = 200) => {
        res.writeHead(status, { 'Content-Type': type })
        res.end(value)
      }
      const origin =
        base === local && req.headers.host === 'localhost:' + port ? 'http://localhost:' + port : base
      const admin = path === '/admin' || path === '/admin/'
      const index = !admin && !dev && !demo && process.env.PUBLISH === 'true'
      if (!index) res.setHeader('X-Robots-Tag', 'noindex, nofollow')
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: blob: data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; script-src 'self'" +
          (dev ? " 'unsafe-inline'; connect-src 'self' ws:" : ''),
      )
      if (path.startsWith('/api/')) return await api(req, res, path, origin)
      if (demo && /^\/uploads\/[a-f0-9-]+\.webp$/.test(path)) {
        try {
          return send('image/webp', localFile(path.slice(9)))
        } catch {
          return send('text/plain', '404', 404)
        }
      }
      if (path === '/robots.txt')
        return send(
          'text/plain',
          index
            ? 'User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ' + base + '/sitemap.xml'
            : 'User-agent: *\nDisallow: /',
        )
      if (path === '/sitemap.xml') return send('application/xml', sitemap(base))
      const choice = cookie(req, 'oz_lang'),
        lang = languages.includes(choice) ? choice : 'az'
      if (path === '/') {
        res.writeHead(302, { Location: '/' + lang, 'Cache-Control': 'private, no-store' })
        return res.end()
      }
      if (admin || /^\/(az|en|ru)\/?$/.test(path)) {
        res.setHeader('Cache-Control', 'private, no-store')
        const l = admin ? lang : path.slice(1, 3)
        let data = {}
        if (!admin) {
          try {
            data = await catalog()
          } catch {
            const message = {
              az: 'Menyu hazırda açılmır. Yenidən cəhd edin.',
              en: 'Menu unavailable. Try again.',
              ru: 'Меню недоступно. Попробуйте ещё раз.',
            }[l]
            res.setHeader('Retry-After', '60')
            return send(
              'text/html; charset=utf-8',
              `<!doctype html><html lang="${l}"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ÖZ-CUP</title><body style="background:#fffaf2;text-align:center;padding:20vh 4vw"><img style="width:180px" alt="ÖZ-CUP" src="/logo.png"><p><a style="color:#411e0d;font:18px sans-serif" href="/${l}">${message}</a></p></body></html>`,
              503,
            )
          }
        }
        const html = dev ? await vite.transformIndexHtml(path, template()) : template()
        const app = admin
          ? ''
          : (dev
              ? await vite.ssrLoadModule('/src/render.jsx')
              : await import('../.server/render.js')
            ).render(data, l)
        return send(
          'text/html; charset=utf-8',
          html
            .replace('lang="az"', 'lang="' + l + '"')
            .replace('<!--head-->', () =>
              admin
                ? '<title>ÖZ-CUP · Admin</title>'
                : head(data.site, l, base, index && !data.site.preview),
            )
            .replace('<!--data-->', () => json(data))
            .replace('<!--app-->', () => app),
        )
      }
      if (dev) return vite.middlewares(req, res)
      const type = types[path.split('.').pop()]
      if (type && /^\/(assets\/|media\/)?[\w.-]+$/.test(path) && existsSync('dist' + path)) {
        res.setHeader(
          'Cache-Control',
          path.startsWith('/assets/') ? 'public,max-age=31536000,immutable' : 'public,max-age=86400',
        )
        if (existsSync('dist' + path + '.br')) {
          res.setHeader('Vary', 'Accept-Encoding')
          if (req.headers['accept-encoding']?.includes('br')) {
            res.setHeader('Content-Encoding', 'br')
            return send(type, readFileSync('dist' + path + '.br'))
          }
        }
        return send(type, readFileSync('dist' + path))
      }
      send('text/plain', '404', 404)
    } catch (e) {
      console.error(e.message)
      res.writeHead(500)
      res.end('Error')
    }
  })
  .listen(port, host, () => console.log(demo ? 'Local SQLite demo' : 'Supabase', base))
