import { Switch } from '#/components/ui/switch'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import checkIcon from '../assets/check-14.svg'
import cupIcon from '../assets/cup-20.svg'
import pencilIcon from '../assets/pencil-16.svg'
import utensilsIcon from '../assets/utensils-20.svg'
import utensilsMutedIcon from '../assets/utensils-20-muted.svg'
import warningIcon from '../assets/warning-14.svg'
import { groupLabel } from './products-fixtures'
import type { Product } from './products-fixtures'

/** Column template shared by the table header and the rows (≥ lg). */
export const productColumns =
  'lg:grid-cols-[minmax(0,2.6fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,0.8fr)_36px]'

interface ProductListRowProps {
  product: Product
  isNew: boolean
  onEdit: () => void
  onToggleMenu: (onMenu: boolean) => void
}

function RecipePill({ hasRecipe }: { hasRecipe: boolean }) {
  return (
    <span
      className={cn(
        'flex h-[26px] w-fit items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap',
        hasRecipe
          ? 'bg-success-soft text-success-foreground'
          : 'bg-warning-soft text-warning-foreground',
      )}
    >
      <img
        src={hasRecipe ? checkIcon : warningIcon}
        alt=""
        width={14}
        height={14}
      />
      {hasRecipe ? 'Set' : 'No recipe'}
    </span>
  )
}

function EditButton({ name, onEdit }: { name: string; onEdit: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Edit ${name}`}
      onClick={onEdit}
      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-card outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
    >
      <img src={pencilIcon} alt="" width={16} height={16} />
    </button>
  )
}

function ProductIdentity({
  product,
  isNew,
}: {
  product: Product
  isNew: boolean
}) {
  const icon = !product.onMenu
    ? utensilsMutedIcon
    : product.category === 'Coffee'
      ? cupIcon
      : utensilsIcon

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)]',
          product.onMenu ? 'bg-[var(--primary-soft)]' : 'bg-muted',
        )}
      >
        <img src={icon} alt="" width={20} height={20} />
      </span>
      <div className="flex min-w-0 flex-col">
        <p className="flex items-center gap-1.5 text-[15px] font-semibold">
          <span className="truncate">{product.name}</span>
          {isNew ? (
            <span className="rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-bold tracking-[1.5px] text-success-foreground">
              NEW
            </span>
          ) : null}
          {product.onMenu ? null : (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold tracking-[1.5px]">
              HIDDEN
            </span>
          )}
        </p>
        <p className="truncate text-[12px] text-muted-foreground">
          {product.description}
        </p>
      </div>
    </div>
  )
}

export function ProductListRow({
  product,
  isNew,
  onEdit,
  onToggleMenu,
}: ProductListRowProps) {
  const options = groupLabel(product.options.length)
  const menuSwitch = (
    <Switch
      checked={product.onMenu}
      onCheckedChange={onToggleMenu}
      aria-label={`${product.name} on menu`}
    />
  )

  return (
    <div
      role="row"
      className={cn(
        'border-b border-border py-3 last:border-b-0 lg:py-2',
        !product.onMenu && '-mx-3 rounded-[var(--radius-md)] bg-muted/60 px-3',
      )}
    >
      {/* Tablet / phone: a stacked card row. */}
      <div className="flex flex-col gap-2.5 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <ProductIdentity product={product} isNew={isNew} />
          <EditButton name={product.name} onEdit={onEdit} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-14 text-[13px]">
          <span>{product.category}</span>
          <span className="font-semibold">{formatRupiah(product.price)}</span>
          <span
            className={cn(
              product.options.length === 0 && 'text-muted-foreground',
            )}
          >
            {options}
          </span>
          <RecipePill hasRecipe={product.hasRecipe} />
          <span className="ml-auto">{menuSwitch}</span>
        </div>
      </div>

      {/* Desktop: table columns. */}
      <div
        className={cn(
          'hidden items-center gap-x-4 text-[13px] lg:grid',
          productColumns,
        )}
      >
        <ProductIdentity product={product} isNew={isNew} />
        <p>{product.category}</p>
        <p className="font-semibold">{formatRupiah(product.price)}</p>
        <p
          className={cn(
            product.options.length === 0 && 'text-muted-foreground',
          )}
        >
          {options}
        </p>
        <RecipePill hasRecipe={product.hasRecipe} />
        <div>{menuSwitch}</div>
        <EditButton name={product.name} onEdit={onEdit} />
      </div>
    </div>
  )
}
