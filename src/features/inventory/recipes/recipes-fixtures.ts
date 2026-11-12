/*
 * Hardcoded prototype data for the Recipes pages. Only a handful of the 25
 * menu items in the design are modelled; the rest are counted in
 * `hiddenRecipeCount` so the list stats read like the Figma frames.
 */
import type { Unit } from '../inventory-model'

export type MenuCategory = 'Mains' | 'Coffee' | 'Bakery'

export interface RecipeLine {
  id: string
  ingredientId: string
  /** Raw text so a half-typed value survives. */
  amount: string
  unit: Unit
}

export interface VariantChange {
  id: string
  mode: 'add' | 'skip'
  ingredientId: string
  amount: string
  unit: Unit
}

export interface RecipeVariant {
  id: string
  name: string
  group: string
  /** Rupiah added to the guest's bill; `0` is free. */
  guestPrice: number
  changes: VariantChange[]
}

export interface MenuItem {
  id: string
  name: string
  category: MenuCategory
  price: number
  /** `null` until a recipe is set. */
  lines: RecipeLine[] | null
  variants: RecipeVariant[]
}

let counter = 0
function line(ingredientId: string, amount: string, unit: Unit): RecipeLine {
  counter += 1
  return { id: `l${counter}`, ingredientId, amount, unit }
}
function change(
  mode: VariantChange['mode'],
  ingredientId: string,
  amount: string,
  unit: Unit,
): VariantChange {
  counter += 1
  return { id: `c${counter}`, mode, ingredientId, amount, unit }
}
function variant(
  id: string,
  name: string,
  group: string,
  guestPrice: number,
  changes: VariantChange[],
): RecipeVariant {
  return { id, name, group, guestPrice, changes }
}

export const initialMenu: readonly MenuItem[] = [
  {
    id: 'truffle-fries',
    name: 'Truffle Fries',
    category: 'Mains',
    price: 42_000,
    lines: null,
    variants: [],
  },
  {
    id: 'chicken-rice-bowl',
    name: 'Chicken Rice Bowl',
    category: 'Mains',
    price: 102_000,
    lines: [
      line('chicken-thigh', '150', 'g'),
      line('jasmine-rice', '180', 'g'),
      line('eggs', '1', 'pcs'),
      line('shallot', '15', 'g'),
      line('garlic', '8', 'g'),
      line('soy-sauce', '20', 'ml'),
      line('cooking-oil', '15', 'ml'),
    ],
    variants: [
      variant('extra-egg', 'Extra egg', 'Extras', 6000, [
        change('add', 'eggs', '1', 'pcs'),
      ]),
      variant('extra-rice', 'Extra rice', 'Extras', 8000, [
        change('add', 'jasmine-rice', '150', 'g'),
      ]),
      variant('no-onion', 'No onion', 'Extras', 0, [
        change('skip', 'shallot', '15', 'g'),
      ]),
    ],
  },
  {
    id: 'sambal-matah-bowl',
    name: 'Sambal Matah Bowl',
    category: 'Mains',
    price: 64_000,
    lines: [
      line('chicken-thigh', '130', 'g'),
      line('jasmine-rice', '180', 'g'),
      line('shallot', '40', 'g'),
      line('garlic', '10', 'g'),
      line('soy-sauce', '30', 'ml'),
      line('cooking-oil', '65', 'ml'),
    ],
    variants: [],
  },
  {
    id: 'smash-burger',
    name: 'Smash Burger',
    category: 'Mains',
    price: 89_000,
    lines: [
      line('chicken-thigh', '150', 'g'),
      line('shoestring-potato', '150', 'g'),
      line('eggs', '1', 'pcs'),
      line('garlic', '8', 'g'),
      line('cooking-oil', '15', 'ml'),
      line('parmesan', '10', 'g'),
      line('parsley', '5', 'g'),
    ],
    variants: [
      variant('extra-cheese', 'Extra cheese', 'Extras', 7000, [
        change('add', 'parmesan', '10', 'g'),
      ]),
      variant('no-egg', 'No egg', 'Extras', 0, [
        change('skip', 'eggs', '1', 'pcs'),
      ]),
    ],
  },
  {
    id: 'iced-caramel-latte',
    name: 'Iced Caramel Latte',
    category: 'Coffee',
    price: 48_000,
    lines: [
      line('espresso-beans', '18', 'g'),
      line('fresh-milk', '200', 'ml'),
      line('fresh-cream', '30', 'ml'),
    ],
    variants: [
      variant('extra-shot', 'Extra shot', 'Extras', 8000, [
        change('add', 'espresso-beans', '18', 'g'),
      ]),
      variant('large', 'Large', 'Size', 6000, [
        change('add', 'fresh-milk', '100', 'ml'),
      ]),
      variant('no-cream', 'No cream', 'Extras', 0, [
        change('skip', 'fresh-cream', '30', 'ml'),
      ]),
    ],
  },
  {
    id: 'flat-white',
    name: 'Flat White',
    category: 'Coffee',
    price: 38_000,
    lines: [line('espresso-beans', '18', 'g'), line('fresh-milk', '180', 'ml')],
    variants: [
      variant('extra-shot', 'Extra shot', 'Extras', 8000, [
        change('add', 'espresso-beans', '18', 'g'),
      ]),
    ],
  },
  {
    id: 'matcha-cloud',
    name: 'Matcha Cloud',
    category: 'Coffee',
    price: 45_000,
    lines: [
      line('matcha-powder', '4', 'g'),
      line('fresh-milk', '150', 'ml'),
      line('fresh-cream', '60', 'ml'),
    ],
    variants: [
      variant('extra-matcha', 'Extra matcha', 'Extras', 9000, [
        change('add', 'matcha-powder', '2', 'g'),
      ]),
    ],
  },
  {
    id: 'butter-croissant',
    name: 'Butter Croissant',
    category: 'Bakery',
    price: 31_000,
    lines: [
      line('fresh-cream', '40', 'ml'),
      line('eggs', '1', 'pcs'),
      line('salt', '2', 'g'),
    ],
    variants: [],
  },
]

/** Menu items in the design that this prototype doesn't model, all with recipes. */
export const hiddenRecipeCount = 17

export const storeAverageFoodCost = 24

export const recipeUsedFor: readonly string[] = [
  'Deducting stock when an order is paid',
  'Forecasting what to buy next week',
  'Answering guests’ ingredient questions in the chatbot',
]
