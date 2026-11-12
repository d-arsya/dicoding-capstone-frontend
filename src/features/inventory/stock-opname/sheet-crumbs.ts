import type { Crumb } from '#/components/layout/page-header'

export function sheetCrumbs(id: string): Crumb[] {
  return [
    { label: 'Inventory' },
    { label: 'Stock Opname', to: '/inventory/stock-opname' },
    { label: id },
  ]
}
