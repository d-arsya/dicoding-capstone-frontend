import { useRef, useState } from 'react'
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import { Button } from '#/components/ui/button'
import type { ReportingOverview } from '#/lib/api/reporting'
import { dateOnly, formatBps, integer, rupiah } from '../reporting-format'

type BusinessInsightsBannerProps = {
  data: ReportingOverview
}

type UploadedCsvSummary = {
  fileName: string
  rowCount: number
  totalSales: number
  totalOrders: number
  dateRange: string
}

export function BusinessInsightsBanner({ data }: BusinessInsightsBannerProps) {
  const { finance, topItems, inventory } = data
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [uploadedCsv, setUploadedCsv] = useState<UploadedCsvSummary | null>(
    null,
  )
  const [uploadError, setUploadError] = useState<string | null>(null)

  const aov =
    finance.paidOrderCount > 0
      ? Math.round(finance.salesBeforeTax / finance.paidOrderCount)
      : 0
  const grossMarginBps =
    finance.hpp.coveredSalesBeforeTax > 0
      ? Math.round(
          (finance.hpp.estimatedGrossProfit * 10_000) /
            finance.hpp.coveredSalesBeforeTax,
        )
      : 0
  const hppRatioBps =
    finance.hpp.coveredSalesBeforeTax > 0 ? 10_000 - grossMarginBps : 0

  const peakDay =
    [...finance.dailySales].sort(
      (a, b) => b.salesBeforeTax - a.salesBeforeTax,
    )[0] ?? null
  const topMenu = topItems[0] ?? null
  const qrisRow = finance.paymentBreakdown.find((p) => p.method === 'qris')
  const qrisSharePct =
    finance.totalCollected > 0 && qrisRow
      ? Math.round((qrisRow.amount / finance.totalCollected) * 100)
      : 0

  const handleExportCsv = () => {
    const lines = [
      'date,paid_order_count,sales_before_tax,estimated_gross_profit',
      ...finance.dailySales.map((day) => {
        const estProfit = Math.round(
          (day.salesBeforeTax * grossMarginBps) / 10_000,
        )
        return `${day.date},${day.paidOrderCount},${day.salesBeforeTax},${estProfit}`
      }),
    ]
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `tumbass-laporan-bisnis-${data.period.from}-sd-${data.period.to}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleUploadCsv = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setUploadError(null)
    try {
      const text = await file.text()
      const rows = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
      if (rows.length < 2) {
        setUploadError('File CSV kosong atau tidak memiliki baris data.')
        return
      }

      const headers = rows[0]!
        .toLowerCase()
        .split(',')
        .map((h) => h.trim())
      const dateIdx = headers.findIndex((h) =>
        ['date', 'tanggal', 'ordered_at', 'invoice_date'].includes(h),
      )
      const salesIdx = headers.findIndex((h) =>
        [
          'sales_before_tax',
          'subtotal',
          'total_amount',
          'grand_total',
          'omzet',
          'penjualan',
        ].includes(h),
      )
      const orderIdx = headers.findIndex((h) =>
        ['paid_order_count', 'orders', 'order_count', 'transaksi'].includes(h),
      )

      let totalSales = 0
      let totalOrders = 0
      const dates: string[] = []

      for (let i = 1; i < rows.length; i++) {
        const cols = rows[i]!.split(',').map((c) => c.trim())
        if (dateIdx >= 0 && cols[dateIdx]) {
          dates.push(cols[dateIdx]!.slice(0, 10))
        }
        const salesVal =
          salesIdx >= 0 ? Number(cols[salesIdx]?.replace(/[^0-9.-]/g, '')) : 0
        if (!Number.isNaN(salesVal)) totalSales += salesVal

        const orderVal =
          orderIdx >= 0 ? Number(cols[orderIdx]?.replace(/[^0-9.-]/g, '')) : 1
        if (!Number.isNaN(orderVal)) totalOrders += orderVal
      }

      dates.sort()
      const dateRange =
        dates.length > 0
          ? `${dates[0]} s/d ${dates[dates.length - 1]}`
          : 'Dataset Eksternal'

      setUploadedCsv({
        fileName: file.name,
        rowCount: rows.length - 1,
        totalSales: Math.round(totalSales),
        totalOrders: Math.round(totalOrders),
        dateRange,
      })
    } catch {
      setUploadError('Gagal membaca file CSV. Pastikan format file valid.')
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary-soft text-secondary-foreground">
              <Sparkles className="size-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold">
                  Ringkasan Analitik &amp; Struktur Profitabilitas
                </h2>
                <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success-foreground">
                  Margin Kotor {formatBps(grossMarginBps)}
                </span>
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                  AOV {rupiah.format(aov)} / order
                </span>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {finance.paidOrderCount > 0 ? (
                  <>
                    Rata-rata nilai pesanan (AOV) tercatat{' '}
                    <strong className="text-foreground">
                      {rupiah.format(aov)}
                    </strong>
                    {topMenu ? (
                      <>
                        , didorong oleh menu unggulan{' '}
                        <strong className="text-foreground">
                          {topMenu.menuName}
                        </strong>{' '}
                        ({integer.format(topMenu.quantity)} porsi)
                      </>
                    ) : null}
                    {peakDay && peakDay.salesBeforeTax > 0 ? (
                      <>
                        {' '}
                        dengan puncak omzet pada{' '}
                        <strong className="text-foreground">
                          {dateOnly(peakDay.date)}
                        </strong>
                      </>
                    ) : null}
                    . Pembayaran digital QRIS berkontribusi{' '}
                    <strong className="text-foreground">
                      {qrisSharePct}%
                    </strong>{' '}
                    dari total penerimaan.
                    {inventory.criticalCount > 0 ? (
                      <>
                        {' '}
                        Perhatian:{' '}
                        <strong className="text-destructive">
                          {inventory.criticalCount} bahan baku
                        </strong>{' '}
                        berada di bawah batas stok minimum.
                      </>
                    ) : null}
                  </>
                ) : (
                  'Pilih rentang periode dengan transaksi Paid untuk melihat analisis AOV, kontribusi menu, dan margin laba kotor.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => void handleUploadCsv(e)}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="mr-1.5 size-3.5" />
              Impor CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
            >
              <Download className="mr-1.5 size-3.5" />
              Unduh CSV
            </Button>
          </div>
        </div>

        {finance.hpp.coveredSalesBeforeTax > 0 ? (
          <div className="mt-3.5 space-y-1.5 border-t border-border/70 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                Komposisi HPP Aktual ({formatBps(hppRatioBps)}) vs Estimasi Laba
                Kotor ({formatBps(grossMarginBps)})
              </span>
              <span className="font-semibold">
                HPP {rupiah.format(finance.hpp.actualHpp)} · Laba{' '}
                {rupiah.format(finance.hpp.estimatedGrossProfit)}
              </span>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-warning transition-all"
                style={{ width: `${Math.round(hppRatioBps / 100)}%` }}
                title={`HPP Aktual: ${formatBps(hppRatioBps)}`}
              />
              <div
                className="h-full bg-success transition-all"
                style={{ width: `${Math.round(grossMarginBps / 100)}%` }}
                title={`Estimasi Laba Kotor: ${formatBps(grossMarginBps)}`}
              />
            </div>
          </div>
        ) : null}
      </div>

      {uploadError ? (
        <div className="flex items-center justify-between rounded-2xl bg-danger-soft px-4 py-2.5 text-xs text-danger-foreground">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="font-semibold hover:underline"
          >
            Tutup
          </button>
        </div>
      ) : null}

      {uploadedCsv ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-success/40 bg-success-soft/50 px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="size-4 shrink-0 text-success-foreground" />
            <div>
              <p className="font-semibold text-foreground">
                Data CSV berhasil dimuat: {uploadedCsv.fileName} (
                {integer.format(uploadedCsv.rowCount)} baris ·{' '}
                {uploadedCsv.dateRange})
              </p>
              <p className="mt-0.5 text-muted-foreground">
                Total Penjualan CSV:{' '}
                <strong className="text-foreground">
                  {rupiah.format(uploadedCsv.totalSales)}
                </strong>{' '}
                dari{' '}
                <strong className="text-foreground">
                  {integer.format(uploadedCsv.totalOrders)}
                </strong>{' '}
                order tercatat (Pembanding Dataset UMKM).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setUploadedCsv(null)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-muted-foreground hover:bg-card hover:text-foreground"
            aria-label="Tutup ringkasan CSV"
          >
            <FileSpreadsheet className="size-3.5" />
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  )
}
