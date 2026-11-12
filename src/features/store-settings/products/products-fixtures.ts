/*
 * Hardcoded prototype data transcribed from the Figma "1.2 Products" frames.
 * Synthetic sample data. The Figma list shows 7 of 24 products; the other 17
 * are invented so the category counts (Coffee 8, Mains 7, Bakery 5, Dessert 4)
 * and the "1 missing a recipe" / "23 on the menu" stats add up.
 */

export type ProductCategory = 'Coffee' | 'Mains' | 'Bakery' | 'Dessert'

export const productCategories: readonly ProductCategory[] = [
  'Coffee',
  'Mains',
  'Bakery',
  'Dessert',
]

export type PickRule = 'exactly-1' | 'up-to-2' | 'up-to-3' | 'any'

export const pickRules: readonly { value: PickRule; label: string }[] = [
  { value: 'exactly-1', label: 'Exactly 1' },
  { value: 'up-to-2', label: 'Up to 2' },
  { value: 'up-to-3', label: 'Up to 3' },
  { value: 'any', label: 'Any number' },
]

export interface OptionChoice {
  id: string
  name: string
  extraPrice: number
  affectsRecipe: boolean
}

export interface OptionGroup {
  id: string
  name: string
  required: boolean
  pick: PickRule
  choices: OptionChoice[]
}

export interface Packaging {
  dineInPlate: boolean
  takeAwayBox: boolean
  takeAwayCup: boolean
  /** Rupiah added per item on take-away orders; 0 means no fee. */
  takeAwayFee: number
}

export interface Product {
  id: string
  name: string
  description: string
  category: ProductCategory
  price: number
  options: OptionGroup[]
  hasRecipe: boolean
  onMenu: boolean
  packaging: Packaging
  /** Choice ids pre-selected in the editor's guest preview. */
  previewSelection: string[]
}

export const PRODUCT_PAGE_SIZE = 7

/** The prototype clock: when a menu change reaches the chatbot. */
export const productsNow = { chatbotUpdatedAt: '14:41' }
export const initialChatbotUpdatedAt = '09:12'

let counter = 0
function uid(prefix: string): string {
  counter += 1
  return `${prefix}-${counter}`
}

export function newId(prefix: string): string {
  return uid(prefix)
}

type ChoiceInput = readonly [
  name: string,
  extraPrice?: number,
  affects?: boolean,
]

function group(
  name: string,
  pick: PickRule,
  required: boolean,
  choices: readonly ChoiceInput[],
): OptionGroup {
  return {
    id: uid('group'),
    name,
    required,
    pick,
    choices: choices.map(([choiceName, extraPrice = 0, affects = false]) => ({
      id: uid('choice'),
      name: choiceName,
      extraPrice,
      affectsRecipe: affects,
    })),
  }
}

const size = () =>
  group('Size', 'exactly-1', true, [['Regular'], ['Large', 6000, true]])
const ice = () =>
  group('Ice level', 'exactly-1', false, [['Normal'], ['Less ice'], ['No ice']])
const sugar = () =>
  group('Sugar', 'exactly-1', false, [['Normal'], ['Less sweet']])
const milk = () =>
  group('Milk', 'exactly-1', false, [['Dairy'], ['Oat', 5000, true]])
const spice = () =>
  group('Spice level', 'exactly-1', true, [
    ['Mild'],
    ['Medium'],
    ['Hot'],
    ['Extra hot'],
  ])

const noFee: Packaging = {
  dineInPlate: true,
  takeAwayBox: true,
  takeAwayCup: false,
  takeAwayFee: 3000,
}
const drinkPackaging: Packaging = {
  dineInPlate: false,
  takeAwayBox: false,
  takeAwayCup: true,
  takeAwayFee: 2000,
}

function product(
  name: string,
  description: string,
  category: ProductCategory,
  price: number,
  options: OptionGroup[],
  extra: Partial<Pick<Product, 'hasRecipe' | 'onMenu'>> = {},
): Product {
  return {
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name,
    description,
    category,
    price,
    options,
    hasRecipe: extra.hasRecipe ?? true,
    onMenu: extra.onMenu ?? true,
    packaging: category === 'Coffee' ? drinkPackaging : noFee,
    previewSelection: [],
  }
}

/** The Chicken Rice Bowl from the options-editor frame (1.2c). */
function chickenRiceBowl(): Product {
  const spiceGroup = spice()
  const extras = group('Extras', 'up-to-3', false, [
    ['No onion'],
    ['Extra egg', 6000, true],
    ['Extra rice', 8000, true],
  ])
  const base = product(
    'Chicken Rice Bowl',
    'Grilled chicken, rice, soft egg',
    'Mains',
    102_000,
    [spiceGroup, extras],
  )
  const medium = spiceGroup.choices[1]
  const egg = extras.choices[1]
  return {
    ...base,
    previewSelection: [medium.id, egg.id],
  }
}

export const initialProducts: readonly Product[] = [
  product(
    'Iced Caramel Latte',
    'Espresso, milk, house caramel',
    'Coffee',
    48_000,
    [size(), ice(), sugar()],
  ),
  product('Flat White', 'Double ristretto, steamed milk', 'Coffee', 38_000, [
    size(),
    milk(),
  ]),
  chickenRiceBowl(),
  product('Smash Burger', 'Double beef, cheddar, pickles', 'Mains', 89_000, [
    group('Extras', 'up-to-3', false, [
      ['Extra patty', 25_000, true],
      ['Extra cheese', 8000, true],
    ]),
    group('Side', 'exactly-1', true, [['Fries'], ['Salad']]),
  ]),
  product(
    'Truffle Fries',
    'Shoestring fries, truffle oil, parmesan',
    'Mains',
    42_000,
    [group('Extras', 'up-to-3', false, [['Extra parmesan', 6000, true]])],
    { hasRecipe: false },
  ),
  product('Butter Croissant', 'Baked every morning', 'Bakery', 31_000, []),
  product(
    'Margherita Slice',
    'Tomato, mozzarella, basil',
    'Mains',
    55_000,
    [group('Extras', 'up-to-3', false, [['Extra mozzarella', 7000, true]])],
    { onMenu: false },
  ),
  product('Cappuccino', 'Espresso, steamed milk, foam', 'Coffee', 36_000, [
    size(),
    milk(),
  ]),
  product('Palm Sugar Latte', 'Gula aren, fresh milk', 'Coffee', 42_000, [
    size(),
    ice(),
  ]),
  product('Cold Brew', '18-hour steep, served over ice', 'Coffee', 40_000, [
    size(),
  ]),
  product('Matcha Cloud', 'Ceremonial matcha, cream foam', 'Coffee', 45_000, [
    size(),
    ice(),
  ]),
  product('Americano', 'Double espresso, hot water', 'Coffee', 30_000, [
    size(),
  ]),
  product('Espresso', 'Single origin, double shot', 'Coffee', 25_000, []),
  product('Nasi Goreng Kampung', 'Fried rice, egg, crackers', 'Mains', 58_000, [
    spice(),
  ]),
  product(
    'Chicken Katsu Curry',
    'Crispy chicken, Japanese curry, rice',
    'Mains',
    78_000,
    [spice()],
  ),
  product(
    'Beef Rice Bowl',
    'Slow-cooked beef, rice, onsen egg',
    'Mains',
    98_000,
    [group('Extras', 'up-to-3', false, [['Extra egg', 6000, true]])],
  ),
  product(
    'Pain au Chocolat',
    'Dark chocolate, laminated dough',
    'Bakery',
    34_000,
    [],
  ),
  product(
    'Cinnamon Roll',
    'Brown sugar, cinnamon, cream cheese',
    'Bakery',
    36_000,
    [group('Warm up', 'exactly-1', false, [['As is'], ['Warm it up']])],
  ),
  product('Banana Bread', 'Moist, walnut crumble', 'Bakery', 28_000, []),
  product('Almond Danish', 'Frangipane, flaked almonds', 'Bakery', 35_000, []),
  product('Choco Lava Cake', 'Molten chocolate centre', 'Dessert', 38_000, [
    group('Extras', 'up-to-2', false, [['Vanilla ice cream', 9000, true]]),
  ]),
  product('Tiramisu Cup', 'Mascarpone, espresso, cocoa', 'Dessert', 42_000, []),
  product('Affogato', 'Vanilla gelato, hot espresso', 'Dessert', 40_000, []),
  product(
    'Banana Split',
    'Three scoops, banana, chocolate',
    'Dessert',
    44_000,
    [],
  ),
]

export function emptyProduct(): Product {
  return {
    id: 'new',
    name: '',
    description: '',
    category: 'Mains',
    price: 0,
    options: [],
    hasRecipe: false,
    onMenu: true,
    packaging: {
      dineInPlate: true,
      takeAwayBox: false,
      takeAwayCup: false,
      takeAwayFee: 0,
    },
    previewSelection: [],
  }
}

export function groupLabel(count: number): string {
  if (count === 0) return 'None'
  return count === 1 ? '1 group' : `${count} groups`
}

export function pickLabel(rule: PickRule): string {
  return pickRules.find((entry) => entry.value === rule)?.label ?? rule
}
