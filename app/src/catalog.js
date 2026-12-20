export const languages = ['az', 'ru', 'en']
export const categories = ['espresso', 'filter', 'cold', 'dessert', 'tea']
export const sizes = ['S', 'M', 'L']
export function localized(fn) {
  return Object.fromEntries(languages.map((l, i) => [l, fn(i)]))
}
export function product(id, image = '/media/cap.webp', category = 'espresso') {
  return {
    id,
    image,
    category,
    stage: '',
    enabled: true,
    available: true,
    featured: false,
    calories: '',
    prices: { M: null },
    ...localized(() => ({ name: '', description: '', ingredients: '' })),
  }
}
export const entries = (p) => sizes.filter((s) => Object.hasOwn(p.prices, s))
export const money = (n) => (n == null ? '' : (n / 100).toFixed(2) + ' ₼')
export function lines(cart, products) {
  return cart.map((line) => {
    const p = products.find(
      (x) => x.id === line.id && x.enabled && x.available && Object.hasOwn(x.prices, line.size),
    )
    return { ...line, p, price: p?.prices[line.size] }
  })
}
export function total(items) {
  return items.length && items.every((i) => i.price != null)
    ? items.reduce((sum, i) => sum + i.qty * i.price, 0)
    : null
}
export function whatsapp(number, items, lang, t, name, notes) {
  if (!/^[1-9]\d{7,14}$/.test(number) || total(items) == null) return ''
  const text = [
    'ÖZ-CUP',
    t.greeting,
    name.trim() && t.name + ' – ' + name.trim(),
    ...items.map(
      (i) =>
        i.p[lang].name +
        ' (' +
        i.size +
        ') ' +
        i.qty +
        ' × ' +
        money(i.price) +
        ' = ' +
        money(i.qty * i.price),
    ),
    t.total + ' – ' + money(total(items)),
    notes.trim() && t.notes + ' – ' + notes.trim(),
  ]
    .filter(Boolean)
    .join('\n')
  return 'https://wa.me/' + number + '?text=' + encodeURIComponent(text)
}

export const groupsFor = (site) =>
  site.groups ??
  categories.map((id, i) => ({
    id,
    az: ['Espresso', 'Filtr', 'Soyuq qəhvə', 'Desertlər', 'Çay'][i],
    ru: ['Эспрессо', 'Фильтр', 'Холодный кофе', 'Десерты', 'Чай'][i],
    en: ['Espresso', 'Filter', 'Cold coffee', 'Desserts', 'Tea'][i],
  }))
