import { useState } from 'react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TablePagination,
  TableRow,
} from '#/components/ui/table'
import { COMPLAINT_CATEGORY_LABEL } from '#/features/cashier/complaint-copy'
import { Panel } from '#/features/owner-dashboard/components/report-blocks'
import { dateTime, integer } from '#/features/owner-dashboard/reporting-format'
import { useComplaints, useComplaintsSummary } from '#/hooks/use-complaints'
import type {
  ComplaintCategory,
  ComplaintHistoryItem,
  ComplaintStatus,
} from '#/lib/api/complaints'
import { apiErrorMessage } from '#/lib/api/errors'
import { cn } from '#/lib/utils'

const CATEGORIES = Object.keys(COMPLAINT_CATEGORY_LABEL) as ComplaintCategory[]
const PAGE_SIZE = 10

type ComplaintsSectionProps = {
  tenantId: string
}

/**
 * Keluhan dari asisten chat untuk Owner dan Admin tenant, berdampingan dengan
 * ulasan tetapi tidak digabung ke sentimen.
 */

export function ComplaintsSection({ tenantId }: ComplaintsSectionProps) {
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
        <FeedbackState
          title="Belum ada keluhan"
          description="Tidak ada keluhan pada filter ini dalam 30 hari terakhir."
        />
      ) : (
        <div>
          <ComplaintTable items={list.data.data} />
          <div className="grid gap-3 md:hidden">
            {list.data.data.map((item) => (
              <ComplaintCard key={item.id} item={item} />
            ))}
          </div>
          <TablePagination
            className="mt-3 border-t-0 px-0"
            currentPage={page}
            totalPages={pages}
            totalItems={list.data.meta.total}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="keluhan"
          />
        </div>
      )}
    </Panel>
  )
}

function StatusBadge({ item }: { item: ComplaintHistoryItem }) {
  return (
    <Badge variant={item.status === 'baru' ? 'warning' : 'success'}>
      {item.status === 'baru' ? 'Belum ditangani' : 'Ditangani'}
    </Badge>
  )
}

function handledText(item: ComplaintHistoryItem) {
  if (!item.handledAt) return '–'
  const by = item.handledByName ? ` oleh ${item.handledByName}` : ''
  return `${dateTime(item.handledAt)}${by}`
}

function ComplaintTable({ items }: { items: ComplaintHistoryItem[] }) {
  return (
    <TableCard className="hidden shadow-none md:block">
      <Table className="text-[12px]">
        <TableHeader>
          <TableRow>
            <TableHead>Waktu</TableHead>
            <TableHead>Meja</TableHead>
            <TableHead>Kategori</TableHead>
            <TableHead>Ringkasan</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Ditangani</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="whitespace-nowrap">
                {dateTime(item.createdAt)}
              </TableCell>
              <TableCell className="font-semibold">{item.tableName}</TableCell>
              <TableCell>{COMPLAINT_CATEGORY_LABEL[item.category]}</TableCell>
              <TableCell className="min-w-56 whitespace-normal">
                {item.summary}
              </TableCell>
              <TableCell>
                <StatusBadge item={item} />
              </TableCell>
              <TableCell className="text-muted-foreground">
                {handledText(item)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  )
}

function ComplaintCard({ item }: { item: ComplaintHistoryItem }) {
  return (
    <div className="space-y-1 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">
          {item.tableName} · {COMPLAINT_CATEGORY_LABEL[item.category]}
        </p>
        <StatusBadge item={item} />
      </div>
      <p className="text-sm">{item.summary}</p>
      <p className="text-[11px] text-muted-foreground">
        {dateTime(item.createdAt)} · ditangani {handledText(item)}
      </p>
    </div>
  )
}
