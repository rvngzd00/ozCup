import { randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdirSync, writeFileSync, readFileSync, existsSync, unlinkSync, readdirSync } from 'node:fs'
import seed from './seed.js'
const { SUPABASE_URL: base, SUPABASE_PUBLISHABLE_KEY: key } = process.env
export const demo = !base && !key
const folder = process.env.OZ_DATA || '.local'
let db, password
if (demo) {
  const { DatabaseSync } = await import('node:sqlite')
  mkdirSync(folder + '/images', { recursive: true, mode: 0o700 })
  const file = folder + '/password'
  if (!existsSync(file)) writeFileSync(file, randomBytes(18).toString('base64url'), { mode: 0o600 })
  password = readFileSync(file, 'utf8').trim()
  db = new DatabaseSync(folder + '/demo.sqlite')
  db.exec('create table if not exists catalog (id integer primary key, revision integer, data text)')
  db.prepare('insert or ignore into catalog values (1,1,?)').run(JSON.stringify(seed))
} else if (!key || !base?.startsWith('https://')) throw Error('Missing Supabase configuration')

async function remote(path, token, method = 'GET', body) {
  const res = await fetch(base + path, {
    method,
    signal: AbortSignal.timeout(9000),
    headers: {
      apikey: key,
      ...(token && { Authorization: 'Bearer ' + token }),
      'Content-Type': Buffer.isBuffer(body) ? 'image/webp' : 'application/json',
    },
    body: Buffer.isBuffer(body) ? body : JSON.stringify(body),
  })
  if (!res.ok) throw Error('Supabase ' + res.status)
  const text = await res.text()
  return text && JSON.parse(text)
}
export async function login(email, pass) {
  if (demo) {
    const a = Buffer.from(password),
      b = Buffer.from(pass)
    if (email === 'admin' && a.length && a.length === b.length && timingSafeEqual(a, b))
      return { token: 'demo', ttl: 3600 }
  } else {
    const result = await remote('/auth/v1/token?grant_type=password', null, 'POST', {
      email,
      password: pass,
    })
    if (result.user.app_metadata?.oz_admin === true)
      return { token: result.access_token, ttl: Math.min(3600, result.expires_in) }
  }
  throw Error('Unauthorized')
}
export async function logout(token) {
  if (!demo) await remote('/auth/v1/logout?scope=local', token, 'POST')
}
export async function read(token) {
  if (demo) {
    const row = db.prepare('select * from catalog where id=1').get()
    return { revision: row.revision, data: JSON.parse(row.data) }
  }
  if (!token) return remote('/rest/v1/rpc/storefront', null, 'POST', {})
  const [row] = await remote('/rest/v1/catalog?id=eq.1&select=revision,data', token)
  if (!row) throw Error('Access denied')
  return row
}
export async function save(token, revision, data) {
  if (demo)
    return db
      .prepare('update catalog set data=?, revision=revision+1 where revision=?')
      .run(JSON.stringify(data), revision).changes
  return remote('/rest/v1/rpc/save_catalog', token, 'POST', { expected: revision, payload: data })
}
const bucket = '/storage/v1/object/oz-media'
export async function upload(token, file, bytes) {
  if (demo) writeFileSync(folder + '/images/' + file, bytes, { flag: 'wx' })
  else await remote(bucket + '/' + file, token, 'POST', bytes)
  return demo ? '/uploads/' + file : base + '/storage/v1/object/public/oz-media/' + file
}
export const localFile = (file) => readFileSync(folder + '/images/' + file)
export async function media(token) {
  if (demo) return readdirSync(folder + '/images').map((f) => '/uploads/' + f)
  const rows = await remote('/storage/v1/object/list/oz-media', token, 'POST', {
    prefix: '',
    limit: 1000,
  })
  return rows.map((f) => base + '/storage/v1/object/public/oz-media/' + f.name)
}
export async function remove(token, file) {
  if (demo) unlinkSync(folder + '/images/' + file)
  else await remote(bucket, token, 'DELETE', { prefixes: [file] })
}
