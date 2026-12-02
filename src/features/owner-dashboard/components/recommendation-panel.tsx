import type { components } from '#/lib/api/openapi.generated'
import { integer, percent, rupiah } from '../reporting-format'
import { Panel, PanelEmpty, ValueRow } from './report-blocks'

type RecommendationReport = components['schemas']['RecommendationReportDto']
type Difference = components['schemas']['RecommendationDifferenceDto']

const SURFACE_LABEL: Record<string, string> = {
  keranjang: 'Keranjang',
  menu: 'Halaman menu',
  chat: 'Asisten chat',
  chat_tambahan: 'Tawaran di chat',
  kasir: 'Kasir',
}

const SOURCE_LABEL: Record<string, string> = {
  kurasi: 'Pendamping pilihan',
  pembelian_bersama: 'Sering dibeli bersama',
  kategori: 'Aturan kategori',
  terlaris: 'Terlaris',
  andalan: 'Andalan',
  terlaris_cadangan: 'Cadangan terlaris',
}

type RecommendationPanelProps = {
  report: RecommendationReport | null | undefined
  /** Platform Admin: gabungan semua tenant. */
  combined?: boolean | undefined
}

function differenceText(diff: Difference, format: (value: number) => string) {
  const sign = diff.value > 0 ? '+' : ''
  return `${sign}${format(diff.value)} (95%: ${format(diff.ciLow)} s.d. ${format(diff.ciHigh)})`
}

/** Hasil rekomendasi menu (rencana-rekomendasi.md Fase R4). */
export function RecommendationPanel({
  report,
  combined = false,
}: RecommendationPanelProps) {
  if (!report || report.served === 0) {
    return (
      <Panel
        title="Rekomendasi menu"
        meta="Keranjang, halaman menu, chat, kasir"
      >
        <PanelEmpty text="Belum ada rekomendasi yang tampil pada periode ini." />
      </Panel>
    )
  }
  const totals = report.funnel.reduce(
    (sum, row) => ({
      tampil: sum.tampil + row.tampil,
      tambah: sum.tambah + row.tambah,
    }),
    { tampil: 0, tambah: 0 },
  )
  const comparison = report.comparison
  const decimal = (value: number) =>
    value.toLocaleString('id-ID', { maximumFractionDigits: 2 })
  return (
    <Panel
      title="Rekomendasi menu"
      meta={
        combined
          ? 'Gabungan semua tenant, tanpa rincian menu'
          : 'Keranjang, halaman menu, chat, kasir'
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <ValueRow
            label="Daftar rekomendasi tampil"
            note={`${integer.format(report.holdoutServed)} sesi pembanding tanpa rekomendasi`}
            value={integer.format(report.served)}
          />
          <ValueRow
            label="Ditambahkan ke keranjang"
            note={`${integer.format(totals.tambah)} dari ${integer.format(totals.tampil)} menu yang tampil`}
            value={percent(
              totals.tampil
                ? Math.round((totals.tambah * 10_000) / totals.tampil)
                : null,
            )}
          />
          <ValueRow
            label="Terjual dari rekomendasi"
            note={`${integer.format(report.attributed.lines)} baris pesanan`}
            value={rupiah.format(report.attributed.revenue)}
          />
          <ValueRow
            label="Memakai cadangan terlaris"
            note="Layanan rekomendasi lambat atau tidak tersedia"
            value={percent(report.fallbackBps)}
            tone={
              report.fallbackBps !== null && report.fallbackBps > 1000
                ? 'warning'
                : undefined
            }
          />
        </div>
        <div>
          <p className="text-sm font-bold">Dibanding sesi tanpa rekomendasi</p>
          {comparison.enough &&
          comparison.itemsPerOrderDiff &&
          comparison.orderValueDiff ? (
            <>
              <ValueRow
                label="Item per pesanan"
                note={`${decimal(comparison.recommended.itemsPerOrder ?? 0)} vs ${decimal(comparison.holdout.itemsPerOrder ?? 0)}`}
                value={differenceText(comparison.itemsPerOrderDiff, decimal)}
              />
              <ValueRow
                label="Nilai pesanan rata-rata"
                note={`${rupiah.format(comparison.recommended.orderValue ?? 0)} vs ${rupiah.format(comparison.holdout.orderValue ?? 0)}`}
                value={differenceText(comparison.orderValueDiff, (value) =>
                  rupiah.format(Math.round(value)),
                )}
              />
              <p className="text-xs text-muted-foreground">
                Bila rentang 95% melewati 0, selisihnya belum bisa dibedakan
                dari kebetulan.
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Data belum cukup: {integer.format(comparison.recommended.orders)}{' '}
              dan {integer.format(comparison.holdout.orders)} dari minimal{' '}
              {integer.format(comparison.minOrdersPerGroup)} pesanan per
              kelompok.
            </p>
          )}
        </div>
      </div>
      {report.funnel.length ? (
        <div>
          <p className="text-sm font-bold">Per tempat dan sumber</p>
          {report.funnel.slice(0, 8).map((row) => (
            <ValueRow
              key={`${row.surface}-${row.source}`}
              label={`${SURFACE_LABEL[row.surface] ?? row.surface} · ${SOURCE_LABEL[row.source] ?? row.source}`}
              note={`${integer.format(row.tampil)} tampil · ${integer.format(row.klik)} klik · ${integer.format(row.tambah)} tambah`}
              value={percent(row.addRateBps)}
            />
          ))}
        </div>
      ) : null}
    </Panel>
  )
}
