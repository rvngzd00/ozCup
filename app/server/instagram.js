const { IG_TOKEN, IG_USER_ID, IG_VERSION } = process.env
let cached = [],
  expires = 0,
  validUntil = 0,
  refresh
async function fetchMedia() {
  try {
    const fields = 'media_type,media_url,thumbnail_url,permalink'
    const r = await fetch(
      'https://graph.instagram.com/' +
        IG_VERSION +
        '/' +
        IG_USER_ID +
        '/media?fields=' +
        fields +
        '&limit=4',
      { signal: AbortSignal.timeout(4500), headers: { Authorization: 'Bearer ' + IG_TOKEN } },
    )
    if (!r.ok) throw Error()
    const rows = (await r.json()).data
    cached = rows
      .map((p) => ({
        image: p.media_type === 'VIDEO' ? p.thumbnail_url : p.media_url,
        url: p.permalink,
      }))
      .filter((p) => p.image?.startsWith('https://') && p.url?.startsWith('https://www.instagram.com/'))
    expires = Date.now() + 900000
    validUntil = expires + 3600000
  } catch {
    console.warn('Instagram unavailable. Check token, permissions and API version.')
    expires = Date.now() + 60000
  } finally {
    refresh = null
  }
}
export function feed(manual) {
  if (IG_TOKEN && IG_USER_ID && IG_VERSION && Date.now() > expires && !refresh) refresh = fetchMedia()
  return cached.length && Date.now() < validUntil ? cached : manual
}
