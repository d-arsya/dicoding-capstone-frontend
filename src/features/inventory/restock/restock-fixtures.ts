/*
 * Hardcoded prototype data for the AI restock pages: the forecast the model
 * would return, the ingredient need derived from recipes, and the pack sizes
 * and suppliers used to turn a suggestion into draft purchases.
 */

export type Horizon = 7 | 14

export interface ForecastDay {
  day: string
  portions: number
}

/** Forecast portions per day, from Tue 10 Nov (all menu items). */
export const forecast: Readonly<Record<Horizon, readonly ForecastDay[]>> = {
  7: [
    { day: 'Tue', portions: 176 },
    { day: 'Wed', portions: 190 },
    { day: 'Thu', portions: 198 },
    { day: 'Fri', portions: 236 },
    { day: 'Sat', portions: 268 },
    { day: 'Sun', portions: 254 },
    { day: 'Mon', portions: 182 },
  ],
  14: [
    { day: 'Tue', portions: 176 },
    { day: 'Wed', portions: 190 },
    { day: 'Thu', portions: 198 },
    { day: 'Fri', portions: 236 },
    { day: 'Sat', portions: 268 },
    { day: 'Sun', portions: 254 },
    { day: 'Mon', portions: 182 },
    { day: 'Tue', portions: 180 },
    { day: 'Wed', portions: 188 },
    { day: 'Thu', portions: 201 },
    { day: 'Fri', portions: 240 },
    { day: 'Sat', portions: 262 },
    { day: 'Sun', portions: 249 },
    { day: 'Mon', portions: 178 },
  ],
}

export const forecastRange: Readonly<Record<Horizon, string>> = {
  7: '10–16 Nov',
  14: '10–23 Nov',
}

/** Ingredient need over the horizon (stock unit), before safety stock. */
export const ingredientNeed: Readonly<
  Partial<Record<string, Readonly<Record<Horizon, number>>>>
> = {
  'chicken-thigh': { 7: 52, 14: 101 },
  'fresh-milk': { 7: 84, 14: 164 },
  'shoestring-potato': { 7: 22, 14: 43 },
  eggs: { 7: 210, 14: 410 },
  'jasmine-rice': { 7: 61, 14: 119 },
  'matcha-powder': { 7: 1.2, 14: 2.3 },
  parmesan: { 7: 1.1, 14: 2.1 },
  'espresso-beans': { 7: 3.9, 14: 7.6 },
}

export const safetyOptions = [5, 10, 12, 15, 20] as const
export const defaultSafety = 12

export interface PackInfo {
  /** Pack size in the stock unit. */
  size: number
  label: string
  supplier: string
}

export const packs: Readonly<Partial<Record<string, PackInfo>>> = {
  'chicken-thigh': {
    size: 5,
    label: 'Packs of 5 kg',
    supplier: 'CV Ayam Segar',
  },
  eggs: { size: 30, label: 'Trays of 30', supplier: 'CV Ayam Segar' },
  'fresh-milk': {
    size: 6,
    label: 'Cartons of 6 L',
    supplier: 'Susu Murni Supply',
  },
  parmesan: {
    size: 0.5,
    label: 'Blocks of 0.5 kg',
    supplier: 'Susu Murni Supply',
  },
  'jasmine-rice': {
    size: 5,
    label: 'Sacks of 5 kg',
    supplier: 'Pasar Pagi Fresh',
  },
  'shoestring-potato': {
    size: 2.5,
    label: 'Bags of 2.5 kg',
    supplier: 'Pasar Pagi Fresh',
  },
  'matcha-powder': {
    size: 0.5,
    label: 'Tins of 0.5 kg',
    supplier: 'Biji Kopi Roastery',
  },
  'espresso-beans': {
    size: 1,
    label: 'Bags of 1 kg',
    supplier: 'Biji Kopi Roastery',
  },
}

export const howItIsWorkedOut = [
  'Predict portions per menu item from past paid orders',
  'Multiply by each recipe to get ingredient need',
  'Add safety stock',
  'Subtract what’s in stock and not expired',
] as const

export const lastGoodForecast = 'Yesterday, 06:00'
