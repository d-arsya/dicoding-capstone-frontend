import { Bot, MessagesSquare, ShoppingBag, Wallet } from 'lucide-react'
import { useReportingAssistant } from '#/hooks/use-reporting'
import { apiErrorMessage } from '#/lib/api/errors'
import type { ReportingAssistant } from '#/lib/api/reporting'
import { CountBarChart } from './components/count-bar-chart'
import {
  MetricCard,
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
import { dateOnly, integer, percent, seconds, usd } from './reporting-format'
import {
  ASSISTANT_RETENTION_DAYS,
  resolveAssistantRange,
} from './reporting-search'
import type { ReportSearch } from './reporting-search'

export function ReportingAssistantPage(props: ReportingPageProps) {
  const range = resolveAssistantRange(props.search, props.timezone)
  const query = useReportingAssistant(
    props.tenantId,
    range.input ?? {},
    !range.error,
  )
  return (
    <ReportPage
      title="Asisten AI"
      section="Laporan"
      subtitle={`Pemakaian, dampak ke pesanan, kualitas, dan biaya asisten pemesanan. Data percakapan disimpan ${ASSISTANT_RETENTION_DAYS} hari; isi percakapan tidak ditampilkan.`}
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
            'Laporan asisten belum dapat dimuat.',
          )}
          retry={() => void query.refetch()}
        />
      ) : (
        <AssistantContent data={query.data} />
      )}
    </ReportPage>
  )
}

export function AssistantContent({ data }: { data: ReportingAssistant }) {
  const { totals } = data
  const period = `${dateOnly(data.period.from)} – ${dateOnly(data.period.to)} · ${data.period.timezone}`
  const costPerConversation = totals.conversations
    ? totals.costUsd / totals.conversations
    : 0
  return (
    <div className="space-y-5">
      {!data.chatbotEnabled ? (
        <div className="rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning-foreground">
          Asisten AI sedang nonaktif. Angka di bawah berasal dari saat asisten
          masih aktif; aktifkan lagi di Pengaturan → Info restoran.
        </div>
      ) : totals.conversations === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          Belum ada percakapan dengan asisten pada periode ini.
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Percakapan"
          value={integer.format(totals.conversations)}
          note={`${integer.format(totals.messages)} pesan pelanggan`}
          icon={<MessagesSquare />}
        />
        <MetricCard
          label="Item masuk keranjang"
          value={integer.format(totals.itemsAdded)}
          note="Ditambahkan asisten lewat chat"
          icon={<ShoppingBag />}
        />
        <MetricCard
          label="Berakhir dengan pesanan"
          value={integer.format(totals.sessionsWithOrder)}
          note={`${percent(totals.conversionBps)} dari percakapan`}
          icon={<Bot />}
        />
        <MetricCard
          label="Biaya LLM"
          value={usd.format(totals.costUsd)}
          note={`${usd.format(costPerConversation)} per percakapan`}
          icon={<Wallet />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Percakapan per hari" meta={period}>
          <CountBarChart
            caption="Percakapan dengan asisten per hari"
            valueLabel="percakapan"
            points={data.daily.map((day) => ({
              key: day.date,
              tick: day.date.slice(8),
              title: dateOnly(day.date),
              value: day.conversations,
            }))}
          />
        </Panel>
        <Panel
          title="Jam tersibuk"
          meta="Pesan pelanggan per jam (waktu resto)"
        >
          <CountBarChart
            caption="Pesan pelanggan per jam"
            valueLabel="pesan"
            fit
            tickEvery={3}
            points={data.hourly.map((value, hour) => ({
              key: String(hour),
              tick: String(hour),
              title: `${String(hour).padStart(2, '0')}.00–${String(hour).padStart(2, '0')}.59`,
              value,
            }))}
          />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Dampak ke pesanan">
          <ValueRow
            label="Item ditambahkan lewat chat"
            value={integer.format(totals.itemsAdded)}
          />
          <ValueRow
            label="Percakapan berakhir dengan pesanan"
            note="Pesanan kedaluwarsa atau dibatalkan tidak dihitung"
            value={integer.format(totals.sessionsWithOrder)}
          />
          <ValueRow
            label="Tingkat konversi"
            value={percent(totals.conversionBps)}
            strong
          />
          <p className="text-xs leading-5 text-muted-foreground">
            Item yang ditambahkan dengan tombol pada kartu menu di chat tercatat
            sebagai pesanan biasa, bukan item lewat chat.
          </p>
        </Panel>
        <Panel title="Kualitas layanan">
          <ValueRow
            label="Teks pertama muncul"
            note="Median · 95% percakapan"
            value={`${seconds(totals.firstTextP50Ms)} · ${seconds(totals.firstTextP95Ms)}`}
          />
          <ValueRow
            label="Durasi balasan lengkap"
            note="95% percakapan"
            value={seconds(totals.turnP95Ms)}
          />
          <ValueRow
            label="Balasan gagal"
            note={`${integer.format(totals.failedTurns)} giliran`}
            value={percent(totals.failureBps)}
            tone={totals.failedTurns > 0 ? 'warning' : undefined}
          />
          <ValueRow
            label="Terputus sebelum selesai"
            value={integer.format(totals.abortedTurns)}
          />
          <ValueRow
            label="Pesan dari tombol cepat"
            value={integer.format(totals.quickReplyMessages)}
          />
        </Panel>
        <Panel title="Biaya LLM" meta="Estimasi dari harga per token">
          <ValueRow
            label="Token masuk"
            value={integer.format(totals.tokensIn)}
          />
          <ValueRow
            label="Token keluar"
            value={integer.format(totals.tokensOut)}
          />
          <ValueRow
            label="Total biaya"
            value={usd.format(totals.costUsd)}
            strong
          />
          <p className="text-xs leading-5 text-muted-foreground">
            Tagihan sebenarnya mengikuti akun penyedia LLM. Batas anggaran
            dipasang di akun penyedia.
          </p>
        </Panel>
      </div>
    </div>
  )
}

type AssistantSummaryPanelProps = {
  tenantId: string
  timezone: string
  search: ReportSearch
}

/** Ringkasan di Dashboard Owner; gagal atau di luar 30 hari tidak mengganggu laporan lain. */
export function AssistantSummaryPanel({
  tenantId,
  timezone,
  search,
}: AssistantSummaryPanelProps) {
  const range = resolveAssistantRange(search, timezone)
  const query = useReportingAssistant(tenantId, range.input ?? {}, !range.error)
  return (
    <Panel title="Asisten AI" meta="Percakapan dengan asisten pemesanan">
      {range.error ? (
        <PanelEmpty
          text={`Data asisten hanya tersedia untuk ${ASSISTANT_RETENTION_DAYS} hari terakhir.`}
        />
      ) : query.isPending ? (
        <PanelEmpty text="Memuat…" />
      ) : query.isError ? (
        <PanelEmpty
          text={apiErrorMessage(
            query.error,
            'Data asisten belum dapat dimuat.',
          )}
        />
      ) : (
        <>
          <ValueRow
            label="Percakapan"
            note={`${integer.format(query.data.totals.messages)} pesan`}
            value={integer.format(query.data.totals.conversations)}
          />
          <ValueRow
            label="Berakhir dengan pesanan"
            note={`${percent(query.data.totals.conversionBps)} dari percakapan`}
            value={integer.format(query.data.totals.sessionsWithOrder)}
          />
          <ValueRow
            label="Biaya LLM"
            value={usd.format(query.data.totals.costUsd)}
          />
        </>
      )}
      <ReportLink
        to="/assistant"
        search={range.error ? { period: '30d' } : search}
      >
        Lihat laporan asisten →
      </ReportLink>
    </Panel>
  )
}
