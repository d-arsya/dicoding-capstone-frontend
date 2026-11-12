import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { buttonVariants } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import searchIcon from '../assets/search-18.svg'
import warningIcon from '../assets/warning-14.svg'
import { StatTile } from '../components/stat-tile'
import { useInventoryStore } from '../inventory-store'
import { recipeCost } from './recipe-math'
import { hiddenRecipeCount, storeAverageFoodCost } from './recipes-fixtures'
import type { MenuItem } from './recipes-fixtures'
import { useRecipesStore } from './recipes-store'

type Filter = 'all' | 'missing' | 'Coffee' | 'Mains' | 'Bakery'

const columns = 'xl:grid-cols-[1.7fr_0.9fr_0.8fr_0.8fr_1.1fr_1fr_0.8fr_0.9fr]'

function RecipeChip({ hasRecipe }: { hasRecipe: boolean }) {
  return hasRecipe ? (
    <span className="inline-flex h-6 items-center rounded-full bg-success-soft px-2.5 text-[12px] font-semibold text-success-foreground">
      Set
    </span>
  ) : (
    <span className="inline-flex h-6 items-center rounded-full bg-card px-2.5 text-[12px] font-semibold whitespace-nowrap text-warning-foreground">
      No recipe
    </span>
  )
}

function ActionLink({ item }: { item: MenuItem }) {
  return (
    <Link
      to="/inventory/recipes/$recipeId"
      params={{ recipeId: item.id }}
      className={cn(
        buttonVariants({
          variant: item.lines ? 'outline' : 'primary',
          size: 'sm',
        }),
        'h-9 w-full px-4 xl:w-full',
      )}
    >
      {item.lines ? 'Edit' : 'Set Recipe'}
    </Link>
  )
}

function RecipeRow({ item, cost }: { item: MenuItem; cost: number }) {
  const has = item.lines !== null
  const percent = Math.round((cost / item.price) * 100)
  return (
    <div
      role="row"
      className={cn(
        'border-b border-border px-3 py-3.5 last:border-b-0',
        !has && 'rounded-[var(--radius-md)] bg-warning-soft',
      )}
    >
      <div className="flex flex-col gap-2 xl:hidden">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] font-semibold">{item.name}</p>
          <RecipeChip hasRecipe={has} />
        </div>
        <p className="text-[12px] text-muted-foreground">
          {item.category} · Menu price {formatRupiah(item.price)}
        </p>
        {has ? (
          <p className="text-[13px]">
            <span className="font-semibold">{formatRupiah(cost)}</span> per
            portion · food cost {percent}% · {item.lines?.length} ingredients
            {item.variants.length > 0
              ? ` · ${item.variants.length} variants`
              : ''}
          </p>
        ) : null}
        <div className="sm:max-w-40">
          <ActionLink item={item} />
        </div>
      </div>
      <div
        className={cn(
          'hidden items-center gap-x-3 text-[13px] xl:grid',
          columns,
        )}
      >
        <span className="text-[15px] font-semibold">{item.name}</span>
        <span>
          <RecipeChip hasRecipe={has} />
        </span>
        <span>{has ? item.lines?.length : '—'}</span>
        <span>{item.variants.length > 0 ? item.variants.length : '—'}</span>
        <span className="text-right font-semibold">
          {has ? formatRupiah(cost) : '—'}
        </span>
        <span className="text-right">{formatRupiah(item.price)}</span>
        <span className="text-right">{has ? `${percent}%` : '—'}</span>
        <span className="pl-4">
          <ActionLink item={item} />
        </span>
      </div>
    </div>
  )
}

export function RecipesPage() {
  const menu = useRecipesStore((state) => state.menu)
  const ingredients = useInventoryStore((state) => state.ingredients)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')

  const byId = new Map(ingredients.map((entry) => [entry.id, entry]))
  const shownSet = menu.filter((item) => item.lines !== null).length
  const missing = menu.length - shownSet
  const total = menu.length + hiddenRecipeCount
  const withRecipe = shownSet + hiddenRecipeCount

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: `All · ${total}` },
    { value: 'missing', label: `Missing · ${missing}` },
    { value: 'Coffee', label: 'Coffee' },
    { value: 'Mains', label: 'Mains' },
    { value: 'Bakery', label: 'Bakery' },
  ]
  const needle = query.trim().toLowerCase()
  const rows = menu.filter((item) => {
    if (filter === 'missing' && item.lines !== null) return false
    if (filter !== 'all' && filter !== 'missing' && item.category !== filter) {
      return false
    }
    return needle === '' || item.name.toLowerCase().includes(needle)
  })

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[{ label: 'Inventory' }, { label: 'Recipes' }]}
        title="Recipes"
        actions={
          <div className="relative w-full sm:w-[320px]">
            <img
              src={searchIcon}
              alt=""
              width={18}
              height={18}
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
            />
            <input
              type="search"
              aria-label="Search menu items"
              placeholder="Search menu items"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-11 w-full rounded-full border border-border bg-card pr-[17px] pl-[45px] text-[13px] outline-none placeholder:text-[var(--text-disabled)] focus:border-primary"
            />
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile
          label="Menu items with a recipe"
          value={withRecipe}
          unit={`of ${total}`}
        />
        <StatTile
          label="Average food cost"
          value={`${storeAverageFoodCost}%`}
          unit="of menu price"
        />
        <StatTile
          label="Missing a recipe"
          value={missing}
          aside={
            missing > 0 ? (
              <span className="flex h-7 items-center gap-1.5 rounded-full bg-warning-soft px-3 text-[12px] font-semibold whitespace-nowrap text-warning-foreground">
                <img src={warningIcon} alt="" width={14} height={14} />
                Stock won’t deduct
              </span>
            ) : null
          }
        />
      </div>

      <SurfaceCard className="gap-3.5 px-4 py-5 md:px-6 lg:flex-1">
        <div
          role="group"
          aria-label="Category"
          className="flex flex-wrap gap-2"
        >
          {filters.map((entry) => (
            <button
              key={entry.value}
              type="button"
              aria-pressed={filter === entry.value}
              onClick={() => setFilter(entry.value)}
              className={cn(
                'h-9 rounded-full border px-4 text-[13px] outline-none focus-visible:ring-3 focus-visible:ring-ring/25',
                filter === entry.value
                  ? 'border-primary bg-primary font-semibold text-primary-foreground'
                  : 'border-border bg-card font-medium hover:bg-muted',
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div role="table" aria-label="Recipes" className="flex flex-col">
          <div
            role="row"
            className={cn(
              'hidden gap-x-3 border-b border-border px-3 pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground xl:grid',
              columns,
            )}
          >
            <div role="columnheader">Menu item</div>
            <div role="columnheader">Recipe</div>
            <div role="columnheader">Ingredients</div>
            <div role="columnheader">Variants</div>
            <div role="columnheader" className="text-right">
              Cost per portion
            </div>
            <div role="columnheader" className="text-right">
              Menu price
            </div>
            <div role="columnheader" className="text-right">
              Food cost
            </div>
            <div role="columnheader" />
          </div>
          {rows.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-muted-foreground">
              No menu items match.
            </p>
          ) : (
            rows.map((item) => (
              <RecipeRow
                key={item.id}
                item={item}
                cost={recipeCost(item, byId)}
              />
            ))
          )}
        </div>

        <p className="mt-auto text-[12px] text-muted-foreground">
          Showing {rows.length} of {total} · cost per portion uses each
          ingredient’s latest purchase price
        </p>
      </SurfaceCard>
    </div>
  )
}
