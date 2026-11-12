import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Menu } from '@base-ui/react/menu'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { FloatingToast } from '#/components/ui/floating-toast'
import { cn } from '#/lib/utils'
import bookOpenIcon from '../assets/book-open-16.svg'
import chatIcon from '../assets/chat-14.svg'
import chevronDownIcon from '../assets/chevron-down-16.svg'
import plusIcon from '../assets/plus-20-light.svg'
import refreshIcon from '../assets/refresh-14.svg'
import searchIcon from '../assets/search-18.svg'
import warningLargeIcon from '../assets/warning-20.svg'
import warningIcon from '../assets/warning-14.svg'
import { SettingsPageHeader } from '../components/settings-page-header'
import { HideProductDialog } from './hide-product-dialog'
import { ProductListRow, productColumns } from './product-list-row'
import { PRODUCT_PAGE_SIZE, productCategories } from './products-fixtures'
import type { Product, ProductCategory } from './products-fixtures'
import { useProductsStore } from './products-store'

type CategoryFilter = 'All' | ProductCategory
type StatusFilter = 'all' | 'on-menu' | 'hidden' | 'no-recipe'

const statusOptions: readonly { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'on-menu', label: 'On menu' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'no-recipe', label: 'No recipe' },
]

function matchesStatus(product: Product, status: StatusFilter): boolean {
  if (status === 'on-menu') return product.onMenu
  if (status === 'hidden') return !product.onMenu
  if (status === 'no-recipe') return !product.hasRecipe
  return true
}

function StatCard({
  label,
  value,
  children,
}: {
  label: string
  value: number
  children?: ReactNode
}) {
  return (
    <SurfaceCard className="flex-row items-center gap-3 rounded-[var(--radius-xl)] px-5 py-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className="text-[22px] font-bold">{value}</p>
      </div>
      {children}
    </SurfaceCard>
  )
}

export function ProductsPage() {
  const products = useProductsStore((state) => state.products)
  const chatbot = useProductsStore((state) => state.chatbot)
  const recipeReminder = useProductsStore((state) => state.recipeReminder)
  const lastAddedId = useProductsStore((state) => state.lastAddedId)
  const notice = useProductsStore((state) => state.notice)
  const setOnMenu = useProductsStore((state) => state.setOnMenu)
  const dismissRecipeReminder = useProductsStore(
    (state) => state.dismissRecipeReminder,
  )
  const clearNotice = useProductsStore((state) => state.clearNotice)
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const [hiding, setHiding] = useState<Product | null>(null)

  const total = products.length
  const onMenu = products.filter((product) => product.onMenu).length
  const missingRecipe = products.filter((product) => !product.hasRecipe).length
  const reminderProduct = products.find(
    (product) => product.id === recipeReminder,
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return products.filter(
      (product) =>
        (category === 'All' || product.category === category) &&
        matchesStatus(product, status) &&
        (needle === '' ||
          product.name.toLowerCase().includes(needle) ||
          product.description.toLowerCase().includes(needle)),
    )
  }, [products, query, category, status])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PRODUCT_PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const visible = filtered.slice(
    (currentPage - 1) * PRODUCT_PAGE_SIZE,
    currentPage * PRODUCT_PAGE_SIZE,
  )

  const categories: readonly CategoryFilter[] = ['All', ...productCategories]
  const countFor = (option: CategoryFilter) =>
    option === 'All'
      ? total
      : products.filter((product) => product.category === option).length

  function toggleMenu(product: Product, next: boolean) {
    if (next) setOnMenu(product.id, true)
    else setHiding(product)
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <SettingsPageHeader
        crumbs={[{ label: 'Settings' }, { label: 'Products' }]}
        title="Products"
        actions={
          <>
            {chatbot.syncing ? (
              <span className="flex h-8 items-center gap-2 rounded-full bg-info-soft px-3.5 text-[12px] font-semibold whitespace-nowrap text-info-foreground">
                <img src={refreshIcon} alt="" width={14} height={14} />
                Updating chatbot menu…
              </span>
            ) : (
              <span className="flex h-[34px] items-center gap-2 rounded-full border border-border bg-card px-[15px] text-[12px] whitespace-nowrap text-muted-foreground">
                <img src={chatIcon} alt="" width={14} height={14} />
                Chatbot menu up to date · {chatbot.updatedAt}
              </span>
            )}
            <Button
              onClick={() => void navigate({ to: '/settings/products/new' })}
              className="gap-2 pl-5"
            >
              <img src={plusIcon} alt="" width={20} height={20} />
              Add Product
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="All products" value={total} />
        <StatCard label="On the menu" value={onMenu} />
        <StatCard label="Missing a recipe" value={missingRecipe}>
          {missingRecipe > 0 ? (
            <span className="flex h-7 items-center gap-1.5 rounded-full bg-warning-soft px-3 text-[12px] font-semibold whitespace-nowrap text-warning-foreground">
              <img src={warningIcon} alt="" width={14} height={14} />
              Stock won’t deduct
            </span>
          ) : null}
        </StatCard>
      </div>

      <SurfaceCard className="flex-1 gap-3.5 px-4 py-5 md:px-6">
        {reminderProduct ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[var(--radius-xl)] bg-secondary-soft py-3 pr-3 pl-4">
            <img src={warningLargeIcon} alt="" width={20} height={20} />
            <p className="min-w-0 flex-1 basis-60 text-[13px] leading-[1.45]">
              <strong className="font-bold">
                {reminderProduct.name} has no recipe yet.
              </strong>{' '}
              Stock won’t deduct when it sells until you set one.
            </p>
            <Button className="h-10 gap-1.5 px-[18px] text-[13px]">
              <img src={bookOpenIcon} alt="" width={16} height={16} />
              Set Recipe
            </Button>
            <Button
              variant="ghost"
              onClick={dismissRecipeReminder}
              className="h-10 px-3.5 text-[13px]"
            >
              Later
            </Button>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full md:w-80">
            <img
              src={searchIcon}
              alt=""
              width={18}
              height={18}
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
            />
            <input
              type="search"
              aria-label="Search products"
              placeholder="Search products"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              className="h-11 w-full rounded-full border border-border bg-card pr-[17px] pl-[45px] text-[13px] outline-none placeholder:text-[var(--text-disabled)] focus:border-primary"
            />
          </div>
          <div
            role="group"
            aria-label="Filter by category"
            className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto"
          >
            {categories.map((option) => {
              const active = option === category
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setCategory(option)
                    setPage(1)
                  }}
                  className={cn(
                    'h-9 shrink-0 rounded-full px-4 text-[13px] whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/25',
                    active
                      ? 'bg-primary font-semibold text-primary-foreground'
                      : 'border border-border bg-card font-medium hover:bg-muted',
                  )}
                >
                  {option} · {countFor(option)}
                </button>
              )
            })}
          </div>
          <Menu.Root>
            <Menu.Trigger className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card pr-[15px] pl-[17px] text-[13px] font-medium whitespace-nowrap outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25">
              Status:{' '}
              {statusOptions.find((option) => option.value === status)?.label}
              <img src={chevronDownIcon} alt="" width={16} height={16} />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner align="end" sideOffset={6} className="z-50">
                <Menu.Popup className="min-w-40 rounded-[var(--radius-lg)] bg-card p-1.5 shadow-[0_10px_15px_rgb(34_46_80/0.15)] outline-none">
                  {statusOptions.map((option) => (
                    <Menu.Item
                      key={option.value}
                      onClick={() => {
                        setStatus(option.value)
                        setPage(1)
                      }}
                      className={cn(
                        'flex h-10 cursor-pointer items-center rounded-[var(--radius-md)] px-3 text-[13px] outline-none data-[highlighted]:bg-muted',
                        option.value === status
                          ? 'font-semibold'
                          : 'font-medium',
                      )}
                    >
                      {option.label}
                    </Menu.Item>
                  ))}
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </div>

        <div role="table" aria-label="Products" className="flex flex-col">
          <div
            role="row"
            className={cn(
              'hidden gap-x-4 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground lg:grid',
              productColumns,
            )}
          >
            <div role="columnheader">Product</div>
            <div role="columnheader">Category</div>
            <div role="columnheader">Price</div>
            <div role="columnheader">Options</div>
            <div role="columnheader">Recipe (BOM)</div>
            <div role="columnheader">On menu</div>
            <div role="columnheader" />
          </div>
          {visible.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-muted-foreground">
              No products match these filters.
            </p>
          ) : (
            visible.map((product) => (
              <ProductListRow
                key={product.id}
                product={product}
                isNew={product.id === lastAddedId}
                onEdit={() =>
                  void navigate({
                    to: '/settings/products/$productId',
                    params: { productId: product.id },
                  })
                }
                onToggleMenu={(next) => toggleMenu(product, next)}
              />
            ))
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12px] text-muted-foreground">
            Showing {visible.length} of {filtered.length} products
          </p>
          {pageCount > 1 ? (
            <nav aria-label="Pages" className="flex gap-1.5">
              {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                (number) => (
                  <button
                    key={number}
                    type="button"
                    aria-current={number === currentPage ? 'page' : undefined}
                    onClick={() => setPage(number)}
                    className={cn(
                      'flex size-8 items-center justify-center rounded-full text-[12px] outline-none focus-visible:ring-3 focus-visible:ring-ring/25',
                      number === currentPage
                        ? 'bg-primary font-semibold text-primary-foreground'
                        : 'border border-border bg-card font-medium hover:bg-muted',
                    )}
                  >
                    {number}
                  </button>
                ),
              )}
            </nav>
          ) : null}
        </div>
      </SurfaceCard>

      <HideProductDialog
        open={hiding !== null}
        onOpenChange={(open) => {
          if (!open) setHiding(null)
        }}
        productName={hiding?.name ?? ''}
        onConfirm={() => {
          if (hiding) setOnMenu(hiding.id, false)
          setHiding(null)
        }}
      />
      <FloatingToast
        open={notice !== null}
        title={notice?.title ?? ''}
        description={notice?.description}
        onDismiss={clearNotice}
      />
    </div>
  )
}
