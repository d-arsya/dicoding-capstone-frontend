import { Minus, Plus } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { ImageWithFallback } from '#/components/ui/image-with-fallback'
import { SearchInput } from '#/components/ui/input'
import type { MenuItem, PublicCatalog } from '#/lib/api/public-ordering'
import type { CartLine } from '../cart'
import { rupiah } from '../customer-format'

type MenuListProps = {
  categories: PublicCatalog['categories']
  lines: CartLine[]
  search: string
  activeCategory: string | null
  onSearchChange: (search: string) => void
  onCategoryChange: (categoryId: string) => void
  onSelect: (item: MenuItem) => void
}

export function MenuList({
  categories,
  lines,
  search,
  activeCategory,
  onSearchChange,
  onCategoryChange,
  onSelect,
}: MenuListProps) {
  const visibleItems = filterVisibleMenuItems(
    categories,
    search,
    activeCategory,
  )

  return (
    <>
      <SearchInput
        className="mt-4 h-12 shadow-[var(--shadow-soft)]"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Cari makanan atau minuman"
      />

      <div
        className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1"
        aria-label="Kategori menu"
      >
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            aria-pressed={activeCategory === category.id}
            className={`h-10 shrink-0 rounded-full border px-5 text-[12px] font-semibold ${
              activeCategory === category.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground'
            }`}
            onClick={() => onCategoryChange(category.id)}
          >
            {category.name}
          </button>
        ))}
      </div>

      {categories.length === 0 ? (
        <FeedbackState
          className="mt-5"
          title="Menu belum tersedia"
          description="Restoran belum menerbitkan menu aktif. Silakan minta bantuan staf."
        />
      ) : visibleItems.length === 0 ? (
        <FeedbackState
          className="mt-5"
          title="Menu tidak ditemukan"
          description="Coba kata kunci atau kategori lain."
        />
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {visibleItems.map((item) => (
            <MenuCard
              key={item.id}
              item={item}
              inCart={lines
                .filter((line) => line.menuItemId === item.id)
                .reduce((total, line) => total + line.quantity, 0)}
              onSelect={() => {
                if (item.effectiveAvailable) onSelect(item)
              }}
            />
          ))}
        </div>
      )}
    </>
  )
}

export function filterVisibleMenuItems(
  categories: PublicCatalog['categories'],
  search: string,
  activeCategory: string | null,
) {
  const query = search.trim().toLocaleLowerCase('id-ID')
  return categories
    .flatMap((category) => category.items)
    .filter((item) => {
      if (query) {
        return (
          item.name.toLocaleLowerCase('id-ID').includes(query) ||
          Boolean(item.description?.toLocaleLowerCase('id-ID').includes(query))
        )
      }
      return !activeCategory || item.categoryId === activeCategory
    })
}

type MenuCardProps = {
  item: MenuItem
  inCart: number
  onSelect: () => void
}

function MenuCard({ item, inCart, onSelect }: MenuCardProps) {
  return (
    <Card className="overflow-hidden shadow-none">
      <ImageWithFallback
        src={item.image?.url}
        alt={item.name}
        wrapperClassName="aspect-[4/3] w-full rounded-none"
      />
      <div className="flex min-h-36 flex-col p-3">
        <h2 className="line-clamp-2 text-[14px] font-bold">{item.name}</h2>
        <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-muted-foreground">
          {item.description || 'Dibuat segar untuk pesanan Anda.'}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <span>
            <span className="block text-[13px] font-bold">
              {rupiah.format(item.price)}
            </span>
            {inCart > 0 ? (
              <span className="text-[10px] font-semibold text-success-foreground">
                {inCart} di keranjang
              </span>
            ) : null}
          </span>
          <Button
            size="icon"
            className="size-9"
            disabled={!item.effectiveAvailable}
            aria-label={
              item.effectiveAvailable
                ? `Pilih ${item.name}`
                : `${item.name} sedang habis`
            }
            onClick={onSelect}
          >
            {item.effectiveAvailable ? <Plus /> : <Minus />}
          </Button>
        </div>
        {!item.effectiveAvailable ? (
          <span className="mt-2 rounded-full bg-danger-soft px-2 py-1 text-center text-[10px] font-bold text-danger-foreground">
            Sedang habis
          </span>
        ) : null}
      </div>
    </Card>
  )
}
