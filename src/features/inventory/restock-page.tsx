import { Link } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { useIngredients } from '#/hooks/use-inventory'
import { RestockForecastAnalyticsPanel } from './components/inventory-analytics-charts'
import { WeeklyForecast } from './components/weekly-forecast'
import { InventoryLoadError, InventoryLoading } from './components/query-states'
import { stockLabels, unitLabels } from './inventory-format'
import { useInventorySession } from './use-inventory-session'

export function RestockPage() {
  const { tenantId } = useInventorySession()
  const low = useIngredients(tenantId, {
    page: 1,
    limit: 100,
    stockStatus: 'low_stock',
    isActive: 'true',
  })
  const out = useIngredients(tenantId, {
    page: 1,
    limit: 100,
    stockStatus: 'out_of_stock',
    isActive: 'true',
  })
  if (low.isPending || out.isPending) return <InventoryLoading />
  if (low.isError || out.isError)
    return (
      <InventoryLoadError
        onRetry={() => {
          void low.refetch()
          void out.refetch()
        }}
      />
    )
  const items = [...out.data.items, ...low.data.items]
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: 'Restock' }]}
        title="Kebutuhan restock"
        subtitle="Daftar berdasarkan status stok backend, dilengkapi simulasi Forecasting ML 7 hari & Safety Stock."
        actions={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link to="/inventory/restock/drafts" />}
          >
            Draf restock
          </Button>
        }
      />
      <WeeklyForecast tenantId={tenantId} />
      <RestockForecastAnalyticsPanel
        criticalItems={items}
        tenantId={tenantId}
      />
      {items.length === 0 ? (
        <FeedbackState
          title="Stok masih aman"
          description="Tidak ada bahan aktif yang menipis atau habis."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((ingredient) => (
            <Card key={ingredient.id}>
              <CardHeader className="flex-row justify-between">
                <CardTitle>{ingredient.name}</CardTitle>
                <Badge
                  variant={
                    ingredient.stock.stockStatus === 'out_of_stock'
                      ? 'danger'
                      : 'warning'
                  }
                >
                  {stockLabels[ingredient.stock.stockStatus]}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold">
                  {ingredient.stock.validQuantity.toLocaleString('id-ID')}{' '}
                  {unitLabels[ingredient.baseUnit]}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Batas minimum{' '}
                  {ingredient.lowStockThreshold.toLocaleString('id-ID')}{' '}
                  {unitLabels[ingredient.baseUnit]}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
