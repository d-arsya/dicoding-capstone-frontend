import { RefreshCw } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import { cn } from '#/lib/utils'

type InventoryLoadingProps = {
  count?: number | undefined
  className?: string | undefined
}

export function InventoryLoading({
  count = 3,
  className,
}: InventoryLoadingProps) {
  return (
    <div
      className={cn('grid gap-3 sm:grid-cols-2 lg:grid-cols-3', className)}
      aria-label="Memuat data"
    >
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-32 rounded-3xl" />
      ))}
    </div>
  )
}

type InventoryLoadErrorProps = {
  onRetry: () => void
  title?: string | undefined
}

export function InventoryLoadError({
  onRetry,
  title = 'Data belum dapat dimuat',
}: InventoryLoadErrorProps) {
  return (
    <FeedbackState
      variant="error"
      title={title}
      description="Periksa koneksi lalu coba lagi."
      action={
        <Button onClick={onRetry}>
          <RefreshCw /> Coba lagi
        </Button>
      }
    />
  )
}
