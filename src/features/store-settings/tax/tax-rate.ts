/** Parses user input into a rate in [0, 100] with at most 2 decimals. */
export function parseRate(text: string): number | null {
  const normalized = text.trim().replace(',', '.')
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(normalized)) return null
  const value = Number(normalized)
  return value >= 0 && value <= 100 ? value : null
}

/** `11` → `11`, `11.5` → `11.5` (no trailing zeros). */
export function formatRate(rate: number): string {
  return String(rate)
}

/**
 * Preview-only tax for the sample receipt. The real amount is always computed
 * by the backend and snapshotted on each order.
 */
export function previewTax(subtotal: number, rate: number): number {
  return Math.round((subtotal * rate) / 100)
}
