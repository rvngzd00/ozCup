import React from 'react'
import { hydrateRoot, createRoot } from 'react-dom/client'
import App from './App'
import './fonts/fonts.css'
import './style.css'
const root = document.querySelector('#root')
const lang = document.documentElement.lang
const savedLang =
  import.meta.env.MODE === 'demo' &&
  location.pathname === '/' &&
  document.cookie.match(/(?:^|;\s*)oz_lang=(en|ru)(?:;|$)/)?.[1]
if (savedLang) {
  location.replace('/' + savedLang + '/' + location.search + location.hash)
} else if (import.meta.env.MODE !== 'demo' && location.pathname.startsWith('/admin')) {
  import('./Admin').then(({ default: Admin }) => createRoot(root).render(<Admin lang={lang} />))
} else {
  document.cookie = 'oz_lang=' + lang + '; Path=/; Max-Age=31536000; SameSite=Lax'
  hydrateRoot(
    root,
    <App initial={JSON.parse(document.querySelector('#catalog').textContent)} lang={lang} />,
  )
}
