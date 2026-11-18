import { useReportingOverview } from '#/hooks/use-reporting'
import { apiErrorMessage } from '#/lib/api/errors'
import type { ReportingOverview } from '#/lib/api/reporting'
import { Panel, PanelEmpty, ValueRow } from './components/report-blocks'
import { ReportPage } from './components/report-page'
import type { ReportingPageProps } from './components/report-page'
import {
  InvalidRange,
  ReportError,
  ReportLoading,
} from './components/report-states'
import { formatBps, periodLabel, rupiah } from './reporting-format'
import { resolveReportRange } from './reporting-search'

export function ReportingFinancePage(props: ReportingPageProps) {
  const range = resolveReportRange(props.search, props.timezone)
  const query = useReportingOverview(
    props.tenantId,
    range.input ?? {},
    !range.error,
  )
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
          message={apiErrorMessage(query.error, 'Laporan belum dapat dimuat.')}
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
          <PanelEmpty text="Belum ada transaksi Paid pada periode ini." />
        )}
        <p className="text-xs text-muted-foreground">
          Rekap ini digunakan untuk pemeriksaan internal dan bukan laporan pajak
          resmi.
        </p>
      </Panel>
    </div>
  )
}
