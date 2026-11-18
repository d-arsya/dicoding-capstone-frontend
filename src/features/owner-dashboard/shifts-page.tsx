import { Badge } from '#/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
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
import { useReportingShifts } from '#/hooks/use-reporting'
import { apiErrorMessage } from '#/lib/api/errors'
import type { ReportingShift } from '#/lib/api/reporting'
import { MiniMetric } from './components/report-blocks'
import { ReportPage } from './components/report-page'
import {
  InvalidRange,
  ReportError,
  ReportLoading,
} from './components/report-states'
import { dateTime, rupiah } from './reporting-format'
import { resolveReportRange } from './reporting-search'
import type { ShiftReportSearch } from './reporting-search'

const PAGE_SIZE = 20

type ReportingShiftPageProps = {
  tenantId: string
  timezone: string
  search: ShiftReportSearch
  onSearchChange: (search: ShiftReportSearch) => void
}

export function ReportingShiftPage({
  tenantId,
  timezone,
  search,
  onSearchChange,
}: ReportingShiftPageProps) {
  const range = resolveReportRange(search, timezone)
  const periodSearch = {
    period: search.period,
    from: search.from,
    to: search.to,
  }
  const query = useReportingShifts(
    tenantId,
    { ...(range.input ?? {}), page: search.page, limit: PAGE_SIZE },
    !range.error,
  )
  const lastPage = Math.max(
    1,
    Math.ceil((query.data?.meta.total ?? 0) / PAGE_SIZE),
  )
  return (
    <ReportPage
      title="Riwayat Shift"
      subtitle="Hanya shift yang sudah ditutup dan direkonsiliasi."
      search={periodSearch}
      timezone={timezone}
      onSearchChange={(next) => onSearchChange({ ...next, page: 1 })}
      back
    >
      {range.error ? (
        <InvalidRange message={range.error} />
      ) : query.isPending ? (
        <ReportLoading />
      ) : query.isError ? (
        <ReportError
          message={apiErrorMessage(
            query.error,
            'Riwayat shift belum dapat dimuat.',
          )}
          retry={() => void query.refetch()}
        />
      ) : query.data.items.length === 0 ? (
        <FeedbackState
          title="Belum ada shift ditutup"
          description="Ubah periode atau tutup shift aktif untuk melihat rekonsiliasi."
        />
      ) : (
        <div>
          <ShiftTable shifts={query.data.items} />
          <div className="grid gap-3 md:hidden">
            {query.data.items.map((shift) => (
              <ShiftCard key={shift.id} shift={shift} />
            ))}
          </div>
          <TablePagination
            className="mt-3 border-t-0 px-0"
            currentPage={search.page}
            totalPages={lastPage}
            totalItems={query.data.meta.total}
            pageSize={PAGE_SIZE}
            onPageChange={(page) => onSearchChange({ ...search, page })}
            itemLabel="shift"
          />
        </div>
      )}
    </ReportPage>
  )
}

function ShiftTable({ shifts }: { shifts: ReportingShift[] }) {
  return (
    <TableCard className="hidden shadow-none md:block">
      <Table className="text-[12px]">
        <TableHeader>
          <TableRow>
            <TableHead>Ditutup</TableHead>
            <TableHead>Kasir</TableHead>
            <TableHead className="text-right">Penjualan</TableHead>
            <TableHead className="text-right">Tunai / QRIS</TableHead>
            <TableHead className="text-right">Kas diharapkan</TableHead>
            <TableHead className="text-right">Kas dihitung</TableHead>
            <TableHead className="text-right">Selisih</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shifts.map((shift) => (
            <TableRow key={shift.id}>
              <TableCell className="font-semibold whitespace-nowrap">
                {dateTime(shift.closedAt)}
              </TableCell>
              <TableCell className="text-muted-foreground">
                Dibuka {shift.openedBy.displayName} · ditutup{' '}
                {shift.closedBy.displayName}
              </TableCell>
              <TableCell className="text-right">
                <p className="font-semibold">
                  {rupiah.format(shift.totalSales)}
                </p>
                <p className="text-muted-foreground">
                  {shift.transactionCount} transaksi
                </p>
              </TableCell>
              <TableCell className="text-right">
                <p>{rupiah.format(shift.cashSales)}</p>
                <p className="text-muted-foreground">
                  {rupiah.format(shift.qrisSales)}
                </p>
              </TableCell>
              <TableCell className="text-right">
                <p>{rupiah.format(shift.expectedCash)}</p>
                <p className="text-muted-foreground">
                  Modal {rupiah.format(shift.openingCash)}
                </p>
              </TableCell>
              <TableCell className="text-right">
                {rupiah.format(shift.countedCash)}
              </TableCell>
              <TableCell className="text-right">
                <VarianceBadge variance={shift.variance} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  )
}

function ShiftCard({ shift }: { shift: ReportingShift }) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>{dateTime(shift.closedAt)}</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Dibuka {shift.openedBy.displayName} · ditutup{' '}
            {shift.closedBy.displayName}
          </p>
        </div>
        <VarianceBadge variance={shift.variance} />
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MiniMetric
          label="Penjualan"
          value={rupiah.format(shift.totalSales)}
          note={`${shift.transactionCount} transaksi`}
        />
        <MiniMetric
          label="Tunai / QRIS"
          value={rupiah.format(shift.cashSales)}
          note={rupiah.format(shift.qrisSales)}
        />
        <MiniMetric
          label="Kas diharapkan"
          value={rupiah.format(shift.expectedCash)}
          note={`Modal ${rupiah.format(shift.openingCash)}`}
        />
        <MiniMetric
          label="Kas dihitung"
          value={rupiah.format(shift.countedCash)}
          note={`Ditutup ${dateTime(shift.closedAt)}`}
        />
      </CardContent>
    </Card>
  )
}

function VarianceBadge({ variance }: { variance: number }) {
  return (
    <Badge variant={variance === 0 ? 'success' : 'warning'}>
      Selisih {rupiah.format(variance)}
    </Badge>
  )
}
