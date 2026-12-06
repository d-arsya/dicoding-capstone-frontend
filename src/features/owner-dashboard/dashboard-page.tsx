import {
  AlertTriangle,
  Banknote,
  ClipboardCheck,
  CreditCard,
  TrendingUp,
} from 'lucide-react'
import { useInventoryForecast } from '#/hooks/use-inventory'
import { useReportingOverview } from '#/hooks/use-reporting'
import { apiErrorMessage } from '#/lib/api/errors'
import type { ReportingOverview } from '#/lib/api/reporting'
import { AssistantSummaryPanel } from './assistant-page'
import { BusinessInsightsBanner } from './components/business-insights-banner'
import { DailySalesChart } from './components/daily-sales-chart'
import { PaymentMixChart } from './components/payment-mix-chart'
import {
  MetricCard,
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
import { TopMenuChart } from './components/top-menu-chart'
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
        <DashboardContent
          data={query.data}
          search={props.search}
          tenantId={props.tenantId}
          timezone={props.timezone}
        />
      )}
    </ReportPage>
  )
}

type DashboardContentProps = {
  data: ReportingOverview
  search: ReportSearch
  tenantId: string
  timezone: string
}

function DashboardContent({
  data,
  search,
  tenantId,
  timezone,
}: DashboardContentProps) {
  const { finance } = data
  const grossMarginRatio =
    finance.hpp.coveredSalesBeforeTax > 0
      ? finance.hpp.estimatedGrossProfit / finance.hpp.coveredSalesBeforeTax
      : 0.64

  return (
    <div className="space-y-5">
      {finance.paidOrderCount === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          Belum ada transaksi Paid pada periode ini. Snapshot inventori tetap
          menampilkan kondisi saat ini.
        </div>
      ) : null}

      <BusinessInsightsBanner data={data} />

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
        <Panel
          title="Tren penjualan & profitabilitas harian"
          meta={periodLabel(data)}
        >
          <DailySalesChart
            points={finance.dailySales}
            grossMarginRatio={grossMarginRatio}
          />
        </Panel>
        <Panel
          title="Proporsi metode pembayaran"
          meta="Distribusi Tunai vs QRIS"
        >
          <PaymentMixChart
            items={finance.paymentBreakdown}
            totalCollected={finance.totalCollected}
          />
          <ReportLink to="/dashboard/finance" search={search}>
            Lihat rincian keuangan →
          </ReportLink>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">
        <Panel title="Menu terlaris" meta="Analisis Pareto & kontribusi omzet">
          {data.topItems.length ? (
            <TopMenuChart
              items={data.topItems}
              totalSalesBeforeTax={finance.salesBeforeTax}
            />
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
        <AssistantSummaryPanel
          tenantId={tenantId}
          timezone={timezone}
          search={search}
        />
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

      <OwnerForecastSummaryPanel tenantId={tenantId} />
    </div>
  )
}

function OwnerForecastSummaryPanel({ tenantId }: { tenantId: string }) {
  const forecast = useInventoryForecast(tenantId, 7)
  const data = forecast.data
  const periodRange =
    data && data.dates.length > 0
      ? `${data.dates[0]} – ${data.dates[data.dates.length - 1]}`
      : '7 hari ke depan'

  return (
    <div data-testid="owner-forecast-panel">
      <Panel
        title="Prediksi kebutuhan bahan (7 hari)"
        meta={
          data?.modelVersion
            ? `Model ${data.modelVersion} · ${periodRange}`
            : periodRange
        }
      >
        {forecast.isPending ? (
          <PanelEmpty text="Memuat prediksi kebutuhan bahan…" />
        ) : forecast.isError ? (
          <PanelEmpty text="Prediksi kebutuhan bahan belum dapat dimuat." />
        ) : !data || data.items.length === 0 ? (
          <PanelEmpty text="Belum ada bahan aktif untuk diprediksi." />
        ) : (
          <div className="overflow-x-auto">
            <table
              data-testid="owner-forecast-table"
              className="w-full min-w-[600px] text-left text-xs"
            >
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2 font-semibold">Bahan &amp; ID</th>
                  <th className="py-2 font-semibold">Satuan</th>
                  <th className="py-2 font-semibold">Periode 7 Hari</th>
                  <th className="py-2 text-right font-semibold">
                    Prediksi 7 Hari
                  </th>
                  <th className="py-2 text-right font-semibold">
                    Stok Pengaman
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.slice(0, 12).map((item) => (
                  <tr
                    key={item.ingredientId}
                    data-ingredient-id={item.ingredientId}
                    className="border-b border-border/60"
                  >
                    <td className="py-2">
                      <span className="font-semibold">{item.name}</span>
                      <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">
                        ({item.ingredientId})
                      </span>
                    </td>
                    <td className="py-2" data-field="unit">
                      {unit(item.baseUnit)}
                    </td>
                    <td className="py-2" data-field="period">
                      {periodRange}
                    </td>
                    <td className="py-2 text-right" data-field="prediction">
                      {item.weeklyTotal}
                    </td>
                    <td className="py-2 text-right" data-field="safetyStock">
                      {item.safetyStock}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <ReportLink to="/inventory/restock">
          Lihat panel restock lengkap →
        </ReportLink>
      </Panel>
    </div>
  )
}
