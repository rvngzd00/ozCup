import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { render } from '../.server-demo/render.js'
import seed from '../server/seed.js'
import { head, json } from '../server/seo.js'
import { languages } from '../src/catalog.js'

// Only the checked-in sample catalog belongs in the standalone client demo.
const data = {
  site: { ...seed.site, preview: true, whatsapp: '' },
  products: seed.products.filter((p) => p.enabled),
  posts: seed.site.posts,
}
const base = process.env.VERCEL_URL ? new URL('https://' + process.env.VERCEL_URL).origin : ''
const out = 'dist-demo'
const template = readFileSync(out + '/index.html', 'utf8')
for (const lang of languages) {
  const html = template
    .replace('lang="az"', 'lang="' + lang + '"')
    .replace('<!--head-->', () => head(data.site, lang, base, false))
    .replace('<!--data-->', () => json(data))
    .replace('<!--app-->', () => render(data, lang))
  mkdirSync(out + '/' + lang, { recursive: true })
  writeFileSync(out + '/' + lang + '/index.html', html)
  if (lang === 'az') writeFileSync(out + '/index.html', html)
}
writeFileSync(out + '/robots.txt', 'User-agent: *\nDisallow: /\n')
