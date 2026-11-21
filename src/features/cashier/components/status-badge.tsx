import { Badge } from '#/components/ui/badge'
import type { CashierOrder } from '#/lib/api/cashier-orders'
import { paymentLabel, statusLabel } from '../cashier-format'

type StatusBadgeProps = {
  status: CashierOrder['status']
  paymentStatus: CashierOrder['paymentStatus']
}

export function StatusBadge({ status, paymentStatus }: StatusBadgeProps) {
  const waiting =
    paymentStatus === 'pending_verification' || status === 'pending_payment'
  return (
    <Badge
      variant={
        status === 'voided' || status === 'expired'
          ? 'danger'
          : waiting
            ? 'warning'
            : status === 'delivered'
              ? 'success'
              : 'info'
      }
    >
      {waiting ? paymentLabel(paymentStatus) : statusLabel(status)}
    </Badge>
  )
}
