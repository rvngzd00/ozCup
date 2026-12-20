import { languages, groupsFor, entries } from '../src/catalog.js'
function https(str, instagram = false) {
  try {
    const u = new URL(str)
    return (
      u.protocol === 'https:' &&
      (!instagram || ['www.instagram.com', 'instagram.com'].includes(u.hostname))
    )
  } catch {
    return false
  }
}
const photo = (v) => typeof v === 'string' && (/^\/(media|uploads)\/[\w-]+\.webp$/.test(v) || https(v))
const strings = (obj, keys) => keys.every((k) => typeof obj[k] === 'string' && obj[k].length < 4000)
export function valid({ site: s, products: ps }) {
  try {
    const groups = groupsFor(s)
    return (
      groups.length > 0 &&
      groups.length <= 50 &&
      new Set(groups.map((c) => c.id)).size === groups.length &&
      groups.every(
        (c) =>
          /^[\w-]+$/.test(c.id) &&
          languages.every((l) => typeof c[l] === 'string' && c[l].trim() && c[l].length <= 60),
      ) &&
      strings(s, ['whatsapp', 'phone', 'instagram', 'social']) &&
      typeof s.preview === 'boolean' &&
      (!s.social || https(s.social)) &&
      (!s.instagram || https(s.instagram, true)) &&
      (!s.phone || /^\+?[\d ()-]{7,24}$/.test(s.phone)) &&
      (!s.whatsapp || /^[1-9]\d{7,14}$/.test(s.whatsapp)) &&
      s.interiors.length <= 4 &&
      s.interiors.every(photo) &&
      s.posts.every((p) => photo(p.image) && https(p.url, true)) &&
      languages.every(
        (l) =>
          strings(s[l], [
            'headline',
            'accent',
            'aboutTitle',
            'about',
            'address',
            'hours',
            'title',
            'summary',
          ]) &&
          ['moment', 'design', 'brew'].every(
            (k) =>
              s[l][k] == null ||
              (typeof s[l][k] === 'string' && s[l][k].length <= (k === 'moment' ? 24 : 3900)),
          ) &&
          s[l].headline.length <= 24 &&
          s[l].accent.length <= 24 &&
          ['headline', 'accent', 'title'].every((k) => s[l][k].trim()),
      ) &&
      new Set(ps.map((p) => p.id)).size === ps.length &&
      ps.every(
        (p) =>
          /^[\w-]+$/.test(p.id) &&
          groups.some((c) => c.id === p.category) &&
          photo(p.image) &&
          (!p.stage || photo(p.stage)) &&
          ['featured', 'enabled', 'available'].every((k) => typeof p[k] === 'boolean') &&
          languages.every(
            (l) => strings(p[l], ['name', 'description', 'ingredients']) && p[l].name.trim(),
          ) &&
          (p.calories === '' || (Number.isInteger(p.calories) && p.calories >= 0)) &&
          (s.preview || !p.enabled || Object.values(p.prices).every((n) => n != null)) &&
          entries(p).length &&
          entries(p).length === Object.keys(p.prices).length &&
          Object.values(p.prices).every(
            (n) => n === null || (Number.isSafeInteger(n) && n >= 0 && n <= 10000000),
          ),
      )
    )
  } catch {
    return false
  }
}
