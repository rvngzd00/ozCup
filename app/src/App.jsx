import React, { useEffect, useRef, useState } from 'react'
import {
  BookOpenText,
  Globe2,
  ChevronDown,
  ShoppingBag,
  Menu,
  X,
  Plus,
  ArrowUpRight,
  ArrowUp,
  ArrowRight,
  MapPin,
  Compass,
} from 'lucide-react'
import Stage from './Stage'
import { Detail, Dialog, Cart } from './Order'
import { entries, languages, money, sizes, groupsFor } from './catalog'
import words from './words'

function Header({ t, lang, count, open }) {
  const [nav, toggle] = useState(false),
    [active, set] = useState('home')
  const head = useRef(),
    trigger = useRef()
  useEffect(() => {
    function scroll() {
      const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      set(
        bottom
          ? 'visit'
          : ['visit', 'about', 'menu', 'home'].find(
              (id) =>
                document.getElementById(id).getBoundingClientRect().top <=
                Math.min(240, innerHeight * 0.38),
            ) || 'home',
      )
    }
    function dismiss(e) {
      if (!head.current?.contains(e.target)) toggle(false)
    }
    function escape(e) {
      if (e.key === 'Escape' && nav) {
        toggle(false)
        trigger.current.focus()
      }
    }
    function resize() {
      if (innerWidth > 900) toggle(false)
      scroll()
    }
    scroll()
    const handlers = {
      scroll,
      resize,
      pointerdown: dismiss,
      focusin: dismiss,
      keydown: escape,
      hashchange: () => toggle(false),
    }
    for (const [k, v] of Object.entries(handlers)) window.addEventListener(k, v)
    return () => {
      for (const [k, v] of Object.entries(handlers)) window.removeEventListener(k, v)
    }
  }, [nav])
  return (
    <header ref={head}>
      <a href="#home" onClick={() => toggle(false)}>
        <img className="logo" src="/logo.png" width="1000" height="219" alt="ÖZ-CUP" />
      </a>
      <div className="tools">
        <label className="languages">
          <Globe2 />
          {lang.toUpperCase()}
          <ChevronDown />
          <select
            aria-label={t.language}
            value={lang}
            onChange={(e) => {
              const suffix = import.meta.env.MODE === 'demo' ? '/' : ''
              location.assign('/' + e.target.value + suffix + location.hash)
            }}
          >
            {languages.map((l) => (
              <option key={l} value={l}>
                {l.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <button
          className="bag btn"
          aria-label={count ? t.bag + ' ' + count : t.order}
          onClick={() => {
            toggle(false)
            open()
          }}
        >
          <ShoppingBag />
          <span>{count ? t.bag : t.order}</span>
          {count > 0 && <b>{count}</b>}
        </button>
        <button
          ref={trigger}
          className="hamburger"
          aria-controls="navigation"
          aria-expanded={nav}
          aria-label={nav ? t.close : t.menu}
          onClick={() => toggle(!nav)}
        >
          {nav ? <X /> : <Menu />}
        </button>
      </div>
      <nav id="navigation" className={nav ? 'shown' : ''}>
        {['home', 'menu', 'about', 'visit'].map((id) => (
          <a
            href={'#' + id}
            key={id}
            aria-current={id === active ? 'location' : undefined}
            onClick={() => toggle(false)}
          >
            {t[id]}
          </a>
        ))}
      </nav>
    </header>
  )
}
function Product({ p, lang, t, select, large = false }) {
  const copy = p[lang],
    opts = entries(p)
  const feature =
    large && ['cap', 'ice', 'shot'].includes(p.id) && p.image === '/media/' + p.id + '.webp'
  return (
    <button className={large ? 'pick' : 'product'} onClick={() => select(p)}>
      <span className="photo">
        <img loading="lazy" src={feature ? p.image.replace('.webp', '-feature.webp') : p.image} alt="" />
      </span>
      <span className="description">
        <strong>{copy.name}</strong>
        <span>{copy.description}</span>
        <small>
          {!p.available
            ? t.unavailable
            : opts
                .map((s) =>
                  opts.length === 1 && p.prices[s] == null ? '' : s + ' ' + money(p.prices[s]),
                )
                .join('  ·  ')}
        </small>
      </span>
      <span className="round">
        <Plus />
      </span>
    </button>
  )
}
function Picks(props) {
  const { t, products, preview } = props
  const featured = products.filter((p) => p.featured && p.available).slice(0, 3)
  if (!featured.length) return null
  return (
    <section className="block picks">
      <div className="sectionTitle">
        <div className="pickTitle">
          <h2>{t.picks}</h2>
          {preview && <small className="sample">{t.concept}</small>}
        </div>
        <a className="textlink" href="#menu">
          {t.all}
          <ArrowUpRight />
        </a>
      </div>
      <div className="triptych">
        {featured.map((p) => (
          <Product key={p.id} p={p} large {...props} />
        ))}
      </div>
    </section>
  )
}
function MenuSection(props) {
  const { products, t, preview, groups, select } = props
  const tabs = groups.filter((c) => products.some((p) => p.category === c.id))
  const [filter, set] = useState(tabs[0]?.id)
  const active = tabs.find((c) => c.id === filter)?.id || tabs[0]?.id
  return (
    <section id="menu" className="block">
      <div className="sectionTitle">
        <div>
          <h2>{t.menu}</h2>
          {preview && <small className="sample">{t.concept}</small>}
        </div>
        {products.some((p) => p.available) && (
          <button className="textlink" onClick={() => select('find')}>
            <Compass />
            {t.find}
          </button>
        )}
      </div>
      <div className="menuBody">
        <div className="tabs">
          {tabs.map((c) => (
            <button key={c.id} aria-pressed={c.id === active} onClick={() => set(c.id)}>
              {c.title}
              <span>{String(products.filter((p) => p.category === c.id).length).padStart(2, '0')}</span>
            </button>
          ))}
        </div>
        {!tabs.length && <p>{t.none}</p>}
        <div className="products" key={active}>
          {products
            .filter((p) => p.category === active)
            .map((p) => (
              <Product key={p.id} p={p} {...props} />
            ))}
        </div>
      </div>
    </section>
  )
}
function Finder(props) {
  const { groups, products, t } = props
  const [choice, choose] = useState(''),
    [match, pick] = useState(0)
  const filtered = products.filter((p) => p.available)
  const paths = groups
    .map((c) => ({ ...c, matches: filtered.filter((p) => p.category === c.id) }))
    .filter((c) => c.matches.length)
  const selected = paths.find((c) => c.id === choice)
  return (
    <div className="pad finder">
      <div className="eyebrow">
        <Compass />
        {t.find}
      </div>
      <h2>{selected?.title || t.choice}</h2>
      {!selected ? (
        <div className="choices">
          {paths.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                pick(0)
                choose(c.id)
              }}
            >
              <img alt="" src={c.matches[0].image} />
              <span>
                {c.title}
                <ArrowRight />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <small className="sample">{t.recommendation}</small>
          <Product p={selected.matches[match]} key={match} {...props} />
          {selected.matches.length > 1 && (
            <button className="textlink" onClick={() => pick((match + 1) % selected.matches.length)}>
              {t.another}
              <ArrowRight />
            </button>
          )}
          <button className="textlink" onClick={() => choose('')}>
            {t.reset}
          </button>
        </>
      )}
    </div>
  )
}
function Editorial({ t, lang, site, posts }) {
  const s = site[lang]
  const maps =
    'https://www.google.com/maps/dir/?api=1&destination=' +
    encodeURIComponent(s.address + ', Baku, Azerbaijan')
  return (
    <>
      <section id="about" className="block">
        <div className="story">
          <div className="eyebrow">{t.about}</div>
          <h2>{s.aboutTitle}</h2>
          <p>{s.about}</p>
          <p>{s.design || t.design}</p>
        </div>
        <div className="editorial">
          <img loading="lazy" src="/media/barista.webp" alt={t.barista} />
          <img loading="lazy" src="/media/street.webp" alt={t.street} />
        </div>
      </section>
      <section className="ritual block">
        <img loading="lazy" src="/media/machine.webp" alt={t.machine} />
        <div>
          <h2>{t.culture}</h2>
          <p>{s.brew || t.brew}</p>
          <a className="textlink" href="#menu">
            <BookOpenText aria-hidden="true" />
            {t.view}
          </a>
        </div>
      </section>
      {!!site.interiors.length && (
        <div className="gallery">
          {site.interiors.map((src) => (
            <img key={src} src={src} alt={t.interior} loading="lazy" />
          ))}
        </div>
      )}
      {(posts.length > 0 || site.instagram) && (
        <section className="block social">
          <div className="sectionTitle">
            <h2>Instagram</h2>
            {site.instagram && (
              <a className="textlink" href={site.instagram}>
                Instagram <ArrowUpRight />
              </a>
            )}
          </div>
          <div className="gallery">
            {posts.map(({ image, url }) => (
              <a href={url} key={url}>
                <img src={image} alt="Instagram" loading="lazy" />
              </a>
            ))}
          </div>
        </section>
      )}
      <footer id="visit" className="block">
        <div>
          <h2>{t.visitTitle}</h2>
          {s.address ? (
            <>
              <p>{s.address}</p>
              <a className="textlink" href={maps}>
                {t.directions}
                <ArrowUpRight />
              </a>
            </>
          ) : (
            !s.hours && <p>{t.pending}</p>
          )}
          {s.hours && (
            <p>
              {t.hours} · {s.hours}
            </p>
          )}
        </div>
        <div>
          <h3>{t.order}</h3>
          <p>
            {t.how} {!site.preview && site.whatsapp ? t.ready : t.offline}
          </p>
        </div>
        <a className="btn" href="#menu">
          <BookOpenText aria-hidden="true" />
          {t.view}
        </a>
        <div className="footline">
          <span>© ÖZ-CUP</span>
          <span className="footCity">
            <MapPin />
            {t.city}
          </span>
          {site.phone && <a href={'tel:' + site.phone}>{site.phone}</a>}
          {site.whatsapp && (
            <a href={'https://wa.me/' + site.whatsapp}>
              WhatsApp
              <ArrowUpRight />
            </a>
          )}
          {site.instagram && (
            <a href={site.instagram}>
              Instagram
              <ArrowUpRight />
            </a>
          )}
          {site.social && (
            <a href={site.social}>
              {t.social}
              <ArrowUpRight />
            </a>
          )}
          <a href="#home" className="round" aria-label={t.top}>
            <ArrowUp />
          </a>
        </div>
      </footer>
    </>
  )
}
export default function App({ initial, lang }) {
  const [data, setData] = useState(initial),
    [modal, show] = useState(null),
    [cart, setCart] = useState([])
  const { site, products, posts } = data,
    t = words[lang],
    close = () => show(null)
  useEffect(() => {
    try {
      setCart(
        JSON.parse(localStorage.getItem('oz-order') || '[]').filter(
          (i) =>
            typeof i?.id === 'string' &&
            sizes.includes(i.size) &&
            Number.isInteger(i.qty) &&
            i.qty > 0 &&
            i.qty <= 99,
        ),
      )
    } catch {}
    window.addEventListener('hashchange', close)
    window.addEventListener('popstate', close)
    return () => {
      window.removeEventListener('hashchange', close)
      window.removeEventListener('popstate', close)
    }
  }, [])
  function update(next, fresh) {
    if (fresh) setData(fresh)
    setCart(next)
    try {
      localStorage.setItem('oz-order', JSON.stringify(next))
    } catch {}
  }
  function add(line) {
    const same = (i) => i.id === line.id && i.size === line.size
    update(
      cart.some(same)
        ? cart.map((i) => (same(i) ? { ...i, qty: Math.min(99, i.qty + line.qty) } : i))
        : [...cart, line],
    )
    show('cart')
  }
  const common = {
    lang,
    t,
    products,
    select: show,
    groups: groupsFor(site).map((c) => ({ ...c, title: c[lang] })),
    preview: site.preview,
  }
  const title = modal === 'cart' ? t.bag : modal === 'find' ? t.find : modal?.[lang]?.name
  return (
    <div
      id="home"
      onErrorCapture={(e) => {
        const el = e.target
        if (el.tagName === 'IMG' && !el.closest('.scene') && !el.src.endsWith('/logo.png')) {
          el.src = '/logo.png'
          el.classList.add('placeholder')
        }
      }}
    >
      <Header lang={lang} t={t} count={cart.reduce((s, i) => s + i.qty, 0)} open={() => show('cart')} />
      <main>
        <Stage {...common} site={site[lang]} blocked={!!modal} />
        <Picks {...common} />
        <MenuSection {...common} />
        <Editorial {...common} site={site} posts={posts} />
      </main>
      {modal && (
        <Dialog t={t} title={title} close={close} drawer={modal === 'cart'}>
          {modal === 'cart' ? (
            <Cart {...{ data, t, lang, cart, update, close }} />
          ) : modal === 'find' ? (
            <Finder {...common} />
          ) : (
            <Detail {...{ lang, t, add }} p={modal} preview={site.preview} />
          )}
        </Dialog>
      )}
    </div>
  )
}
