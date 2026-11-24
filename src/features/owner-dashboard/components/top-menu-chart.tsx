import { useState } from 'react'
import type { ReportingOverview } from '#/lib/api/reporting'
import { cn } from '#/lib/utils'
import { integer, rupiah } from '../reporting-format'

type TopMenuChartProps = {
  items: ReportingOverview['topItems']
  totalSalesBeforeTax: number
}

export function TopMenuChart({
  items,
  totalSalesBeforeTax,
}: TopMenuChartProps) {
  const [sortBy, setSortBy] = useState<'quantity' | 'revenue'>('quantity')

  const sorted = [...items].sort((a, b) =>
    sortBy === 'quantity'
      ? b.quantity - a.quantity || b.salesBeforeTax - a.salesBeforeTax
      : b.salesBeforeTax - a.salesBeforeTax || b.quantity - a.quantity,
  )

  const maxQuantity = Math.max(1, ...sorted.map((item) => item.quantity))
  const maxRevenue = Math.max(1, ...sorted.map((item) => item.salesBeforeTax))

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          Kontribusi Pareto Top {sorted.length}
        </span>
        <div
          className="inline-flex rounded-xl bg-muted p-0.5 text-[11px]"
          role="group"
          aria-label="Urutan menu terlaris"
        >
          <button
            type="button"
            onClick={() => setSortBy('quantity')}
            className={cn(
              'rounded-lg px-2 py-0.5 font-medium transition-colors',
              sortBy === 'quantity'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Porsi
          </button>
          <button
            type="button"
            onClick={() => setSortBy('revenue')}
            className={cn(
              'rounded-lg px-2 py-0.5 font-medium transition-colors',
              sortBy === 'revenue'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Omzet
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {sorted.map((item, index) => {
          const widthPct =
            sortBy === 'quantity'
              ? Math.round((item.quantity / maxQuantity) * 100)
              : Math.round((item.salesBeforeTax / maxRevenue) * 100)
          const revenueSharePct =
            totalSalesBeforeTax > 0
              ? Math.round((item.salesBeforeTax / totalSalesBeforeTax) * 1000) /
                10
              : 0

          return (
            <div
              key={`${item.menuItemId}-${item.menuName}`}
              className="space-y-1"
            >
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate font-semibold">
                  {index + 1}. {item.menuName}
                </span>
                <span className="shrink-0 font-bold">
                  {sortBy === 'quantity'
                    ? `${integer.format(item.quantity)} porsi`
                    : rupiah.format(item.salesBeforeTax)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.max(8, widthPct)}%`,
                    backgroundColor:
                      index === 0
                        ? 'var(--chart-1)'
                        : index === 1
                          ? 'var(--chart-2)'
                          : 'var(--chart-4)',
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>
                  {sortBy === 'quantity'
                    ? rupiah.format(item.salesBeforeTax)
                    : `${integer.format(item.quantity)} terjual`}
                </span>
                <span>
                  {revenueSharePct.toLocaleString('id-ID')}% dari total omzet
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
