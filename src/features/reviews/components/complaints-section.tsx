import { useState } from 'react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import { COMPLAINT_CATEGORY_LABEL } from '#/features/cashier/complaint-copy'
import { Panel } from '#/features/owner-dashboard/components/report-blocks'
import { dateTime, integer } from '#/features/owner-dashboard/reporting-format'
import { useComplaints, useComplaintsSummary } from '#/hooks/use-complaints'
import type { ComplaintCategory, ComplaintStatus } from '#/lib/api/complaints'
import { apiErrorMessage } from '#/lib/api/errors'
import { cn } from '#/lib/utils'

const CATEGORIES = Object.keys(COMPLAINT_CATEGORY_LABEL) as ComplaintCategory[]
const PAGE_SIZE = 10

/**
 * Keluhan dari asisten chat untuk Owner dan Admin tenant, berdampingan dengan
 * ulasan tetapi tidak digabung ke sentimen.
 */
export function ComplaintsSection({ tenantId }: { tenantId: string }) {
  const [category, setCategory] = useState<ComplaintCategory | null>(null)
  const [status, setStatus] = useState<ComplaintStatus | null>(null)
  const [page, setPage] = useState(1)
  const summary = useComplaintsSummary(tenantId)
  const list = useComplaints(tenantId, {
    page,
    pageSize: PAGE_SIZE,
    ...(category ? { category } : {}),
    ...(status ? { status } : {}),
  })
  const pages = list.data
    ? Math.max(1, Math.ceil(list.data.meta.total / PAGE_SIZE))
    : 1

  const filter = (active: boolean, label: string, onClick: () => void) => (
    <button
      key={label}
      type="button"
      aria-pressed={active}
      onClick={() => {
        onClick()
        setPage(1)
      }}
      className={cn(
        'rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors',
        active
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted text-muted-foreground hover:text-foreground',
      )}
    >
      {label}
    </button>
  )

  return (
    <Panel
      title="Keluhan dari asisten chat"
      meta={
        summary.data
          ? `${integer.format(summary.data.total)} keluhan · ${integer.format(summary.data.active)} belum ditangani · 30 hari terakhir`
          : '30 hari terakhir'
      }
    >
      {summary.data ? (
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((key) => (
            <Badge
              key={key}
              variant={summary.data.byCategory[key] ? 'danger' : 'neutral'}
            >
              {COMPLAINT_CATEGORY_LABEL[key]}: {summary.data.byCategory[key]}
            </Badge>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {filter(category === null, 'Semua kategori', () => setCategory(null))}
        {CATEGORIES.map((key) =>
          filter(category === key, COMPLAINT_CATEGORY_LABEL[key], () =>
            setCategory(key),
          ),
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {filter(status === null, 'Semua status', () => setStatus(null))}
        {filter(status === 'baru', 'Belum ditangani', () => setStatus('baru'))}
        {filter(status === 'ditangani', 'Sudah ditangani', () =>
          setStatus('ditangani'),
        )}
      </div>

      {list.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : list.isError ? (
        <FeedbackState
          variant="error"
          title="Keluhan belum dapat dimuat"
          description={apiErrorMessage(list.error, 'Coba lagi sebentar.')}
          action={
            <Button variant="outline" onClick={() => void list.refetch()}>
              Coba lagi
            </Button>
          }
        />
      ) : list.data.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum ada keluhan pada filter ini.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {list.data.data.map((item) => (
            <li key={item.id} className="space-y-1 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold">
                  {item.tableName} · {COMPLAINT_CATEGORY_LABEL[item.category]}
                </p>
                <Badge variant={item.status === 'baru' ? 'warning' : 'success'}>
                  {item.status === 'baru' ? 'Belum ditangani' : 'Ditangani'}
                </Badge>
              </div>
              <p className="text-sm">{item.summary}</p>
              <p className="text-[11px] text-muted-foreground">
                {dateTime(item.createdAt)}
                {item.handledAt
                  ? ` · ditangani ${dateTime(item.handledAt)}${item.handledByName ? ` oleh ${item.handledByName}` : ''}`
                  : ''}
              </p>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Sebelumnya
          </Button>
          <span className="text-muted-foreground">
            Halaman {page} dari {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            Berikutnya
          </Button>
        </div>
      ) : null}
    </Panel>
  )
}
