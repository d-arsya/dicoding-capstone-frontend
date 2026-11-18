import { useMemo } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '#/lib/utils'

function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div className="relative w-full overflow-x-auto">
      <table
        className={cn('w-full text-left text-[13px]', className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return (
    <thead
      className={cn(
        'border-b border-border bg-[var(--surface-muted)] text-[11px] font-bold uppercase tracking-wider text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return (
    <tbody
      className={cn('divide-y divide-border bg-card', className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: ComponentProps<'tfoot'>) {
  return (
    <tfoot
      className={cn(
        'border-t border-border bg-[var(--surface-muted)] font-medium',
        className,
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return (
    <tr
      className={cn(
        'transition-colors hover:bg-muted/40 data-[state=selected]:bg-muted',
        className,
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      className={cn(
        'h-10 px-4 align-middle font-bold text-muted-foreground first:pl-5 last:pr-5',
        className,
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return (
    <td
      className={cn('px-4 py-3.5 align-middle first:pl-5 last:pr-5', className)}
      {...props}
    />
  )
}

function TableCaption({ className, ...props }: ComponentProps<'caption'>) {
  return (
    <caption
      className={cn('mt-4 text-[12px] text-muted-foreground', className)}
      {...props}
    />
  )
}

function TableCard({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-[var(--radius-2xl)] border border-border bg-card shadow-sm',
        className,
      )}
      {...props}
    />
  )
}

interface TableEmptyProps {
  icon?: ReactNode
  title: string
  description?: string | undefined
  className?: string
}

function TableEmpty({ icon, title, description, className }: TableEmptyProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-12 text-center text-muted-foreground',
        className,
      )}
    >
      {icon ? <div className="mb-2">{icon}</div> : null}
      <p className="font-semibold text-foreground">{title}</p>
      {description ? (
        <p className="mt-0.5 text-[12px] text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  )
}

/* =========================================================================
   PAGINATION COMPONENT (Pencil P02: Rgjoy)
   ========================================================================= */

interface TablePaginationProps {
  currentPage: number
  totalPages: number
  totalItems: number
  pageSize: number
  onPageChange: (page: number) => void
  itemLabel?: string
  className?: string
}

function TablePagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'items',
  className,
}: TablePaginationProps) {
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const endItem = Math.min(totalItems, currentPage * pageSize)

  // Generate page list matching Pencil P02: e.g. [1, 2, 3, '...', 16]
  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }

    const pages: Array<number | '...'> = []

    if (currentPage <= 3) {
      pages.push(1, 2, 3, '...', totalPages)
    } else if (currentPage >= totalPages - 2) {
      pages.push(1, '...', totalPages - 2, totalPages - 1, totalPages)
    } else {
      pages.push(1, '...', currentPage, '...', totalPages)
    }

    return pages
  }, [currentPage, totalPages])

  if (totalItems === 0) return null

  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-3 border-t border-border px-5 py-3 sm:flex-row sm:items-center',
        className,
      )}
    >
      {/* Info on Left (Pencil: "Showing 1–8 of 128 tenants") */}
      <p className="text-[12px] text-muted-foreground">
        Showing{' '}
        <span className="font-medium text-foreground">
          {startItem}–{endItem}
        </span>{' '}
        of <span className="font-medium text-foreground">{totalItems}</span>{' '}
        {itemLabel}
      </p>

      {/* Pages on Right (Pencil: 32x32 circular buttons) */}
      <div className="flex items-center gap-1 self-center sm:self-auto">
        {/* Prev Button */}
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Previous page"
          className="flex size-8 items-center justify-center rounded-full text-[13px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeft className="size-4" />
        </button>

        {/* Page Buttons */}
        {pageNumbers.map((p, idx) => {
          if (p === '...') {
            return (
              <span
                key={`ellipsis-${idx}`}
                className="flex size-8 items-center justify-center text-[12px] font-semibold text-muted-foreground"
              >
                …
              </span>
            )
          }

          const isActive = p === currentPage
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex size-8 items-center justify-center rounded-full text-[12px] font-semibold transition-all',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {p}
            </button>
          )
        })}

        {/* Next Button */}
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Next page"
          className="flex size-8 items-center justify-center rounded-full text-[13px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  TableCard,
  TableEmpty,
  TablePagination,
}
export type { TableEmptyProps, TablePaginationProps }
export { DataTable } from './data-table'
export type { DataTableProps } from './data-table'
