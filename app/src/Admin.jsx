import React, { useEffect, useState } from 'react'
import { languages, groupsFor, product, sizes, entries, money } from './catalog'
import words from './words'
import adminWords from './adminWords'
import './admin.css'

async function request(path, data) {
  const r = await fetch(
    '/api/' + path,
    data === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'X-Oz': '1' },
          body: data instanceof File ? data : JSON.stringify(data),
        },
  )
  if (!r.ok) throw r.status
  return r.json()
}
export default function Admin({ lang }) {
  const [locale, language] = useState(lang),
    [session, auth] = useState({}),
    [record, load] = useState(null),
    [tab, show] = useState('menu'),
    [index, pick] = useState(-1),
    [editLang, choose] = useState(lang),
    [notice, note] = useState(''),
    [dirty, change] = useState(false),
    [busy, lock] = useState(false),
    [library, media] = useState([])
  const t = { ...words[locale], ...adminWords[locale] }
  const data = record?.data,
    site = data?.site,
    products = data?.products,
    p = products?.[index]
  async function run(fn) {
    if (busy) return
    lock(true)
    note('')
    try {
      await fn()
    } catch (status) {
      note(
        status === 429
          ? t.wait
          : status === 401 && record
            ? t.error
            : status === 409
              ? t.conflict
              : t.fail,
      )
    } finally {
      lock(false)
    }
  }
  async function start() {
    const status = await request('session')
    auth(status)
    if (status.active) {
      const row = await request('admin')
      const s = row.data.site
      s.groups = groupsFor(s)
      for (const l of languages) for (const k of ['moment', 'design', 'brew']) s[l][k] ??= words[l][k]
      load(row)
    }
  }
  useEffect(() => {
    run(start)
  }, [])
  useEffect(() => {
    const warn = (e) => {
      if (dirty) e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function touch() {
    load({ ...record })
    change(true)
    note('')
  }
  function assign(obj, key, v) {
    obj[key] = v
    touch()
  }
  function missing(item) {
    return [
      entries(item).some((s) => item.prices[s] == null) && t.prices,
      item.calories === '' && t.kcal,
      ...['description', 'ingredients']
        .filter((k) => languages.some((l) => !item[l][k].trim()))
        .map((k) => t[k]),
    ]
      .filter(Boolean)
      .join(', ')
  }
  async function save() {
    if (site.groups.some((c) => languages.some((l) => !c[l].trim()))) return note(t.languages)
    if (!site.preview && products.some((p) => p.enabled && Object.values(p.prices).includes(null)))
      return note(t.priced)
    if (products.some((item) => !item.image)) return note(t.image)
    if (products.some((item) => languages.some((l) => !item[l].name.trim()))) return note(t.languages)
    const { revision } = await request('save', record)
    load({ data, revision })
    note(t.saved)
    change(false)
  }
  function field(obj, key, type = 'text', label = t[key]) {
    const Tag = type === 'area' ? 'textarea' : 'input'
    return (
      <label key={key}>
        {label}
        <Tag
          type={type}
          maxLength={
            ['headline', 'accent', 'moment'].includes(key) ? 24 : languages.includes(key) ? 60 : 3900
          }
          value={obj[key]}
          onChange={(e) =>
            assign(
              obj,
              key,
              type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value,
            )
          }
        />
      </label>
    )
  }
  function check(obj, k) {
    return (
      <label className="check" key={k}>
        <input type="checkbox" checked={obj[k]} onChange={(e) => assign(obj, k, e.target.checked)} />
        {t[k]}
      </label>
    )
  }
  function upload(done) {
    return (
      <label>
        {t.upload} · {t.limit}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif"
          onChange={(e) => {
            const file = e.target.files[0]
            e.target.value = ''
            if (!file) return
            if (file.size > 8388608) return note(t.limit)
            run(async () => {
              done((await request('upload', file)).url)
              touch()
            })
          }}
        />
      </label>
    )
  }
  function photo(obj, key) {
    return (
      <div>
        <b>{t[key]}</b>
        {obj[key] && <img src={obj[key]} alt={t[key]} />}
        {upload((url) => (obj[key] = url))}
        {key === 'stage' && obj[key] && <button onClick={() => assign(obj, key, '')}>{t.remove}</button>}
      </div>
    )
  }
  function translations(obj, keys) {
    return (
      <div>
        <div className="toolbar">
          {languages.map((l) => (
            <button key={l} aria-pressed={editLang === l} onClick={() => choose(l)}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        {keys.map((k) =>
          field(
            obj[editLang],
            k,
            ['description', 'about', 'summary', 'ingredients', 'hours', 'design', 'brew'].includes(k)
              ? 'area'
              : 'text',
          ),
        )}
      </div>
    )
  }
  function remove(array, i) {
    if (confirm(t.confirm)) {
      array.splice(i, 1)
      touch()
      return true
    }
  }
  function move(i, d) {
    const [row] = products.splice(i, 1)
    products.splice(i + d, 0, row)
    touch()
  }
  function panel() {
    if (tab === 'groups')
      return (
        <>
          <h2>{t.groups}</h2>
          {site.groups.map((c, i) => (
            <div key={c.id} className="groupRow">
              {languages.map((l) => field(c, l, 'text', l.toUpperCase()))}
              <div className="toolbar">
                {[-1, 1].map((d) => (
                  <button
                    key={d}
                    disabled={!site.groups[i + d]}
                    aria-label={d < 0 ? t.prev : t.next}
                    onClick={() => {
                      site.groups.splice(i, 1)
                      site.groups.splice(i + d, 0, c)
                      touch()
                    }}
                  >
                    {d < 0 ? '↑' : '↓'}
                  </button>
                ))}
                <button
                  disabled={site.groups.length === 1}
                  onClick={() =>
                    products.some((p) => p.category === c.id) ? note(t.assign) : remove(site.groups, i)
                  }
                >
                  {t.remove}
                </button>
              </div>
            </div>
          ))}
          <button
            disabled={site.groups.length >= 50}
            onClick={() => {
              site.groups.push({ id: crypto.randomUUID(), az: '', ru: '', en: '' })
              touch()
            }}
          >
            + {t.newGroup}
          </button>
        </>
      )
    if (tab === 'media')
      return (
        <div className="library">
          {!library.length && !busy && <p>{t.noImages}</p>}
          {library.map((url) => (
            <div key={url}>
              <img src={url} alt={t.image} />
              <button
                onClick={() => {
                  const file = url.split('/').pop()
                  if (JSON.stringify(record).includes(file) || dirty)
                    return note(dirty ? t.pending : t.used)
                  if (confirm(t.confirm))
                    run(async () => {
                      await request('delete', { file })
                      media(await request('media'))
                    })
                }}
              >
                {t.remove}
              </button>
            </div>
          ))}
        </div>
      )
    if (tab === 'content')
      return (
        <>
          <h2>{t.content}</h2>
          {translations(site, [
            'headline',
            'accent',
            'moment',
            'design',
            'brew',
            'aboutTitle',
            'about',
            'address',
            'hours',
            'title',
            'summary',
          ])}
          <h2>{t.interior}</h2>
          <div className="library">
            {site.interiors.map((url, i) => (
              <div key={url}>
                <img src={url} alt={t.interior} />
                <button onClick={() => remove(site.interiors, i)}>{t.remove}</button>
              </div>
            ))}
          </div>
          {site.interiors.length < 4 && upload((url) => site.interiors.push(url))}
        </>
      )
    if (tab === 'contact')
      return (
        <>
          <h2>{t.contact}</h2>
          {field(site, 'whatsapp', 'tel', 'WhatsApp · ' + t.digits)}
          {field(site, 'phone')}
          {field(site, 'instagram', 'url', 'Instagram')}
          {field(site, 'social', 'url')}
          <h2>Instagram</h2>
          {site.posts.map((post, i) => (
            <div key={i}>
              {field(post, 'image', 'url', t.photoUrl)}
              {field(post, 'url', 'url')}
              {post.image && <img alt="Instagram" src={post.image} />}
              {upload((url) => (post.image = url))}
              <button onClick={() => remove(site.posts, i)}>{t.remove}</button>
            </div>
          ))}
          <button
            onClick={() => {
              site.posts.push({ image: '', url: '' })
              touch()
            }}
          >
            + {t.addPost}
          </button>
        </>
      )
    if (!p)
      return (
        <>
          <div className="toolbar">
            <button
              className="primary"
              onClick={() => {
                products.unshift({
                  ...product(crypto.randomUUID(), '/media/cap.webp', site.groups[0].id),
                  enabled: false,
                })
                pick(0)
                touch()
              }}
            >
              + {t.addNew}
            </button>
            {check(site, 'preview')}
          </div>
          {products.map((item, i) => (
            <div key={item.id} className="adminrow">
              <button
                className="name"
                onClick={() => {
                  pick(i)
                  window.scrollTo(0, 0)
                }}
              >
                <img src={item.image} alt="" />
                <span>
                  {item[locale].name || t.product}
                  {item.featured ? ' ★' : ''}
                  <small>
                    {!item.enabled || site.preview ? t.draft + ' · ' : ''}
                    {!item.available
                      ? t.unavailable
                      : entries(item)
                          .map((k) => k + ' ' + money(item.prices[k]))
                          .join(' · ')}
                  </small>
                  {missing(item) && (
                    <small className="attention">
                      {t.needs} · {missing(item)}
                    </small>
                  )}
                </span>
              </button>
              <button aria-label={t.prev} disabled={!i} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button
                aria-label={t.next}
                disabled={i === products.length - 1}
                onClick={() => move(i, 1)}
              >
                ↓
              </button>
            </div>
          ))}
        </>
      )
    return (
      <>
        <button onClick={() => pick(-1)}>← {t.menu}</button>
        <h2>{p[locale].name || t.product}</h2>
        <div className="toolbar">{['enabled', 'available', 'featured'].map((k) => check(p, k))}</div>
        <label>
          {t.category}
          <select value={p.category} onChange={(e) => assign(p, 'category', e.target.value)}>
            {site.groups.map((c) => (
              <option key={c.id} value={c.id}>
                {c[locale]}
              </option>
            ))}
          </select>
        </label>
        <h3>{t.prices}</h3>
        <div className="prices">
          {sizes.map((s) => (
            <div key={s}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={Object.hasOwn(p.prices, s)}
                  disabled={entries(p).length === 1 && entries(p)[0] === s}
                  onChange={(e) => {
                    if (e.target.checked) p.prices[s] = null
                    else delete p.prices[s]
                    touch()
                  }}
                />
                {s}
              </label>
              {Object.hasOwn(p.prices, s) && (
                <input
                  key={p.id}
                  aria-label={s + ' AZN'}
                  placeholder="—"
                  type="number"
                  step=".01"
                  min="0"
                  defaultValue={p.prices[s] == null ? '' : p.prices[s] / 100}
                  onChange={(e) =>
                    assign(p.prices, s, e.target.value === '' ? null : Math.round(e.target.value * 100))
                  }
                />
              )}
            </div>
          ))}
        </div>
        {translations(p, ['name', 'description', 'ingredients'])}
        {field(p, 'calories', 'number', t.kcal)}
        <div className="photos">
          {photo(p, 'image')}
          {photo(p, 'stage')}
        </div>
        <button
          onClick={() => {
            if (remove(products, index)) pick(-1)
          }}
        >
          {t.remove} · {t.product}
        </button>
      </>
    )
  }
  return (
    <main className="admin" lang={locale}>
      <h1 className="visually-hidden">ÖZ-CUP · {record ? t[tab] : t.login}</h1>
      <div className="toolbar">
        <a href={'/' + locale}>
          <img className="logo" src="/logo.png" alt="ÖZ-CUP" />
        </a>
        {session.demo && <small>{t.demo}</small>}
        <select
          aria-label={t.language}
          value={locale}
          onChange={(e) => {
            document.documentElement.lang = e.target.value
            document.cookie = 'oz_lang=' + e.target.value + '; Path=/; Max-Age=31536000; SameSite=Lax'
            language(e.target.value)
            choose(e.target.value)
          }}
        >
          {languages.map((l) => (
            <option key={l} value={l}>
              {l.toUpperCase()}
            </option>
          ))}
        </select>
        {record && (
          <button
            onClick={() =>
              run(async () => {
                await request('logout', {})
                change(false)
                load(null)
                pick(-1)
                show('menu')
                media([])
              })
            }
          >
            {t.logout}
          </button>
        )}
      </div>
      {busy && !record ? (
        <p role="status">{t.loading}</p>
      ) : !record ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const values = Object.fromEntries(new FormData(e.target))
            run(async () => {
              await request('login', values)
              await start()
            })
          }}
        >
          <h2>{t.login}</h2>
          <label>
            {session.demo ? 'ID' : t.email}
            <input
              key={String(session.demo)}
              name="email"
              autoComplete="username"
              required
              defaultValue={session.demo ? 'admin' : ''}
            />
          </label>
          <label>
            {t.password}
            <input type="password" autoComplete="current-password" name="password" required />
          </label>
          <button disabled={busy} className="primary">
            {t.login}
          </button>
          <p role="status">{notice}</p>
        </form>
      ) : (
        <>
          <div className="toolbar">
            {['menu', 'groups', 'content', 'contact', 'media'].map((k) => (
              <button
                key={k}
                disabled={busy}
                aria-pressed={tab === k}
                onClick={() => {
                  show(k)
                  pick(-1)
                  if (k === 'media') run(async () => media(await request('media')))
                }}
              >
                {t[k]}
              </button>
            ))}
          </div>
          {!site.whatsapp && <p>{t.missing}</p>}
          <fieldset disabled={busy}>{panel()}</fieldset>
          <div className="savebar">
            <span role="status">{busy ? '…' : notice || (dirty ? t.pending : '')}</span>
            <button className="primary" disabled={!dirty || busy} onClick={() => run(save)}>
              {t.save}
            </button>
          </div>
        </>
      )}
    </main>
  )
}
