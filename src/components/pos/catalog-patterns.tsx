import type { ComponentProps, ReactNode } from 'react'
import { Coffee, Plus, UtensilsCrossed } from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { ImageWithFallback } from '#/components/ui/image-with-fallback'
import { QuantityStepper } from '#/components/ui/quantity-stepper'
import { cn } from '#/lib/utils'

interface ProductCardProps extends ComponentProps<'article'> {
  name: string
  price: string
  imageSrc: string
  imageAlt: string
  imageFallback?: ReactNode
  tag?: string
  onAdd?: () => void
}

function ProductCard({
  name,
  price,
  imageSrc,
  imageAlt,
  imageFallback,
  tag,
  onAdd,
  className,
  ...props
}: ProductCardProps) {
  return (
    <article
      className={cn(
        'flex w-full max-w-60 flex-col gap-3 rounded-[var(--radius-2xl)] border border-border bg-card p-3',
        className,
      )}
      {...props}
    >
      <ImageWithFallback
        src={imageSrc}
        alt={imageAlt}
        fallback={imageFallback}
        width="432"
        height="344"
        wrapperClassName="aspect-[1.25] rounded-[var(--radius-xl)]"
      />
      <div className="flex items-end gap-2 px-2 pb-1">
        <div className="min-w-0 flex-1">
          {tag ? (
            <Badge variant="accent" showDot={false} className="mb-2">
              {tag}
            </Badge>
          ) : null}
          <h3 className="truncate text-[14px] font-bold">{name}</h3>
          <p className="text-[13px] font-semibold text-muted-foreground">
            {price}
          </p>
        </div>
        <Button
          type="button"
          size="icon"
          variant="secondary"
          className="size-[34px]"
          aria-label={`Tambah ${name}`}
          onClick={onAdd}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
    </article>
  )
}

interface CategoryCardProps extends ComponentProps<'button'> {
  name: string
  count: number
  status?: string
  active?: boolean
  icon?: ReactNode
}

function CategoryCard({
  name,
  count,
  status = 'Tersedia',
  active = false,
  icon,
  className,
  ...props
}: CategoryCardProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'relative flex h-[170px] w-full max-w-[242px] overflow-hidden rounded-[var(--radius-xl)] border p-4 text-left',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card text-foreground',
        className,
      )}
      {...props}
    >
      <span className="relative z-10 flex h-full flex-col justify-between">
        <span
          className={cn(
            'w-fit rounded-xl border px-3 py-1 text-[11px] font-bold',
            active
              ? 'border-primary-foreground/40 text-primary-foreground'
              : 'border-success/30 bg-success-soft text-success-foreground',
          )}
        >
          {status}
        </span>
        <span>
          <span className="block text-[18px] font-extrabold">{name}</span>
          <span
            className={cn(
              'text-[12px]',
              active ? 'text-primary-foreground/70' : 'text-muted-foreground',
            )}
          >
            {count} item
          </span>
        </span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'absolute -right-9 -bottom-9 [&_svg]:size-[178px]',
          active ? 'text-primary-foreground/10' : 'text-primary/10',
        )}
      >
        {icon ??
          (active ? <Coffee /> : <UtensilsCrossed className="size-[178px]" />)}
      </span>
    </button>
  )
}

interface OrderLineProps extends ComponentProps<'article'> {
  name: string
  meta: string
  price: string
  imageSrc: string
  imageAlt: string
  imageFallback?: ReactNode
  quantity: number
  onQuantityChange: (quantity: number) => void
}

function OrderLine({
  name,
  meta,
  price,
  imageSrc,
  imageAlt,
  imageFallback,
  quantity,
  onQuantityChange,
  className,
  ...props
}: OrderLineProps) {
  return (
    <article
      className={cn(
        'flex w-full max-w-[340px] items-center gap-3 rounded-[var(--radius-xl)] border border-border bg-background p-2',
        className,
      )}
      {...props}
    >
      <ImageWithFallback
        src={imageSrc}
        alt={imageAlt}
        fallback={imageFallback}
        width="96"
        height="96"
        wrapperClassName="size-12 shrink-0 rounded-[var(--radius-lg)]"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-extrabold">
          {name}
        </span>
        <span className="block truncate text-[11px] text-muted-foreground">
          {meta}
        </span>
        <span className="block text-[12px] font-extrabold">{price}</span>
      </span>
      <QuantityStepper
        value={quantity}
        min={1}
        onValueChange={onQuantityChange}
        label={name}
      />
    </article>
  )
}

interface DiscountResultBarProps extends ComponentProps<'div'> {
  label: string
  description: string
  total: string
}

function DiscountResultBar({
  label,
  description,
  total,
  className,
  ...props
}: DiscountResultBarProps) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-4 rounded-[var(--radius-xl)] bg-primary p-4 text-primary-foreground sm:flex-row sm:items-center',
        className,
      )}
      {...props}
    >
      <span>
        <span className="block text-[12px] font-semibold text-secondary">
          {label}
        </span>
        <span className="block text-[11px] text-primary-foreground/70">
          {description}
        </span>
      </span>
      <span className="sm:text-right">
        <span className="block text-[11px] text-primary-foreground/70">
          Total baru
        </span>
        <span className="block text-[22px] font-bold">{total}</span>
      </span>
    </div>
  )
}

export { CategoryCard, DiscountResultBar, OrderLine, ProductCard }
export type {
  CategoryCardProps,
  DiscountResultBarProps,
  OrderLineProps,
  ProductCardProps,
}
