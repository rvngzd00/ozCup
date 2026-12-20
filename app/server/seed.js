import { localized, product } from '../src/catalog.js'
const rows = [
  [
    'cap',
    'espresso',
    'cappuccino',
    'Kapuçino|Капучино|Cappuccino',
    'İpək kimi yumşaq köpük, zərif qəhvə dadı.|Шелковистая пенка и мягкий вкус кофе.|Silky foam and a mellow coffee finish.',
  ],
  [
    'ice',
    'cold',
    'iced',
    'Buzlu latte|Айс-латте|Iced latte',
    'Sərin və yüngül, isti günlər üçün.|Лёгкая прохлада для жаркого дня.|A cool, mellow pick for warm afternoons.',
  ],
  [
    'shot',
    'espresso',
    'espresso',
    'Espresso|Эспрессо|Espresso',
    'Kiçik fincanda dolğun dad.|Насыщенный вкус в маленькой чашке.|A bold sip in a small cup.',
  ],
  [
    'americano',
    'espresso',
    '',
    'Amerikano|Американо|Americano',
    'Səhərin ilk qurtumu üçün.|Для первого глотка утром.|For the first sip of the morning.',
  ],
  [
    'filter',
    'filter',
    '',
    'Filtr qəhvə|Фильтр-кофе|Filter coffee',
    'Tələsmədən dadmaq üçün.|Для неспешного утра.|Take your time with this one.',
  ],
  [
    'cake',
    'dessert',
    '',
    'Bask çizkeyki|Баскский чизкейк|Basque cheesecake',
    'Qızarmış səth, yumşaq içlik.|Румяная корочка и нежная середина.|Burnished on top, soft in the middle.',
  ],
  [
    'croissant',
    'dessert',
    '',
    'Kruassan|Круассан|Croissant',
    'Xırtıldayan, nazik qatlar.|Тонкие хрустящие слои.|Delicate, crisp layers.',
  ],
  [
    'black',
    'tea',
    '',
    'Qara çay|Чёрный чай|Black tea',
    'Uzun söhbətlər üçün.|За долгим разговором.|For a long conversation.',
  ],
  [
    'green',
    'tea',
    '',
    'Yaşıl çay|Зелёный чай|Green tea',
    'Günortaya yüngül fasilə.|Лёгкая пауза днём.|A gentle afternoon break.',
  ],
]
export default {
  products: rows.map(([id, c, stage, name, desc]) => ({
    ...product(id, '/media/' + id + '.webp', c),
    stage: stage ? '/media/' + stage + '.webp' : '',
    featured: !!stage,
    prices:
      id === 'shot'
        ? { S: null }
        : ['cap', 'ice'].includes(id)
          ? { S: null, M: null, L: null }
          : { M: null },
    ...localized((i) => ({
      name: name.split('|')[i],
      description: desc.split('|')[i],
      ingredients: '',
    })),
  })),
  site: {
    preview: true,
    whatsapp: '',
    phone: '',
    instagram: '',
    social: '',
    interiors: [],
    posts: [],
    ...localized((i) => ({
      headline: ['Öz fincanın.', 'Твоя чашка.', 'Your cup.'][i],
      accent: ['Öz dadın.', 'Твой вкус.', 'Your taste.'][i],
      aboutTitle: ['Öz anın.', 'Твой момент.', 'Your moment.'][i],
      about: [
        'Bakı səhəri. Fincanın istisi, küçədən gələn səslər. Bəzən bir espresso qədər qısa, bəzən dostla söhbət qədər uzun bir fasilə. ÖZ-CUP-da o an sənindir.',
        'Утро в Баку. Тёплая чашка в ладонях, шум улицы за окном. Пауза длиной в один эспрессо или в целый разговор с другом. В ÖZ-CUP это время принадлежит тебе.',
        'Morning in Baku. A warm cup in your hands, the sounds of the street outside. A pause as short as an espresso or as long as a conversation with a friend. At ÖZ-CUP, that time is yours.',
      ][i],
      address: '',
      hours: '',
      title: ['ÖZ-CUP — Bakıda qəhvə', 'ÖZ-CUP — Кофе в Баку', 'ÖZ-CUP — Coffee shop in Baku'][i],
      summary: [
        'ÖZ-CUP Bakı menyusuna baxın. Espressodan buzlu latteyə, öz qəhvənizi seçin.',
        'Меню ÖZ-CUP в Баку. Выберите свой кофе от эспрессо до айс-латте.',
        'Explore the ÖZ-CUP menu in Baku, from espresso to iced latte.',
      ][i],
    })),
  },
}
