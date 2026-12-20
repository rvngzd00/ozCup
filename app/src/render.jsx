import React from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'
export const render = (initial, lang) => renderToString(<App initial={initial} lang={lang} />)
