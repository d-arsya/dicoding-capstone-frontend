import { Badge } from '#/components/ui/badge'
import type { TenantStatus } from '#/lib/api/platform'

const statusLabels: Record<TenantStatus, string> = {
  active: 'Aktif',
  pending: 'Pending',
  inactive: 'Nonaktif',
}

const statusVariants: Record<TenantStatus, 'success' | 'warning' | 'danger'> = {
  active: 'success',
  pending: 'warning',
  inactive: 'danger',
}

export function TenantStatusBadge({ status }: { status: TenantStatus }) {
  return (
    <Badge variant={statusVariants[status]} showDot>
      {statusLabels[status]}
    </Badge>
  )
}
