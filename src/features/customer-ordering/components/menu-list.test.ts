import { describe, expect, it } from 'vitest'
import { filterVisibleMenuItems } from './menu-list'
import type { PublicCatalog } from '#/lib/api/public-ordering'

const categories = [
  {
    id: 'food',
    name: 'Makanan',
    items: [
      {
        id: 'rice',
        categoryId: 'food',
        name: 'Nasi Goreng',
        description: null,
      },
    ],
  },
  {
    id: 'drink',
    name: 'Minuman',
    items: [
      {
        id: 'tea',
        categoryId: 'drink',
        name: 'Es Teh',
        description: 'Manis dingin',
      },
    ],
  },
] as PublicCatalog['categories']

describe('filterVisibleMenuItems', () => {
  it('searches menu content across categories', () => {
    expect(
      filterVisibleMenuItems(categories, 'teh', 'food').map((item) => item.id),
    ).toEqual(['tea'])
  })

  it('does not use category names as search terms', () => {
    expect(filterVisibleMenuItems(categories, 'minuman', 'drink')).toEqual([])
  })

  it('uses the category filter when search is empty', () => {
    expect(
      filterVisibleMenuItems(categories, '', 'food').map((item) => item.id),
    ).toEqual(['rice'])
  })
})
