import { test } from 'node:test'
import assert from 'node:assert/strict'
import seed from '../server/seed.js'
import { valid } from '../server/validate.js'
import { languages, lines, total, whatsapp } from '../src/catalog.js'
import words from '../src/words.js'
import admin from '../src/adminWords.js'
test('Seed and localization', () => {
  assert(valid(seed))
  for (const l of languages) {
    assert(Object.values(words[l]).every(Boolean))
    assert(Object.values(admin[l]).every(Boolean))
  }
})
test('Unsafe profile or malformed pricing rejected', () => {
  for (const change of [
    (s) => (s.site.social = 'javascript:alert()'),
    (s) => (s.site.instagram = 'https://example.org/'),
    (s) => (s.products[0].prices.M = -10),
    (s) => (s.products[0].prices = {}),
    (s) => (s.products[1].id = s.products[0].id),
  ]) {
    const s = structuredClone(seed)
    change(s)
    assert(!valid(s))
  }
})
test('Totals are integer hundredths and unavailable items block handoff', () => {
  const products = structuredClone(seed.products)
  const cart = [
    { id: 'cap', size: 'S', qty: 2 },
    { id: 'ice', size: 'M', qty: 1 },
  ]
  const msg = (l) => whatsapp('10000000000', lines(cart, products), l, words[l], 'QA', 'A&Б')
  assert.equal(msg('az'), '')
  products[0].prices.S = 315
  products[1].prices.M = 420
  assert.equal(total(lines(cart, products)), 1050)
  for (const l of languages) {
    const text = new URL(msg(l)).searchParams.get('text')
    assert(text.includes('A&Б') && text.includes(words[l].total) && text.includes('10.50 ₼'))
  }
  products[0].available = false
  assert.equal(msg('ru'), '')
})
test('Publication requires prices, custom categories require unique ids and translated labels', () => {
  const s = structuredClone(seed)
  s.site.preview = false
  assert(!valid(s))
  s.products.forEach((p) => {
    p.prices = { M: 100 }
  })
  assert(valid(s))
  s.site.groups = [{ id: 'one', az: 'A', ru: 'R', en: 'E' }]
  assert(!valid(s))
  s.products.forEach((p) => (p.category = 'one'))
  assert(valid(s))
  s.site.groups.push({ ...s.site.groups[0] })
  assert(!valid(s))
  s.site.groups.pop()
  s.site.groups[0].en = ''
  assert(!valid(s))
})
