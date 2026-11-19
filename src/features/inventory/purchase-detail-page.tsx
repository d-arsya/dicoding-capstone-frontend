import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import {
  useCancelPurchase,
  usePurchase,
  useReceivePurchase,
} from '#/hooks/use-inventory'
import { apiErrorMessage } from '#/lib/api/errors'
import { formatRupiah } from '#/lib/format'
import { PurchaseEditor } from './components/purchase-editor'
import { InventoryLoadError, InventoryLoading } from './components/query-states'
import { formatDate, purchaseLabels } from './inventory-format'
import { useInventorySession } from './use-inventory-session'

type PurchaseDetailPageProps = {
  purchaseId: string
  saved?: true | undefined
}

export function PurchaseDetailPage({ purchaseId }: PurchaseDetailPageProps) {
  const { tenantId, isAdmin } = useInventorySession()
  const [editing, setEditing] = useState(false)
  const [receivedAt] = useState(() => new Date().toISOString())
  const purchase = usePurchase(tenantId, purchaseId)
  const cancel = useCancelPurchase(tenantId, purchaseId)
  const receive = useReceivePurchase(tenantId, purchaseId)
  if (purchase.isPending) return <InventoryLoading />
  if (purchase.isError)
    return <InventoryLoadError onRetry={() => void purchase.refetch()} />
  if (editing)
    return (
      <section className="space-y-5">
        <PageHeader
          crumbs={[
            { label: 'Pembelian', to: '/inventory/purchases' },
            { label: 'Edit draf' },
          ]}
          title="Edit pembelian"
          actions={
            <Button variant="outline" onClick={() => setEditing(false)}>
              Batal edit
            </Button>
          }
        />
        <PurchaseEditor
          purchase={purchase.data}
          onSaved={() => setEditing(false)}
        />
      </section>
    )
  const data = purchase.data
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[
          { label: 'Pembelian', to: '/inventory/purchases' },
          { label: data.referenceNumber || data.id.slice(0, 8) },
        ]}
        title={data.referenceNumber || 'Detail pembelian'}
        titleAdornment={
          <Badge
            variant={
              data.status === 'received'
                ? 'success'
                : data.status === 'cancelled'
                  ? 'danger'
                  : 'warning'
            }
          >
            {purchaseLabels[data.status]}
          </Badge>
        }
        subtitle={`${data.supplierName || 'Tanpa pemasok'} · ${formatDate(data.purchasedOn)}`}
        actions={
          isAdmin && data.status === 'draft' ? (
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Edit
              </Button>
              <Button
                variant="destructive"
                loading={cancel.isPending}
                onClick={() =>
                  cancel.mutate(undefined, {
                    onSuccess: () => toast.success('Pembelian dibatalkan.'),
                    onError: (error) =>
                      toast.error(
                        apiErrorMessage(error, 'Pembelian gagal dibatalkan.'),
                      ),
                  })
                }
              >
                Batalkan
              </Button>
              <Button
                loading={receive.isPending}
                onClick={() =>
                  receive.mutate(receivedAt, {
                    onSuccess: () =>
                      toast.success('Pembelian diterima dan stok diperbarui.'),
                    onError: (error) =>
                      toast.error(
                        apiErrorMessage(error, 'Pembelian gagal diterima.'),
                      ),
                  })
                }
              >
                Terima stok
              </Button>
            </>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="space-y-3">
          {data.items.map((item) => (
            <div
              key={item.id}
              className="grid gap-2 rounded-2xl border border-border p-4 text-sm sm:grid-cols-[1fr_auto_auto]"
            >
              <div>
                <strong>{item.ingredientName}</strong>
                <p className="text-muted-foreground">
                  Kedaluwarsa: {formatDate(item.expiresOn)}
                </p>
              </div>
              <span>
                {item.quantity.toLocaleString('id-ID')} {item.baseUnit}
              </span>
              <strong>{formatRupiah(item.totalCost)}</strong>
            </div>
          ))}
          <div className="flex justify-between border-t border-border pt-4 text-lg font-bold">
            <span>Total</span>
            <span>{formatRupiah(data.totalCost)}</span>
          </div>
          {data.note ? (
            <p className="text-sm text-muted-foreground">
              Catatan: {data.note}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </section>
  )
}
