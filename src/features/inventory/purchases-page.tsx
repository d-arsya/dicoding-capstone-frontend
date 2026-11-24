import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField } from '#/components/ui/input'
import { TablePagination } from '#/components/ui/table'
import { usePurchases } from '#/hooks/use-inventory'
import type { PurchaseListInput } from '#/lib/api/inventory'
import { formatRupiah } from '#/lib/format'
import { PurchasesAnalyticsPanel } from './components/inventory-analytics-charts'
import { InventoryLoadError, InventoryLoading } from './components/query-states'
import { PAGE_SIZE, formatDate, purchaseLabels } from './inventory-format'
import { useInventorySession } from './use-inventory-session'

export function PurchasesPage() {
  const { tenantId, isAdmin } = useInventorySession()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const query = usePurchases(tenantId, {
    page,
    limit: PAGE_SIZE,
    status:
      status === 'all' ? undefined : (status as PurchaseListInput['status']),
    purchasedFrom: from || undefined,
    purchasedTo: to || undefined,
  })
  const filterBy = (setFilter: (value: string) => void) => (value: string) => {
    setFilter(value)
    setPage(1)
  }
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: 'Pembelian' }]}
        title="Pembelian bahan"
        subtitle="Draf dapat diubah, dibatalkan, atau diterima oleh Admin."
        actions={
          isAdmin ? (
            <Button
              nativeButton={false}
              render={<Link to="/inventory/purchases/new" />}
            >
              <Plus /> Pembelian baru
            </Button>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <DropdownField
            ariaLabel="Filter status"
            options={[
              { label: 'Semua status', value: 'all' },
              { label: 'Draf', value: 'draft' },
              { label: 'Diterima', value: 'received' },
              { label: 'Dibatalkan', value: 'cancelled' },
            ]}
            value={status}
            onValueChange={filterBy(setStatus)}
          />
          <InputField
            aria-label="Tanggal mulai"
            type="date"
            value={from}
            onChange={(event) => filterBy(setFrom)(event.target.value)}
          />
          <InputField
            aria-label="Tanggal akhir"
            type="date"
            value={to}
            onChange={(event) => filterBy(setTo)(event.target.value)}
          />
        </CardContent>
      </Card>
      {query.isPending ? (
        <InventoryLoading />
      ) : query.isError ? (
        <InventoryLoadError onRetry={() => void query.refetch()} />
      ) : query.data.items.length === 0 ? (
        <FeedbackState
          title="Belum ada pembelian"
          description="Pembelian yang sesuai filter akan tampil di sini."
        />
      ) : (
        <>
          <PurchasesAnalyticsPanel purchases={query.data.items} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {query.data.items.map((purchase) => (
              <Card key={purchase.id}>
                <CardHeader className="flex-row items-start justify-between">
                  <div>
                    <CardTitle>
                      {purchase.referenceNumber || 'Tanpa nomor referensi'}
                    </CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {purchase.supplierName || 'Tanpa pemasok'}
                    </p>
                  </div>
                  <Badge
                    variant={
                      purchase.status === 'received'
                        ? 'success'
                        : purchase.status === 'cancelled'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {purchaseLabels[purchase.status]}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm">
                    {formatDate(purchase.purchasedOn)} · {purchase.items.length}{' '}
                    bahan
                  </p>
                  <p className="text-lg font-bold">
                    {formatRupiah(purchase.totalCost)}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    nativeButton={false}
                    render={
                      <Link
                        to="/inventory/purchases/$purchaseId"
                        params={{ purchaseId: purchase.id }}
                      />
                    }
                  >
                    Lihat detail
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
      {query.data && query.data.meta.total > PAGE_SIZE ? (
        <TablePagination
          className="mt-5 border-t-0 px-0"
          currentPage={page}
          totalPages={Math.ceil(query.data.meta.total / PAGE_SIZE)}
          totalItems={query.data.meta.total}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          itemLabel="pembelian"
        />
      ) : null}
    </section>
  )
}
