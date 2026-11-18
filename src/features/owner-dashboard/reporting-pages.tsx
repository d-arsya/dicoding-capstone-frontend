import { useState } from 'react'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  AlertTriangle,
  Banknote,
  ClipboardCheck,
  CreditCard,
  RefreshCw,
  TrendingUp,
} from 'lucide-react'
import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField } from '#/components/ui/input'
import {
  getReportingOverview,
  listReportingShifts,
  reportingApiError,
  reportingKeys,
} from '#/lib/api/reporting'
import type { ReportingOverview, ReportingShift } from '#/lib/api/reporting'
import { cn } from '#/lib/utils'
import {
  dayCount,
  localDate,
  resolveReportRange,
  validDate,
} from './reporting-search'
import type { ReportSearch, ShiftReportSearch } from './reporting-search'

const PAGE_SIZE = 20
const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})
const integer = new Intl.NumberFormat('id-ID')

interface SharedPageProps {
  tenantId: string
  timezone: string
  search: ReportSearch
  onSearchChange: (search: ReportSearch) => void
}

export function ReportingDashboardPage(props: SharedPageProps) {
  const range = resolveReportRange(props.search, props.timezone)
  const input = range.input ?? {}
  const query = useQuery({
    queryKey: reportingKeys.overview(props.tenantId, input),
    queryFn: () => getReportingOverview(input),
    enabled: !range.error,
  })

  return (
    <ReportPage
      title="Dashboard Owner"
      subtitle="Ringkasan operasional berdasarkan transaksi dan snapshot server."
      search={props.search}
      timezone={props.timezone}
      onSearchChange={props.onSearchChange}
    >
      {range.error ? (
        <InvalidRange message={range.error} />
      ) : query.isPending ? (
        <ReportLoading />
      ) : query.isError ? (
        <ReportError
          message={reportingApiError(
            query.error,
            'Dashboard belum dapat dimuat.',
          )}
          retry={() => void query.refetch()}
        />
      ) : (
        <DashboardContent data={query.data} search={props.search} />
      )}
    </ReportPage>
  )
}

function DashboardContent({
  data,
  search,
}: {
  data: ReportingOverview
  search: ReportSearch
}) {
  const { finance } = data
  return (
    <div className="space-y-5">
      {finance.paidOrderCount === 0 ? (
        <Notice>
          Belum ada transaksi Paid pada periode ini. Snapshot inventori tetap
          menampilkan kondisi saat ini.
        </Notice>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Penjualan sebelum pajak"
          value={rupiah.format(finance.salesBeforeTax)}
          note={`${finance.paidOrderCount} transaksi Paid`}
          icon={<TrendingUp />}
        />
        <MetricCard
          label="Pajak terkumpul"
          value={rupiah.format(finance.taxCollected)}
          note="Rekap internal"
          icon={<ClipboardCheck />}
        />
        <MetricCard
          label="Total diterima"
          value={rupiah.format(finance.totalCollected)}
          note="Tunai dan QRIS"
          icon={<Banknote />}
        />
        <MetricCard
          label="Estimasi laba kotor"
          value={rupiah.format(finance.hpp.estimatedGrossProfit)}
          note={`Cakupan HPP ${formatBps(finance.hpp.salesCoverageBps)}`}
          icon={<CreditCard />}
        />
      </div>
      {finance.hpp.incompleteOrderCount > 0 ? (
        <div className="flex gap-3 rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning-foreground">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>
            {finance.hpp.incompleteOrderCount} transaksi belum memiliki HPP
            lengkap. Estimasi hanya memakai {finance.hpp.completeOrderCount}{' '}
            transaksi dengan HPP lengkap.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Penjualan harian" meta={periodLabel(data)}>
          <DailySalesChart points={finance.dailySales} />
        </Panel>
        <Panel title="Metode pembayaran">
          {finance.paymentBreakdown.map((item) => (
            <ValueRow
              key={item.method}
              label={item.method === 'cash' ? 'Tunai' : 'QRIS'}
              note={`${item.orderCount} transaksi`}
              value={rupiah.format(item.amount)}
            />
          ))}
          <ReportLink to="/dashboard/finance" search={search}>
            Lihat rincian keuangan →
          </ReportLink>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Menu terlaris" meta="Berdasarkan jumlah terjual">
          {data.topItems.length ? (
            data.topItems.map((item, index) => (
              <ValueRow
                key={`${item.menuItemId}-${item.menuName}`}
                label={`${index + 1}. ${item.menuName}`}
                note={`${integer.format(item.quantity)} terjual`}
                value={rupiah.format(item.salesBeforeTax)}
              />
            ))
          ) : (
            <Empty text="Belum ada menu terjual pada periode ini." />
          )}
        </Panel>
        <Panel title="Rekonsiliasi shift">
          <ValueRow
            label="Shift ditutup"
            value={integer.format(data.shifts.closedCount)}
          />
          <ValueRow
            label="Transaksi"
            value={integer.format(data.shifts.transactionCount)}
          />
          <ValueRow
            label="Total selisih kas"
            value={rupiah.format(data.shifts.totalVariance)}
            tone={data.shifts.totalVariance === 0 ? undefined : 'warning'}
          />
          <ReportLink to="/dashboard/shifts" search={{ ...search, page: 1 }}>
            Lihat riwayat shift →
          </ReportLink>
        </Panel>
        <Panel title="Aktivitas inventori" meta="Sesuai periode terpilih">
          <ValueRow
            label="Pembelian diterima"
            note={`${data.purchases.receivedCount} dokumen`}
            value={rupiah.format(data.purchases.totalCost)}
          />
          <ValueRow
            label="Penambahan Stock Opname"
            value={rupiah.format(data.stockOpname.gainCost)}
          />
          <ValueRow
            label="Kehilangan Stock Opname"
            value={rupiah.format(data.stockOpname.lossCost)}
          />
          <div className="flex gap-4">
            <ReportLink to="/inventory/purchases">Pembelian →</ReportLink>
            <ReportLink to="/inventory/stock-opname">Stock Opname →</ReportLink>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel
          title="Stok kritis"
          meta={`Kondisi saat ini · ${dateTime(data.inventory.asOf)}`}
        >
          {data.inventory.criticalIngredients.length ? (
            data.inventory.criticalIngredients.map((item) => (
              <ValueRow
                key={item.id}
                label={item.name}
                note={
                  item.status === 'out_of_stock'
                    ? 'Stok habis'
                    : `Batas ${integer.format(item.lowStockThreshold)} ${unit(item.baseUnit)}`
                }
                value={`${integer.format(item.validQuantity)} ${unit(item.baseUnit)}`}
                tone="danger"
              />
            ))
          ) : (
            <Empty text="Tidak ada bahan aktif di bawah batas minimum." />
          )}
          {data.inventory.criticalCount > 5 ? (
            <p className="text-xs text-muted-foreground">
              +{data.inventory.criticalCount - 5} bahan kritis lainnya
            </p>
          ) : null}
          <ReportLink to="/inventory/warehouse">Buka gudang →</ReportLink>
        </Panel>
        <Panel
          title="Kedaluwarsa"
          meta="Snapshot saat ini · akan kedaluwarsa dalam 7 hari"
        >
          <div className="grid grid-cols-2 gap-3">
            <MiniMetric
              label="Sudah kedaluwarsa"
              value={`${data.inventory.expired.batchCount} batch`}
              note={rupiah.format(data.inventory.expired.remainingCost)}
              danger
            />
            <MiniMetric
              label="Dalam 7 hari"
              value={`${data.inventory.expiringSoon.batchCount} batch`}
              note={rupiah.format(data.inventory.expiringSoon.remainingCost)}
            />
          </div>
          {[
            ...data.inventory.expired.batches,
            ...data.inventory.expiringSoon.batches,
          ]
            .slice(0, 5)
            .map((batch) => (
              <ValueRow
                key={batch.id}
                label={batch.ingredientName}
                note={`Kedaluwarsa ${dateOnly(batch.expiresOn)}`}
                value={`${integer.format(batch.remainingQuantity)} ${unit(batch.baseUnit)}`}
              />
            ))}
          <ReportLink to="/inventory/expiry">
            Buka pemeriksaan kedaluwarsa →
          </ReportLink>
        </Panel>
      </div>
    </div>
  )
}

export function ReportingFinancePage(props: SharedPageProps) {
  const range = resolveReportRange(props.search, props.timezone)
  const input = range.input ?? {}
  const query = useQuery({
    queryKey: reportingKeys.overview(props.tenantId, input),
    queryFn: () => getReportingOverview(input),
    enabled: !range.error,
  })
  return (
    <ReportPage
      title="Rincian Keuangan"
      subtitle="Angka berasal dari snapshot transaksi Paid pada periode terpilih."
      search={props.search}
      timezone={props.timezone}
      onSearchChange={props.onSearchChange}
      back
    >
      {range.error ? (
        <InvalidRange message={range.error} />
      ) : query.isPending ? (
        <ReportLoading />
      ) : query.isError ? (
        <ReportError
          message={reportingApiError(
            query.error,
            'Laporan belum dapat dimuat.',
          )}
          retry={() => void query.refetch()}
        />
      ) : (
        <FinanceContent data={query.data} />
      )}
    </ReportPage>
  )
}

function FinanceContent({ data }: { data: ReportingOverview }) {
  const { finance } = data
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title="Pembentukan angka" meta={periodLabel(data)}>
        <ValueRow
          label="Total diterima pelanggan"
          note={`${finance.paidOrderCount} transaksi Paid`}
          value={rupiah.format(finance.totalCollected)}
        />
        <ValueRow
          label="Dikurangi pajak terkumpul"
          value={rupiah.format(-finance.taxCollected)}
        />
        <ValueRow
          label="Penjualan sebelum pajak"
          value={rupiah.format(finance.salesBeforeTax)}
          strong
        />
        <ValueRow
          label="HPP aktual tercakup"
          note={`${finance.hpp.completeOrderCount} transaksi · ${formatBps(finance.hpp.salesCoverageBps)} nilai penjualan`}
          value={rupiah.format(-finance.hpp.actualHpp)}
        />
        <ValueRow
          label="Estimasi laba kotor tercakup"
          value={rupiah.format(finance.hpp.estimatedGrossProfit)}
          strong
        />
        <p className="text-xs leading-5 text-muted-foreground">
          Estimasi hanya memakai transaksi dengan HPP lengkap. Sewa, gaji,
          utilitas, dan biaya operasional lain belum dicatat sehingga angka ini
          bukan laba bersih.
        </p>
      </Panel>
      <Panel title="Metode pembayaran">
        {finance.paymentBreakdown.map((item) => (
          <ValueRow
            key={item.method}
            label={item.method === 'cash' ? 'Tunai' : 'QRIS'}
            note={`${item.orderCount} transaksi`}
            value={rupiah.format(item.amount)}
          />
        ))}
      </Panel>
      <Panel
        title="Rekap pajak internal"
        meta="Berdasarkan tarif yang tersimpan pada setiap order"
        className="xl:col-span-2"
      >
        {finance.taxRecap.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th className="py-3 font-semibold">Tarif</th>
                  <th className="py-3 text-right font-semibold">Transaksi</th>
                  <th className="py-3 text-right font-semibold">
                    Sebelum pajak
                  </th>
                  <th className="py-3 text-right font-semibold">Pajak</th>
                </tr>
              </thead>
              <tbody>
                {finance.taxRecap.map((row) => (
                  <tr key={row.rateBps} className="border-b border-border/70">
                    <td className="py-3 font-semibold">
                      {(row.rateBps / 100).toLocaleString('id-ID')}%
                    </td>
                    <td className="py-3 text-right">{row.orderCount}</td>
                    <td className="py-3 text-right">
                      {rupiah.format(row.subtotal)}
                    </td>
                    <td className="py-3 text-right">
                      {rupiah.format(row.taxAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty text="Belum ada transaksi Paid pada periode ini." />
        )}
        <p className="text-xs text-muted-foreground">
          Rekap ini digunakan untuk pemeriksaan internal dan bukan laporan pajak
          resmi.
        </p>
      </Panel>
    </div>
  )
}

export function ReportingShiftPage({
  tenantId,
  timezone,
  search,
  onSearchChange,
}: {
  tenantId: string
  timezone: string
  search: ShiftReportSearch
  onSearchChange: (search: ShiftReportSearch) => void
}) {
  const range = resolveReportRange(search, timezone)
  const periodSearch = {
    period: search.period,
    from: search.from,
    to: search.to,
  }
  const input = { ...(range.input ?? {}), page: search.page, limit: PAGE_SIZE }
  const query = useQuery({
    queryKey: reportingKeys.shifts(tenantId, input),
    queryFn: () => listReportingShifts(input),
    enabled: !range.error,
  })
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
          message={reportingApiError(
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
        <>
          <div className="grid gap-3">
            {query.data.items.map((shift) => (
              <ShiftCard key={shift.id} shift={shift} />
            ))}
          </div>
          {lastPage > 1 ? (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Halaman {search.page} dari {lastPage}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={search.page === 1}
                  onClick={() =>
                    onSearchChange({ ...search, page: search.page - 1 })
                  }
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  disabled={search.page === lastPage}
                  onClick={() =>
                    onSearchChange({ ...search, page: search.page + 1 })
                  }
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </ReportPage>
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
        <Badge variant={shift.variance === 0 ? 'success' : 'warning'}>
          Selisih {rupiah.format(shift.variance)}
        </Badge>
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

function ReportPage({
  title,
  subtitle,
  search,
  timezone,
  onSearchChange,
  back = false,
  children,
}: {
  title: string
  subtitle: string
  search: ReportSearch
  timezone: string
  onSearchChange: (search: ReportSearch) => void
  back?: boolean
  children: ReactNode
}) {
  return (
    <section className="space-y-5 py-5 sm:py-7">
      {back ? (
        <ReportLink to="/dashboard" search={search}>
          ← Kembali ke Dashboard
        </ReportLink>
      ) : null}
      <PageHeader
        crumbs={[{ label: 'Owner' }, { label: title }]}
        title={title}
        subtitle={subtitle}
      />
      <PeriodControls
        key={`${search.period ?? 'today'}:${search.from ?? ''}:${search.to ?? ''}`}
        search={search}
        timezone={timezone}
        onChange={onSearchChange}
      />
      {children}
    </section>
  )
}

function PeriodControls({
  search,
  timezone,
  onChange,
}: {
  search: ReportSearch
  timezone: string
  onChange: (search: ReportSearch) => void
}) {
  const today = localDate(new Date(), timezone)
  const [from, setFrom] = useState(search.from ?? today)
  const [to, setTo] = useState(search.to ?? today)
  const [error, setError] = useState('')
  const selected = search.period ?? 'today'
  const applyCustom = () => {
    if (!validDate(from) || !validDate(to) || from > to) {
      setError('Periksa kembali tanggal mulai dan selesai.')
      return
    }
    if (dayCount(from, to) > 366) {
      setError('Rentang laporan maksimal 366 hari.')
      return
    }
    setError('')
    onChange({ period: 'custom', from, to })
  }
  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <div className="flex flex-wrap gap-2" aria-label="Periode laporan">
        {[
          ['today', 'Hari ini'],
          ['7d', '7 hari'],
          ['30d', '30 hari'],
          ['custom', 'Tanggal khusus'],
        ].map(([value, label]) => (
          <Button
            key={value}
            variant={selected === value ? 'primary' : 'outline'}
            size="sm"
            onClick={() =>
              value === 'today'
                ? onChange({})
                : value === 'custom'
                  ? onChange({ period: 'custom', from, to })
                  : onChange({ period: value as '7d' | '30d' })
            }
          >
            {label}
          </Button>
        ))}
      </div>
      {selected === 'custom' ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <InputField
            label="Mulai"
            type="date"
            value={from}
            max={to}
            onChange={(event) => setFrom(event.target.value)}
          />
          <InputField
            label="Selesai"
            type="date"
            value={to}
            min={from}
            onChange={(event) => setTo(event.target.value)}
          />
          <Button onClick={applyCustom}>Terapkan</Button>
          {error ? (
            <p role="alert" className="text-sm text-destructive sm:col-span-3">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function MetricCard({
  label,
  value,
  note,
  icon,
}: {
  label: string
  value: string
  note: string
  icon: ReactNode
}) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary [&_svg]:size-5">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="mt-1 text-xl font-bold">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{note}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function Panel({
  title,
  meta,
  className,
  children,
}: {
  title: string
  meta?: string
  className?: string
  children: ReactNode
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {meta ? <p className="text-xs text-muted-foreground">{meta}</p> : null}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  )
}

function ValueRow({
  label,
  note,
  value,
  strong = false,
  tone,
}: {
  label: string
  note?: string
  value: string
  strong?: boolean
  tone?: 'warning' | 'danger' | undefined
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-3 last:border-0 last:pb-0">
      <div>
        <p className={cn('text-sm', strong && 'font-bold')}>{label}</p>
        {note ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
        ) : null}
      </div>
      <p
        className={cn(
          'shrink-0 text-right text-sm font-semibold',
          strong && 'text-lg font-bold',
          tone === 'warning' && 'text-warning-foreground',
          tone === 'danger' && 'text-destructive',
        )}
      >
        {value}
      </p>
    </div>
  )
}

function MiniMetric({
  label,
  value,
  note,
  danger = false,
}: {
  label: string
  value: string
  note: string
  danger?: boolean
}) {
  return (
    <div className="rounded-2xl bg-muted p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('mt-1 text-sm font-bold', danger && 'text-destructive')}>
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  )
}

function ReportLink({
  to,
  search,
  children,
}: {
  to:
    | '/dashboard'
    | '/dashboard/finance'
    | '/dashboard/shifts'
    | '/inventory/purchases'
    | '/inventory/stock-opname'
    | '/inventory/warehouse'
    | '/inventory/expiry'
  search?: ReportSearch | ShiftReportSearch
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      search={search ?? {}}
      className="text-sm font-semibold text-primary hover:underline"
    >
      {children}
    </Link>
  )
}

function DailySalesChart({
  points,
}: {
  points: ReportingOverview['finance']['dailySales']
}) {
  const peak = Math.max(1, ...points.map((point) => point.salesBeforeTax))
  return (
    <div
      role="img"
      aria-label="Grafik penjualan sebelum pajak per hari"
      className="overflow-x-auto pb-2"
    >
      <div
        className="flex h-52 min-w-full items-end gap-2 border-b border-border px-1"
        style={{ width: `${Math.max(100, points.length * 8)}%` }}
      >
        {points.map((point) => (
          <div
            key={point.date}
            className="flex h-full min-w-8 flex-1 flex-col items-center justify-end gap-2"
            title={`${dateOnly(point.date)} · ${rupiah.format(point.salesBeforeTax)}`}
          >
            <span className="text-[10px] text-muted-foreground">
              {point.paidOrderCount || ''}
            </span>
            <div
              className="w-full max-w-8 rounded-t-md bg-primary"
              style={{
                height: `${Math.max(2, (point.salesBeforeTax / peak) * 140)}px`,
              }}
            />
            <span className="text-[10px] text-muted-foreground">
              {point.date.slice(8)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ReportLoading() {
  return (
    <div
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Memuat laporan"
    >
      {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
        <div key={item} className="h-36 animate-pulse rounded-3xl bg-muted" />
      ))}
    </div>
  )
}

function InvalidRange({ message }: { message: string }) {
  return (
    <FeedbackState
      variant="error"
      title="Rentang laporan tidak valid"
      description={message}
    />
  )
}

function ReportError({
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

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
      {children}
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="py-3 text-sm text-muted-foreground">{text}</p>
}

function periodLabel(data: ReportingOverview) {
  return `${dateOnly(data.period.from)} – ${dateOnly(data.period.to)} · ${data.period.timezone}`
}

function formatBps(value: number) {
  return `${(value / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 })}%`
}

function unit(value: string) {
  if (value === 'milliliter') return 'ml'
  if (value === 'piece') return 'buah'
  return 'gram'
}

function dateOnly(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`))
}

function dateTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}
