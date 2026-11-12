/*
 * Hardcoded prototype data transcribed from the Figma "3 Module Warehouse"
 * frames. Synthetic sample data. The store starts in the "before the demo
 * purchase is saved" state of the Purchases frames, so saving PO-1109-02 moves
 * the Warehouse to the numbers its own frames show.
 */
import type { Batch, Ingredient, Purchase } from './inventory-model'

function ingredient(
  id: string,
  name: string,
  unit: Ingredient['unit'],
  safeLevel: number,
  costPerUnit: number,
  extra: Partial<Pick<Ingredient, 'offset' | 'allergens'>> = {},
): Ingredient {
  return {
    id,
    name,
    unit,
    safeLevel,
    costPerUnit,
    offset: extra.offset ?? 0,
    allergens: extra.allergens ?? [],
  }
}

export const initialIngredients: readonly Ingredient[] = [
  ingredient('chicken-thigh', 'Chicken thigh', 'kg', 8, 65_000),
  ingredient('jasmine-rice', 'Jasmine rice', 'kg', 10, 15_000),
  ingredient('eggs', 'Eggs', 'pcs', 40, 2000, { allergens: ['Egg'] }),
  ingredient('shallot', 'Shallot', 'kg', 1, 40_000),
  ingredient('garlic', 'Garlic', 'kg', 0.5, 45_000),
  ingredient('soy-sauce', 'Soy sauce', 'L', 2, 30_000, {
    allergens: ['Soy', 'Wheat (soy sauce)'],
  }),
  ingredient('cooking-oil', 'Cooking oil', 'L', 5, 20_000),
  ingredient('fresh-milk', 'Fresh milk', 'L', 12, 22_000, {
    allergens: ['Milk'],
  }),
  ingredient('parmesan', 'Parmesan', 'kg', 0.5, 280_000, {
    offset: -0.03,
    allergens: ['Milk (parmesan)'],
  }),
  ingredient('matcha-powder', 'Matcha powder', 'kg', 0.3, 450_000),
  ingredient('shoestring-potato', 'Shoestring potato', 'kg', 5, 30_000),
  ingredient('espresso-beans', 'Espresso beans', 'kg', 3, 250_000),
  ingredient('truffle-oil', 'Truffle oil', 'L', 0.5, 500_000),
  ingredient('parsley', 'Parsley', 'kg', 0.2, 50_000),
  ingredient('salt', 'Salt', 'kg', 1, 10_000),
  ingredient('fresh-cream', 'Fresh cream', 'L', 1, 60_000, {
    allergens: ['Milk'],
  }),
  ingredient('strawberries', 'Strawberries', 'kg', 1, 80_000),
]

function batch(
  id: string,
  ingredientId: string,
  purchaseId: string | null,
  expDate: string,
  quantity: number,
  remaining: number,
  costPerUnit: number,
): Batch {
  return {
    id,
    ingredientId,
    purchaseId,
    expDate,
    quantity,
    remaining,
    costPerUnit,
    useFirst: false,
    discarded: false,
  }
}

export const initialBatches: readonly Batch[] = [
  batch(
    'B-1106-011',
    'chicken-thigh',
    'PO-1106-01',
    '2026-11-10',
    4,
    1.2,
    65_000,
  ),
  batch('B-1101-002', 'jasmine-rice', null, '2027-03-18', 25, 8, 15_000),
  batch('B-1105-006', 'eggs', 'PO-1105-01', '2026-11-22', 90, 18, 2000),
  batch('B-1102-003', 'fresh-milk', null, '2026-11-10', 6, 0.6, 22_000),
  batch(
    'B-1105-005',
    'fresh-milk',
    'PO-1105-01',
    '2026-11-20',
    12,
    1.8,
    22_000,
  ),
  batch('B-1008-004', 'matcha-powder', null, '2027-02-02', 1, 0.04, 450_000),
  batch('B-1018-003', 'shoestring-potato', null, '2026-12-20', 10, 3.2, 30_000),
  batch('B-1020-001', 'espresso-beans', null, '2027-01-14', 5, 2.1, 250_000),
  batch('B-1031-002', 'espresso-beans', null, '2027-03-03', 5, 2.5, 250_000),
  batch('B-1028-007', 'fresh-cream', null, '2026-11-08', 2, 0.6, 60_000),
  batch(
    'B-1107-002',
    'strawberries',
    'PO-1107-01',
    '2026-11-13',
    3,
    0.8,
    80_000,
  ),
  batch('B-1101-010', 'shallot', null, '2027-01-05', 3, 2.4, 40_000),
  batch('B-1101-011', 'garlic', null, '2027-01-05', 2, 1.6, 45_000),
  batch('B-1101-012', 'soy-sauce', null, '2027-06-30', 6, 4.5, 30_000),
  batch('B-1101-013', 'cooking-oil', null, '2027-04-20', 20, 11, 20_000),
  batch('B-1101-014', 'truffle-oil', null, '2027-05-10', 1, 0.8, 500_000),
  batch('B-1101-015', 'parsley', null, '2026-11-18', 0.5, 0.3, 50_000),
  batch('B-1101-016', 'salt', null, '2028-01-01', 5, 3, 10_000),
]

function old(
  id: string,
  date: string,
  time: string,
  supplier: string,
  itemsLabel: string,
  total: number,
  addedBy: string,
): Purchase {
  return {
    id,
    date,
    time,
    supplier,
    receipt: '—',
    itemsLabel,
    total,
    addedBy,
    lines: [],
  }
}

export const initialPurchases: readonly Purchase[] = [
  old(
    'PO-1109-01',
    '2026-11-09',
    '08:10',
    'Pasar Pagi Fresh',
    '6 ingredients',
    812_000,
    'Dimas P.',
  ),
  old(
    'PO-1108-02',
    '2026-11-08',
    '15:40',
    'Susu Murni Supply',
    '3 ingredients',
    965_000,
    'Dimas P.',
  ),
  old(
    'PO-1108-01',
    '2026-11-08',
    '09:02',
    'Biji Kopi Roastery',
    '2 ingredients',
    1_150_000,
    'Rina A.',
  ),
  old(
    'PO-1106-01',
    '2026-11-06',
    '08:25',
    'CV Ayam Segar',
    '2 ingredients',
    640_000,
    'Dimas P.',
  ),
  old(
    'PO-1105-01',
    '2026-11-05',
    '08:15',
    'Pasar Pagi Fresh',
    '5 ingredients',
    693_000,
    'Dimas P.',
  ),
  old(
    'PO-1103-01',
    '2026-11-03',
    '10:30',
    'Toko Kemasan Jaya',
    '4 items',
    600_000,
    'Rina A.',
  ),
]

export const suppliers = [
  'CV Ayam Segar',
  'Pasar Pagi Fresh',
  'Susu Murni Supply',
  'Biji Kopi Roastery',
  'Toko Kemasan Jaya',
] as const

/** First day of the "this week" window on the Purchases page (3–9 Nov). */
export const WEEK_START = '2026-11-03'

export const prototypeClock = {
  /** When a purchase saved now is stamped. */
  time: '15:02',
  actor: 'Dimas P.',
}
