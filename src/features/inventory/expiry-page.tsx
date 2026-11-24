import { useMemo } from 'react'
import { PageHeader } from '#/components/layout/page-header'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { useIngredients, useStockBatches } from '#/hooks/use-inventory'
import type { StockBatch } from '#/lib/api/inventory'
import { ExpiryRiskAnalyticsPanel } from './components/inventory-analytics-charts'
import { InventoryLoadError, InventoryLoading } from './components/query-states'
import { formatDate } from './inventory-format'
import { useInventorySession } from './use-inventory-session'

export function ExpiryPage() {
  const { tenantId } = useInventorySession()
  const expired = useStockBatches(tenantId, {
    page: 1,
    limit: 100,
    status: 'expired',
  })
  const upcoming = useStockBatches(tenantId, {
    page: 1,
    limit: 100,
    status: 'available',
    expiringWithinDays: 30,
  })
  const ingredients = useIngredients(tenantId, { page: 1, limit: 100 })
  const ingredientNames = useMemo(
    () =>
      new Map(
        ingredients.data?.items.map((item) => [item.id, item.name]) ?? [],
      ),
    [ingredients.data],
  )
  if (expired.isPending || upcoming.isPending || ingredients.isPending)
    return <InventoryLoading />
  if (expired.isError || upcoming.isError || ingredients.isError)
    return (
      <InventoryLoadError
        onRetry={() => {
          void expired.refetch()
          void upcoming.refetch()
          void ingredients.refetch()
        }}
      />
    )
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: 'Kedaluwarsa' }]}
        title="Kedaluwarsa"
        subtitle="Batch ini hanya dapat dilihat; backend belum menyediakan aksi discard."
      />
      <ExpiryRiskAnalyticsPanel
        expiredBatches={expired.data.items}
        upcomingBatches={upcoming.data.items}
        ingredientNames={ingredientNames}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <BatchList
          title="Sudah kedaluwarsa"
          items={expired.data.items}
          ingredientNames={ingredientNames}
        />
        <BatchList
          title="Akan kedaluwarsa (30 hari)"
          items={upcoming.data.items}
          ingredientNames={ingredientNames}
        />
      </div>
    </section>
  )
}

type BatchListProps = {
  title: string
  items: StockBatch[]
  ingredientNames: Map<string, string>
}

function BatchList({ title, items, ingredientNames }: BatchListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tidak ada batch.</p>
        ) : (
          items.map((batch) => (
            <div
              key={batch.id}
              className="rounded-2xl border border-border p-4 text-sm"
            >
              <div className="flex justify-between gap-3">
                <strong>
                  {ingredientNames.get(batch.ingredientId) ?? 'Bahan'}
                </strong>
                <span>{batch.remainingQuantity.toLocaleString('id-ID')}</span>
              </div>
              <p className="mt-2 text-muted-foreground">
                Kedaluwarsa: {formatDate(batch.expiresOn)}
              </p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
