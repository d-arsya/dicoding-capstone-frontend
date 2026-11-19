import { RefreshCw } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'

export function ReportLoading() {
  return (
    <div
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Memuat laporan"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <Skeleton key={index} className="h-36 rounded-3xl" />
      ))}
    </div>
  )
}

export function InvalidRange({ message }: { message: string }) {
  return (
    <FeedbackState
      variant="error"
      title="Rentang laporan tidak valid"
      description={message}
    />
  )
}

export function ReportError({
  message,
  retry,
}: {
  message: string
  retry: () => void
}) {
  return (
    <FeedbackState
      variant="error"
      title="Laporan belum dapat dimuat"
      description={message}
      action={
        <Button onClick={retry}>
          <RefreshCw /> Coba lagi
        </Button>
      }
    />
  )
}
