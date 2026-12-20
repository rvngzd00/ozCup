import React, { useLayoutEffect, useRef, useState } from 'react'
import { Plus, Minus, X, Trash2, ArrowUpRight, ShoppingBag } from 'lucide-react'
import { entries, lines, total, whatsapp, money } from './catalog'
export function Dialog({ children, t, close, title, drawer }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const node = ref.current
    const trigger = document.activeElement
    node.showModal()
    return () => {
      node.close()
      trigger?.focus({ preventScroll: true })
    }
  }, [])
  useLayoutEffect(() => {
    ref.current.scrollTop = 0
    ref.current.querySelector('.close').focus({ preventScroll: true })
  }, [title])
  return (
    <dialog
      className={drawer ? 'drawer' : ''}
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <button className="round close" aria-label={t.close} onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
function Quantity({ value, set }) {
  return (
    <div className="qty">
      <button disabled={value <= 1} onClick={() => set(value - 1)} aria-label="−">
        <Minus />
      </button>
      {value}
      <button disabled={value >= 99} onClick={() => set(value + 1)} aria-label="+">
        <Plus />
      </button>
    </div>
  )
}
export function Detail({ p, lang, t, add, preview }) {
  const [size, choose] = useState(entries(p)[0]),
    [qty, set] = useState(1),
    copy = p[lang]
  const price = p.prices[size]
  const builtIn = ['cap', 'ice', 'shot'].includes(p.id) && p.image === '/media/' + p.id + '.webp'
  return (
    <>
      <img
        className="detail"
        src={
          builtIn && p.stage?.startsWith('/media/') ? p.stage.replace('.webp', '-mobile.webp') : p.image
        }
        alt={copy.name}
      />
      <div className="pad">
        {preview && <small className="sample">{t.concept}</small>}
        <h2>{copy.name}</h2>
        <p>{copy.description}</p>
        {copy.ingredients && (
          <p>
            {t.ingredients} · {copy.ingredients}
          </p>
        )}
        {p.calories !== '' && (
          <p>
            {p.calories} {t.kcal}
          </p>
        )}
        <div className="options">
          {t.size}
          {entries(p).map((s) => (
            <button key={s} onClick={() => choose(s)} aria-pressed={s === size}>
              {s} {money(p.prices[s])}
            </button>
          ))}
        </div>
        <div className="buy">
          <Quantity value={qty} set={set} />
          <button className="btn" disabled={!p.available} onClick={() => add({ id: p.id, qty, size })}>
            {!p.available ? t.unavailable : t.add} {price != null && money(qty * price)}
          </button>
        </div>
      </div>
    </>
  )
}
export function Cart({ data, lang, t, cart, update, close }) {
  const [busy, setBusy] = useState(false),
    [name, setName] = useState(''),
    [notes, setNotes] = useState(''),
    [status, setStatus] = useState('')
  const items = lines(cart, data.products),
    url = !data.site.preview && whatsapp(data.site.whatsapp, items, lang, t, name, notes)
  const pending = useRef()
  useLayoutEffect(() => () => pending.current?.abort(), [])
  async function send() {
    if (busy) return
    pending.current = new AbortController()
    setBusy(true)
    setStatus(t.check)
    try {
      const response = await fetch('/api/catalog', { cache: 'no-store', signal: pending.current.signal })
      if (!response.ok) throw Error()
      const fresh = await response.json()
      const next =
        !fresh.site.preview &&
        whatsapp(fresh.site.whatsapp, lines(cart, fresh.products), lang, t, name, notes)
      if (!next || next !== url) {
        update(cart, fresh)
        setStatus(t.changed)
        return
      }
      setStatus('')
      location.assign(next)
    } catch {
      setStatus(t.retry)
    } finally {
      setBusy(false)
    }
  }
  return (
    <fieldset disabled={busy} className="pad basket">
      <h2>{t.bag}</h2>
      {data.site.preview && <small className="sample">{t.concept}</small>}
      {!items.length ? (
        <>
          <p>{t.empty}</p>
          <p>{t.how}</p>
        </>
      ) : (
        <>
          {items.map(({ p, size, qty, price }, i) => (
            <div className="line" key={i}>
              {p && <img src={p.image} alt="" />}
              <div>
                <b>
                  {p ? p[lang].name : t.unavailable} · {size}
                </b>
                <Quantity
                  value={qty}
                  set={(q) => update(cart.map((item, j) => (i === j ? { ...item, qty: q } : item)))}
                />
              </div>
              <strong>{price != null && money(price * qty)}</strong>
              <button
                className="round"
                aria-label={t.remove}
                onClick={() => update(cart.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </button>
            </div>
          ))}
          {total(items) != null && (
            <h4>
              {t.total} · {money(total(items))}
            </h4>
          )}
          <label>
            {t.name}
            <input
              placeholder={t.optional}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={70}
            />
          </label>
          <label>
            {t.notes}
            <textarea
              placeholder={t.optional}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
            />
          </label>
          {status && <p role="status">{status}</p>}
          {url ? (
            <button className="btn" disabled={busy} onClick={send}>
              {t.send}
              <ArrowUpRight />
            </button>
          ) : (
            <p>{t.offline}</p>
          )}
        </>
      )}
      <a href="#menu" onClick={close} className="btn outline">
        <ShoppingBag />
        {t.more}
      </a>
    </fieldset>
  )
}
