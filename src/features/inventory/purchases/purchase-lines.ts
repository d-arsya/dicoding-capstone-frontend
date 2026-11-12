import { TODAY, daysUntil } from '../inventory-model'
import type { Ingredient, Unit } from '../inventory-model'

export interface LineState {
  id: string
  ingredientId: string
  /** Raw text so an empty or half-typed value can be shown as-is. */
  quantity: string
  total: number
  expDate: string
}

export interface LineErrors {
  ingredient?: string
  quantity?: string
  total?: string
  expDate?: string
}

const unitWords: Record<Unit, string> = {
  kg: 'kilograms',
  g: 'grams',
  L: 'litres',
  ml: 'millilitres',
  pcs: 'pieces',
}

export function parseQuantity(text: string): number | null {
  const value = Number(text.replace(',', '.'))
  return text.trim() !== '' && Number.isFinite(value) && value > 0
    ? value
    : null
}

export function validateLine(
  line: LineState,
  ingredient: Ingredient | undefined,
): LineErrors {
  const errors: LineErrors = {}
  if (!ingredient) {
    errors.ingredient = 'Choose an ingredient.'
    return errors
  }
  if (parseQuantity(line.quantity) === null) {
    errors.quantity = `${ingredient.name}: enter how many ${unitWords[ingredient.unit]} you bought.`
  }
  if (line.total <= 0) errors.total = 'Enter the price paid.'
  if (line.expDate === '') errors.expDate = 'Pick an EXP date.'
  else if (daysUntil(line.expDate) < 0) {
    errors.expDate =
      'This EXP date has already passed. Check the label on the pack.'
  }
  return errors
}

export function hasErrors(errors: LineErrors): boolean {
  return Object.keys(errors).length > 0
}

export { TODAY }
