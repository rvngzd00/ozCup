import { languages } from '../src/catalog.js'
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
export const json = (d) => JSON.stringify(d).replaceAll('<', '\\u003c')
export function head(site, l, base, index) {
  const s = site[l],
    url = base + '/' + l
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CafeOrCoffeeShop',
    name: 'ÖZ-CUP',
    url,
    logo: base + '/logo.png',
    areaServed: 'Baku, Azerbaijan',
    ...(s.address && { address: s.address }),
    ...(site.phone && { telephone: site.phone }),
    ...(site.instagram && { sameAs: [site.instagram] }),
  }
  return (
    '<title>' +
    escape(s.title) +
    '</title><meta name="description" content="' +
    escape(s.summary) +
    '"><meta name="robots" content="' +
    (index ? 'index,follow' : 'noindex,nofollow') +
    '"><link rel="canonical" href="' +
    url +
    '">' +
    [...languages, 'x-default']
      .map(
        (code) =>
          '<link rel="alternate" hreflang="' +
          code +
          '" href="' +
          base +
          '/' +
          (code === 'x-default' ? 'az' : code) +
          '">',
      )
      .join('') +
    Object.entries({
      title: s.title,
      description: s.summary,
      url,
      type: 'website',
      image: base + '/media/cappuccino.webp',
      locale: { az: 'az_AZ', en: 'en_US', ru: 'ru_RU' }[l],
    })
      .map(([k, v]) => '<meta property="og:' + k + '" content="' + escape(v) + '">')
      .join('') +
    '<script type="application/ld+json">' +
    json(schema) +
    '</script>'
  )
}
export const sitemap = (base) =>
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  languages.map((l) => '<url><loc>' + base + '/' + l + '</loc></url>').join('') +
  '</urlset>'
