import { Badge } from '#/components/ui/badge'
import { cn } from '#/lib/utils'
import { expLabel, expTone, statusLabels } from '../inventory-model'
import type { StockStatus } from '../inventory-model'

const statusVariant = {
  'below-zero': 'danger',
  critical: 'danger',
  low: 'warning',
  safe: 'success',
} as const

interface StatusChipProps {
  status: StockStatus
  /** `sm` is the 24px chip used in compact previews. */
  size?: 'md' | 'sm'
  className?: string
}

/** Stock status pill: Safe / Low / Critical / Below zero. */
export function StatusChip({
  status,
  size = 'md',
  className,
}: StatusChipProps) {
  return (
    <Badge
      variant={statusVariant[status]}
      showDot={false}
      className={cn(
        size === 'md' ? 'h-[26px] px-2.5 text-[12px]' : 'h-6 px-2 text-[11px]',
        className,
      )}
    >
      {statusLabels[status]}
    </Badge>
  )
}

const expVariant = {
  expired: 'danger',
  warning: 'warning',
  safe: 'success',
} as const

/** "3 days left" pill, coloured by how close the EXP date is. */
export function ExpChip({
  expDate,
  className,
}: {
  expDate: string
  className?: string
}) {
  return (
    <Badge
      variant={expVariant[expTone(expDate)]}
      showDot={false}
      className={cn('h-6 px-2 text-[11px]', className)}
    >
      {expLabel(expDate)}
    </Badge>
  )
}
