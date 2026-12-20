import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Steam from './Steam'
import { BookOpenText, ArrowRight, ArrowLeft, Plus, Compass, MapPin, Pause, Play } from 'lucide-react'
import { gsap } from 'gsap'
import { entries, money } from './catalog'

function Photo({ p, lang, active, ready, mirrored, running }) {
  const src = p?.stage || p?.image || '/media/cappuccino.webp'
  const builtIn = ['/media/iced.webp', '/media/cappuccino.webp', '/media/espresso.webp'].includes(src)
  const [failed, fail] = useState(0)
  const img = useRef()
  const hot = builtIn && src !== '/media/iced.webp'
  // Preserve the outgoing orientation while the incoming photograph fades in.
  const [lastSide, remember] = useState(mirrored)
  if (active && lastSide !== mirrored) remember(mirrored)
  useEffect(() => {
    if (img.current?.complete) {
      if (!img.current.naturalWidth) fail(1)
      else ready()
    }
  }, [src])
  return (
    <div
      className={'scene ' + (active ? 'active ' : '') + (builtIn && !failed ? '' : 'custom')}
      data-left={lastSide}
    >
      <picture>
        {builtIn && !failed && (
          <>
            <source media="(max-width: 720px)" srcSet={src.replace('.webp', '-mobile.webp')} />
            <source type="image/avif" srcSet={src.replace('.webp', '.avif')} />
          </>
        )}
        <img
          ref={img}
          width="1860"
          height="846"
          draggable="false"
          alt={active && p ? p[lang].name : ''}
          src={failed === 2 ? '/logo.png' : failed ? p?.image || '/logo.png' : src}
          onLoad={ready}
          onError={() => {
            if (failed < 2) fail(failed + 1)
            else ready()
          }}
          fetchPriority={active ? 'high' : 'low'}
        />
      </picture>
      {hot && !failed && <Steam running={active && running} />}
    </div>
  )
}

export default function Stage({ lang, t, site, products, select, blocked }) {
  const list = products.filter((p) => p.featured && p.available)
  const [target, seek] = useState(0),
    [current, set] = useState(0)
  const [loaded, mark] = useState({}),
    [hover, over] = useState(false),
    [focus, within] = useState(false)
  const [visible, observe] = useState(true),
    [hidden, hide] = useState(false)
  const [reduced, reduce] = useState(false),
    [paused, pause] = useState(false)
  const start = useRef(),
    frame = useRef(),
    caption = useRef(),
    sun = useRef(),
    hero = useRef(),
    intro = useRef(),
    lastPosition = useRef(0)
  const n = list.length
  // Count moves independently of the product index so odd-length lists
  // still alternate sides at the loop boundary, including in reverse.
  const indexOfStep = (step) => (n ? ((step % n) + n) % n : 0)
  const i = indexOfStep(current)
  const p = list[i]
  const wantedIndex = indexOfStep(target)
  const wanted = list[wantedIndex]
  const mirrored = n > 1 && current % 2 !== 0
  const move = (d) => n > 1 && seek((k) => k + d)
  const stopped = blocked || hover || focus || paused || !visible || hidden || !loaded[p?.id]
  useEffect(() => {
    if (loaded[wanted?.id]) set(target)
  }, [loaded, wanted?.id, target])
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => reduce(motion.matches),
      change = () => hide(document.hidden)
    const observer = new IntersectionObserver(([entry]) => observe(entry.isIntersecting))
    observer.observe(hero.current)
    change()
    update()
    motion.addEventListener('change', update)
    document.addEventListener('visibilitychange', change)
    const nodes = [frame.current, sun.current]
    return () => {
      motion.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', change)
      observer.disconnect()
      gsap.killTweensOf(nodes)
    }
  }, [])
  useEffect(() => {
    if (reduced || !caption.current) return
    const a = gsap.fromTo(
      caption.current,
      { opacity: 0.35, y: 6 },
      { opacity: 1, y: 0, duration: 0.48, ease: 'power2.out' },
    )
    return () => a.revert()
  }, [p?.id, reduced])
  useLayoutEffect(() => {
    const el = intro.current
    const old = lastPosition.current
    lastPosition.current = current
    if (reduced || old === current || !el) return
    if (matchMedia('(max-width: 720px)').matches || (current - old) % 2 === 0) return
    const direction = mirrored ? 1 : -1
    const distance =
      hero.current.clientWidth -
      2 * parseFloat(getComputedStyle(hero.current).paddingLeft) -
      el.offsetWidth
    const transition = gsap
      .timeline()
      .fromTo(el, { x: -direction * distance }, { x: 0, duration: 1.04, ease: 'power2.inOut' }, 0)
      .fromTo(el, { opacity: 1 }, { opacity: 0, duration: 0.32, ease: 'power1.inOut' }, 0)
      .to(el, { opacity: 1, duration: 0.52, ease: 'power2.out' }, 0.52)
    return () => transition.revert()
  }, [current, mirrored, reduced])
  function parallax(e) {
    if (e.pointerType !== 'mouse' || reduced) return
    const b = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - b.left) / b.width - 0.5,
      y = (e.clientY - b.top) / b.height - 0.5
    gsap.to(sun.current, { x: x * 56, y: y * 35, duration: 0.8, overwrite: true })
    gsap.to(frame.current, {
      x: -x * 14,
      y: -y * 10,
      rotationY: x * 1.1,
      rotationX: -y * 1.1,
      duration: 0.85,
      overwrite: true,
    })
  }
  const lines = [site.headline, site.accent, site.moment || t.moment]
  return (
    <section
      ref={hero}
      className="hero"
      data-cup-left={mirrored}
      aria-label="ÖZ-CUP"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') over(true)
      }}
      onPointerMove={parallax}
      onPointerLeave={() => {
        over(false)
        if (!reduced)
          gsap.to([frame.current, sun.current], {
            x: 0,
            y: 0,
            rotationX: 0,
            rotationY: 0,
            duration: 0.65,
            overwrite: true,
          })
      }}
      onFocus={(e) => within(e.target.matches(':focus-visible'))}
      onBlur={() => within(false)}
      onTouchStart={(e) => (start.current = e.touches[0])}
      onTouchEnd={(e) => {
        const a = start.current,
          b = e.changedTouches[0]
        if (a && Math.abs(a.clientX - b.clientX) > Math.max(42, Math.abs(a.clientY - b.clientY)))
          move(a.clientX > b.clientX ? 1 : -1)
      }}
      onKeyDown={(e) => {
        if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
          e.preventDefault()
          within(true)
          move(e.key === 'ArrowRight' ? 1 : -1)
        }
      }}
    >
      <div className="plane" ref={frame}>
        {n ? (
          list.map(
            (item, k) =>
              (k === wantedIndex || k === i || Math.min(Math.abs(k - i), n - Math.abs(k - i)) <= 1) && (
                <Photo
                  key={item.id}
                  p={item}
                  lang={lang}
                  active={k === i}
                  mirrored={mirrored}
                  running={visible && !hidden && !blocked && !reduced && !paused}
                  ready={() => mark((v) => (v[item.id] ? v : { ...v, [item.id]: true }))}
                />
              ),
          )
        ) : (
          <Photo active ready={() => {}} />
        )}
      </div>
      <div className="sun" ref={sun} />
      <div className="intro" ref={intro}>
        <div className="eyebrow">
          <MapPin size={16} />
          {t.city}
        </div>
        <h1 className={lines.some((x) => x.length > 14) ? 'long' : ''}>
          <span>{lines[0]}</span> <span>{lines[1]}</span> <em>{lines[2]}</em>
        </h1>
        <div className="actions">
          <a href="#menu" className="btn">
            <BookOpenText aria-hidden="true" />
            {t.view}
          </a>
          {!!products.some((x) => x.available) && (
            <button className="finderLink" onClick={() => select('find')}>
              <Compass />
              {t.find}
            </button>
          )}
        </div>
      </div>
      <div className="stagebar">
        {n > 1 && (
          <div className="controls">
            <div className="slider">
              <button className="round" aria-label={t.prev} onClick={() => move(-1)}>
                <ArrowLeft />
              </button>
              <button className="round" aria-label={t.next} onClick={() => move(1)}>
                <ArrowRight />
              </button>
            </div>
            <span className="counter">{String(i + 1).padStart(2, '0')}</span>
            <div className="track">
              <i
                key={current}
                style={{ animationPlayState: stopped ? 'paused' : 'running', '--portion': (i + 1) / n }}
                onAnimationEnd={() => {
                  if (!stopped && !reduced) move(1)
                }}
              />
            </div>
            <span className="count">{String(n).padStart(2, '0')}</span>
            {!reduced && (
              <button
                className="pause"
                aria-label={paused ? t.play : t.pause}
                onClick={() => pause(!paused)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            )}
          </div>
        )}
        {p && (
          <button className="caption" onClick={() => select(p)}>
            <span ref={caption}>
              <strong>{p[lang].name}</strong>
              {p.prices[entries(p)[0]] != null && <small> · {money(p.prices[entries(p)[0]])}</small>}
            </span>
            <i className="round">
              <Plus />
            </i>
          </button>
        )}
      </div>
    </section>
  )
}
