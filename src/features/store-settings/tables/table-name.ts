import { slugify } from './tables-fixtures'
import type { TableRecord } from './tables-fixtures'

export function nameExists(
  name: string,
  tables: readonly TableRecord[],
): boolean {
  const id = slugify(name)
  return tables.some((table) => table.id === id)
}

/**
 * Next free name with the same prefix, e.g. `T-04` with T-01…T-08 taken →
 * `T-09`. Falls back to `T-01` when the name has no numeric suffix.
 */
export function suggestName(
  name: string,
  tables: readonly TableRecord[],
): string {
  const prefix =
    name
      .trim()
      .replace(/-?\d+$/, '')
      .replace(/-$/, '') || 'T'
  const pattern = new RegExp(`^${prefix}-(\\d+)$`, 'i')
  const highest = tables.reduce((max, table) => {
    const match = pattern.exec(table.name)
    return match ? Math.max(max, Number(match[1])) : max
  }, 0)
  return `${prefix.toUpperCase()}-${String(highest + 1).padStart(2, '0')}`
}
