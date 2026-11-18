import type { ReactNode } from 'react'
import {
  AlertTriangle,
  Banknote,
  ClipboardCheck,
  CreditCard,
  TrendingUp,
} from 'lucide-react'
import { Card, CardContent } from '#/components/ui/card'
import { useReportingOverview } from '#/hooks/use-reporting'
import { apiErrorMessage } from '#/lib/api/errors'
import type { ReportingOverview } from '#/lib/api/reporting'
import { DailySalesChart } from './components/daily-sales-chart'
import {
  MiniMetric,
  Panel,
  PanelEmpty,
  ReportLink,
  ValueRow,
} from './components/report-blocks'
import { ReportPage } from './components/report-page'
import type { ReportingPageProps } from './components/report-page'
import {
  InvalidRange,
  ReportError,
  ReportLoading,
} from './components/report-states'
import {
  dateOnly,
  dateTime,
  formatBps,
  integer,
  periodLabel,
  rupiah,
  unit,
} from './reporting-format'
import { resolveReportRange } from './reporting-search'
import type { ReportSearch } from './reporting-search'

export function ReportingDashboardPage(props: ReportingPageProps) {
  const range = resolveReportRange(props.search, props.timezone)
  const query = useReportingOverview(
    props.tenantId,
    range.input ?? {},
    !range.error,
  )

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
          message={apiErrorMessage(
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
        <div className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          Belum ada transaksi Paid pada periode ini. Snapshot inventori tetap
          menampilkan kondisi saat ini.
        </div>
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
            <PanelEmpty text="Belum ada menu terjual pada periode ini." />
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
            <PanelEmpty text="Tidak ada bahan aktif di bawah batas minimum." />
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

type MetricCardProps = {
  label: string
  value: string
  note: string
  icon: ReactNode
}

function MetricCard({ label, value, note, icon }: MetricCardProps) {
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
