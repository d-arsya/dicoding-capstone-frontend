import { CheckCircle2, MessageSquareWarning } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { useActiveComplaints, useHandleComplaint } from '#/hooks/use-complaints'
import { apiErrorMessage } from '#/lib/api/errors'
import { COMPLAINT_CATEGORY_LABEL, minutesAgo } from '../complaint-copy'

type ComplaintAlertsProps = {
  tenantId: string
}

/**
 * Keluhan pelanggan dari asisten chat: hanya meja dan kategori. Ringkasan
 * keluhan hanya untuk Owner dan Admin di halaman Ulasan.
 */
export function ComplaintAlerts({ tenantId }: ComplaintAlertsProps) {
  const complaints = useActiveComplaints(tenantId)
  const handle = useHandleComplaint(tenantId)
  const items = complaints.data ?? []
  if (!items.length) return null
  return (
    <section
      aria-label="Keluhan pelanggan"
      aria-live="polite"
      className="rounded-3xl border border-destructive/30 bg-danger-soft p-4 shadow-[var(--shadow-soft)]"
    >
      <div className="flex items-center gap-2 text-danger-foreground">
        <MessageSquareWarning className="size-5" />
        <h2 className="text-[14px] font-bold">
          Keluhan pelanggan ({items.length})
        </h2>
      </div>
      <p className="mt-1 text-[11px] text-danger-foreground/80">
        Dari asisten chat. Datangi mejanya, lalu tandai sudah ditangani.
      </p>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3"
          >
            <div>
              <p className="text-sm font-bold">
                {item.tableName} · {COMPLAINT_CATEGORY_LABEL[item.category]}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {minutesAgo(item.createdAt)}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              loading={handle.isPending && handle.variables === item.id}
              onClick={() =>
                handle.mutate(item.id, {
                  onSuccess: () =>
                    toast.success(
                      `Keluhan ${item.tableName} ditandai ditangani.`,
                    ),
                  onError: (error) =>
                    toast.error(
                      apiErrorMessage(error, 'Keluhan belum dapat ditandai.'),
                    ),
                })
              }
            >
              <CheckCircle2 /> Tandai ditangani
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
