import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import {
  useIngredient,
  useStockBatches,
  useStockLedger,
} from '#/hooks/use-inventory'
import { InventoryLoadError, InventoryLoading } from './components/query-states'
import {
  formatDate,
  formatDateTime,
  stockLabels,
  unitLabels,
} from './inventory-format'
import { useInventorySession } from './use-inventory-session'

export function IngredientDetailPage({
  ingredientId,
}: {
  ingredientId: string
}) {
  const { tenantId } = useInventorySession()
  const ingredient = useIngredient(tenantId, ingredientId)
  const batches = useStockBatches(tenantId, {
    page: 1,
    limit: 100,
    ingredientId,
  })
  const ledger = useStockLedger(tenantId, { page: 1, limit: 100, ingredientId })
  if (ingredient.isPending || batches.isPending || ledger.isPending)
    return <InventoryLoading />
  if (ingredient.isError || batches.isError || ledger.isError)
    return (
      <InventoryLoadError
        onRetry={() => {
          void ingredient.refetch()
          void batches.refetch()
          void ledger.refetch()
        }}
      />
    )
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[
          { label: 'Gudang', to: '/inventory/warehouse' },
          { label: ingredient.data.name },
        ]}
        title={ingredient.data.name}
        subtitle={`Unit dasar ${unitLabels[ingredient.data.baseUnit]} · ${stockLabels[ingredient.data.stock.stockStatus]}`}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Batch FEFO</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {batches.data.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada batch.</p>
            ) : (
              batches.data.items.map((batch) => (
                <div
                  key={batch.id}
                  className="rounded-2xl border border-border p-4 text-sm"
                >
                  <div className="flex justify-between gap-3">
                    <strong>
                      {batch.remainingQuantity.toLocaleString('id-ID')}{' '}
                      {unitLabels[ingredient.data.baseUnit]}
                    </strong>
                    <Badge>{batch.status}</Badge>
                  </div>
                  <p className="mt-2 text-muted-foreground">
                    Kedaluwarsa: {formatDate(batch.expiresOn)}
                  </p>
                  <p className="text-muted-foreground">
                    Diterima: {formatDateTime(batch.receivedAt)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Ledger stok</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {ledger.data.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada pergerakan stok.
              </p>
            ) : (
              ledger.data.items.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-border p-4 text-sm"
                >
                  <div className="flex justify-between gap-3">
                    <strong>{entry.movementType}</strong>
                    <span
                      className={
                        entry.quantityDelta >= 0
                          ? 'text-success'
                          : 'text-destructive'
                      }
                    >
                      {entry.quantityDelta > 0 ? '+' : ''}
                      {entry.quantityDelta.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="mt-2 text-muted-foreground">
                    {entry.sourceType} · {formatDateTime(entry.effectiveAt)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
