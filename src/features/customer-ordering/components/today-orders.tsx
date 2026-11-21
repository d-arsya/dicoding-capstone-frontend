import { ShoppingBag } from 'lucide-react'
import { Card } from '#/components/ui/card'
import type { PublicOrder } from '#/lib/api/public-ordering'
import { rupiah } from '../customer-format'

type TodayOrdersProps = {
  orders: PublicOrder[]
  onOpen: (trackingToken: string) => void
}

export function TodayOrders({ orders, onOpen }: TodayOrdersProps) {
  return (
    <Card className="mt-4 border-secondary/40 bg-secondary-soft p-4 shadow-none">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-[0.12em] text-secondary-foreground uppercase">
            Di perangkat ini
          </p>
          <h2 className="mt-1 text-[15px] font-bold">Pesanan hari ini</h2>
        </div>
        <ShoppingBag aria-hidden="true" className="size-5 text-secondary" />
      </div>
      <div className="mt-3 space-y-2">
        {orders.map((order) => (
          <button
            key={order.trackingToken}
            type="button"
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3 py-3 text-left"
            onClick={() => onOpen(order.trackingToken)}
          >
            <span className="min-w-0">
              <span className="block text-[12px] font-bold">
                {order.invoiceNumber}
              </span>
              <span className="mt-0.5 block text-[10px] text-muted-foreground">
                {order.tableName} · {order.items.length} item ·{' '}
                {rupiah.format(order.grandTotal)}
              </span>
            </span>
            <span className="shrink-0 text-[11px] font-semibold text-primary">
              Lihat
            </span>
          </button>
        ))}
      </div>
    </Card>
  )
}
