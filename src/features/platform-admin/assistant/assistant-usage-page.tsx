import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowDown,
  ArrowUp,
  Bot,
  MessagesSquare,
  ShoppingBag,
  Wallet,
} from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import {
  AssistantIntentHealthPanel,
  AssistantIntentPanel,
} from '#/features/owner-dashboard/components/assistant-intent-panels'
import { COMPLAINT_CATEGORY_LABEL } from '#/features/cashier/complaint-copy'
import { CountBarChart } from '#/features/owner-dashboard/components/count-bar-chart'
import { RecommendationPanel } from '#/features/owner-dashboard/components/recommendation-panel'
import { PeriodControls } from '#/features/owner-dashboard/components/period-controls'
import {
  Panel,
  ValueRow,
} from '#/features/owner-dashboard/components/report-blocks'
import {
  dateOnly,
  integer,
  percent,
  seconds,
  usd,
} from '#/features/owner-dashboard/reporting-format'
import {
  dayCount,
  resolveAssistantRange,
} from '#/features/owner-dashboard/reporting-search'
import type { ReportSearch } from '#/features/owner-dashboard/reporting-search'
import { usePlatformAssistantUsage } from '#/hooks/use-platform'
import { apiErrorMessage } from '#/lib/api/errors'
import type { PlatformAssistantUsage } from '#/lib/api/platform'
import { cn } from '#/lib/utils'
import {
  changeBps,
  changeLabel,
  monthlyProjection,
  sortTenants,
  tenantProblems,
} from './platform-assistant'
import type { SortDirection, TenantSortKey } from './platform-assistant'

type TenantUsage = PlatformAssistantUsage['tenants'][number]

type AssistantUsagePageProps = {
  search: ReportSearch
  onSearchChange: (search: ReportSearch) => void
}

/** Agregat Asisten AI semua tenant; tanpa isi percakapan (PRD Fase 2). */
export function AssistantUsagePage({
  search,
  onSearchChange,
}: AssistantUsagePageProps) {
  // Hari dihitung dalam UTC karena tenant bisa berbeda zona waktu.
  const range = resolveAssistantRange(search, 'UTC')
  const usage = usePlatformAssistantUsage(range.input ?? {}, !range.error)

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6">
      <header>
        <p className="text-xs font-semibold text-muted-foreground">
          Platform / Asisten AI
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Pemakaian Asisten AI
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Angka agregat semua tenant, hari dalam UTC. Isi percakapan tidak
          ditampilkan dan hanya disimpan 30 hari.
        </p>
      </header>

      <PeriodControls
        key={`${search.period ?? 'today'}:${search.from ?? ''}:${search.to ?? ''}`}
        search={search}
        timezone="UTC"
        onChange={onSearchChange}
      />

      {range.error ? (
        <FeedbackState
          variant="error"
          title="Rentang tidak valid"
          description={range.error}
        />
      ) : usage.isPending ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : usage.isError ? (
        <FeedbackState
          variant="error"
          title="Pemakaian asisten belum dapat dimuat"
          description={apiErrorMessage(
            usage.error,
            'Periksa layanan asisten lalu coba lagi.',
          )}
          action={
            <Button size="sm" onClick={() => void usage.refetch()}>
              Coba lagi
            </Button>
          }
        />
      ) : (
        <UsageContent data={usage.data} search={search} />
      )}
    </div>
  )
}

type UsageContentProps = {
  data: PlatformAssistantUsage
  search: ReportSearch
}

function UsageContent({ data, search }: UsageContentProps) {
  const { totals, previous } = data
  const days = dayCount(data.period.from, data.period.to)
  const compare = (current: number, before: number | undefined) =>
    changeLabel(changeBps(current, before), days)
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Tenant dengan asisten aktif"
          value={`${integer.format(totals.tenantsWithChatbot)} / ${integer.format(totals.tenants)}`}
          note="Tenant aktif di platform"
          icon={<Bot />}
        />
        <SummaryCard
          label="Percakapan"
          value={integer.format(totals.conversations)}
          note={compare(totals.conversations, previous?.conversations)}
          icon={<MessagesSquare />}
        />
        <SummaryCard
          label="Berakhir dengan pesanan"
          value={`${integer.format(totals.sessionsWithOrder)} · ${percent(totals.conversionBps)}`}
          note={compare(totals.sessionsWithOrder, previous?.sessionsWithOrder)}
          icon={<ShoppingBag />}
        />
        <SummaryCard
          label="Biaya LLM"
          value={usd.format(totals.costUsd)}
          note={`≈ ${usd.format(monthlyProjection(totals.costUsd, days))} per 30 hari · ${compare(totals.costUsd, previous?.costUsd)}`}
          icon={<Wallet />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Panel
          title="Percakapan per hari"
          meta={`${dateOnly(data.period.from)} – ${dateOnly(data.period.to)} · UTC`}
        >
          <CountBarChart
            caption="Percakapan semua tenant per hari"
            valueLabel="percakapan"
            points={data.daily.map((day) => ({
              key: day.date,
              tick: day.date.slice(8),
              title: dateOnly(day.date),
              value: day.conversations,
            }))}
          />
        </Panel>
        <Panel title="Jam tersibuk" meta="Pesan pelanggan per jam (UTC)">
          <CountBarChart
            caption="Pesan pelanggan semua tenant per jam"
            valueLabel="pesan"
            fit
            tickEvery={3}
            points={data.hourly.map((value, hour) => ({
              key: String(hour),
              tick: String(hour),
              title: `${String(hour).padStart(2, '0')}.00–${String(hour).padStart(2, '0')}.59 UTC`,
              value,
            }))}
          />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Kualitas layanan" meta="Semua tenant">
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
        </Panel>
        <Panel title="Pemakaian" meta="Semua tenant">
          <ValueRow
            label="Pesan pelanggan"
            note={compare(totals.messages, previous?.messages)}
            value={integer.format(totals.messages)}
          />
          <ValueRow
            label="Pesan dari tombol cepat"
            value={integer.format(totals.quickReplyMessages)}
          />
          <ValueRow
            label="Item ditambahkan lewat chat"
            value={integer.format(totals.itemsAdded)}
          />
          <ValueRow
            label="Token masuk · keluar"
            value={`${integer.format(totals.tokensIn)} · ${integer.format(totals.tokensOut)}`}
          />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        <AssistantIntentPanel intents={data.intents} />
        {data.intents?.health ? (
          <AssistantIntentHealthPanel health={data.intents.health} />
        ) : null}
      </div>

      <PlatformComplaintsPanel data={data} />

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        <RecommendationPanel report={data.recommendations} combined />
        <CoPurchaseStatusPanel tenants={data.tenants} />
      </div>

      <TenantTable tenants={data.tenants} search={search} />
    </>
  )
}

const COLUMNS: Array<{ key: TenantSortKey; label: string }> = [
  { key: 'conversations', label: 'Percakapan' },
  { key: 'sessionsWithOrder', label: 'Berakhir pesanan' },
  { key: 'failureBps', label: 'Gagal' },
  { key: 'firstTextP95Ms', label: 'Teks pertama p95' },
  { key: 'costUsd', label: 'Biaya' },
]

type TenantTableProps = {
  tenants: TenantUsage[]
  search: ReportSearch
}

function TenantTable({ tenants, search }: TenantTableProps) {
  const [sort, setSort] = useState<{
    key: TenantSortKey
    direction: SortDirection
  }>({ key: 'costUsd', direction: 'desc' })
  const rows = sortTenants(tenants, sort.key, sort.direction)
  const toggle = (key: TenantSortKey) =>
    setSort((current) =>
      current.key === key
        ? {
            key,
            direction: current.direction === 'desc' ? 'asc' : 'desc',
          }
        : { key, direction: key === 'name' ? 'asc' : 'desc' },
    )

  return (
    <TableCard>
      {tenants.length === 0 ? (
        <TableEmpty
          title="Belum ada tenant aktif"
          description="Angka muncul setelah tenant diaktifkan."
        />
      ) : (
        <>
          <div className="divide-y divide-border md:hidden">
            {rows.map((tenant) => (
              <TenantCard
                key={tenant.tenantId}
                tenant={tenant}
                search={search}
              />
            ))}
          </div>
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <SortButton
                      label="Tenant"
                      active={sort.key === 'name'}
                      direction={sort.direction}
                      onClick={() => toggle('name')}
                    />
                  </TableHead>
                  {COLUMNS.map((column) => (
                    <TableHead key={column.key} className="text-right">
                      <SortButton
                        label={column.label}
                        active={sort.key === column.key}
                        direction={sort.direction}
                        onClick={() => toggle(column.key)}
                        alignEnd
                      />
                    </TableHead>
                  ))}
                  <TableHead className="text-right">Per percakapan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((tenant) => (
                  <TableRow key={tenant.tenantId}>
                    <TableCell>
                      <TenantName tenant={tenant} search={search} />
                    </TableCell>
                    <TableCell className="text-right">
                      {integer.format(tenant.conversations)}
                    </TableCell>
                    <TableCell className="text-right">
                      {integer.format(tenant.sessionsWithOrder)}
                      <span className="ml-1 text-xs text-muted-foreground">
                        ({percent(tenant.conversionBps)})
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {percent(tenant.failureBps)}
                    </TableCell>
                    <TableCell className="text-right">
                      {seconds(tenant.firstTextP95Ms)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {usd.format(tenant.costUsd)}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {tenant.conversations
                        ? usd.format(tenant.costUsd / tenant.conversations)
                        : '–'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </TableCard>
  )
}

type SortButtonProps = {
  label: string
  active: boolean
  direction: SortDirection
  onClick: () => void
  alignEnd?: boolean
}

function SortButton({
  label,
  active,
  direction,
  onClick,
  alignEnd = false,
}: SortButtonProps) {
  const Icon = direction === 'desc' ? ArrowDown : ArrowUp
  return (
    <button
      type="button"
      onClick={onClick}
      aria-sort={
        active ? (direction === 'desc' ? 'descending' : 'ascending') : 'none'
      }
      className={cn(
        // Tombol tidak mewarisi huruf kapital dan spasi huruf dari header tabel.
        'inline-flex items-center gap-1 font-semibold [letter-spacing:inherit] [text-transform:inherit] hover:text-foreground',
        alignEnd && 'flex-row-reverse',
        active && 'text-foreground',
      )}
    >
      {label}
      <Icon
        aria-hidden="true"
        className={cn('size-3.5', active ? 'opacity-100' : 'opacity-0')}
      />
    </button>
  )
}

type TenantNameProps = {
  tenant: TenantUsage
  search: ReportSearch
}

function TenantName({ tenant, search }: TenantNameProps) {
  const problems = tenantProblems(tenant)
  return (
    <div className="min-w-0 space-y-1">
      <Link
        to="/platform/assistant/$tenantId"
        params={{ tenantId: tenant.tenantId }}
        search={search}
        className="font-semibold text-foreground hover:text-primary hover:underline"
      >
        {tenant.name}
      </Link>
      <p className="text-xs text-muted-foreground">{tenant.slug}</p>
      <div className="flex flex-wrap gap-1">
        {tenant.chatbotEnabled ? null : (
          <Badge variant="neutral">Asisten nonaktif</Badge>
        )}
        {problems.length ? (
          <Badge variant="warning" title={problems.join(' · ')}>
            Perlu dicek: {problems.join(' · ')}
          </Badge>
        ) : null}
      </div>
    </div>
  )
}

function TenantCard({ tenant, search }: TenantNameProps) {
  return (
    <div className="space-y-3 p-4">
      <TenantName tenant={tenant} search={search} />
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <Stat label="Percakapan" value={integer.format(tenant.conversations)} />
        <Stat
          label="Berakhir pesanan"
          value={`${integer.format(tenant.sessionsWithOrder)} (${percent(tenant.conversionBps)})`}
        />
        <Stat label="Gagal" value={percent(tenant.failureBps)} />
        <Stat label="Teks pertama p95" value={seconds(tenant.firstTextP95Ms)} />
        <Stat label="Biaya" value={usd.format(tenant.costUsd)} />
      </dl>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted px-3 py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold text-foreground">{value}</dd>
    </div>
  )
}

type SummaryCardProps = {
  label: string
  value: string
  note: string
  icon: ReactNode
}

function SummaryCard({ label, value, note, icon }: SummaryCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-4 sm:p-5">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary [&_svg]:size-5">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
        </div>
      </CardContent>
    </Card>
  )
}

type PlatformComplaintsPanelProps = {
  data: PlatformAssistantUsage
}

/** Angka keluhan chat semua tenant; ringkasan keluhan tidak dikirim ke Platform Admin. */
function PlatformComplaintsPanel({ data }: PlatformComplaintsPanelProps) {
  const { complaints } = data
  const top = [...data.tenants]
    .filter((tenant) => tenant.complaints > 0)
    .sort((a, b) => b.complaints - a.complaints)
    .slice(0, 5)
  return (
    <Panel
      title="Keluhan dari asisten chat"
      meta={`${integer.format(complaints.total)} keluhan · ${integer.format(complaints.active)} belum ditangani · UTC`}
    >
      <div className="flex flex-wrap gap-2">
        {(
          Object.keys(COMPLAINT_CATEGORY_LABEL) as Array<
            keyof typeof COMPLAINT_CATEGORY_LABEL
          >
        ).map((key) => (
          <Badge
            key={key}
            variant={complaints.byCategory[key] ? 'danger' : 'neutral'}
          >
            {COMPLAINT_CATEGORY_LABEL[key]}: {complaints.byCategory[key]}
          </Badge>
        ))}
      </div>
      {top.length ? (
        top.map((tenant) => (
          <ValueRow
            key={tenant.tenantId}
            label={tenant.name}
            note={tenant.slug}
            value={`${integer.format(tenant.complaints)} keluhan`}
          />
        ))
      ) : (
        <p className="text-sm text-muted-foreground">
          Tidak ada keluhan pada periode ini.
        </p>
      )}
    </Panel>
  )
}

type CoPurchaseStatusPanelProps = {
  tenants: PlatformAssistantUsage['tenants']
}

/**
 * Kesiapan rekomendasi "Sering dibeli bersama" per tenant: aktif otomatis setelah
 * pesanan berisi minimal 2 menu mencapai ambang dalam 90 hari terakhir.
 */
function CoPurchaseStatusPanel({ tenants }: CoPurchaseStatusPanelProps) {
  const rows = tenants
    .flatMap((tenant) =>
      tenant.coPurchase
        ? [
            {
              id: tenant.tenantId,
              name: tenant.name,
              status: tenant.coPurchase,
            },
          ]
        : [],
    )
    .sort((a, b) => b.status.multiItemOrders - a.status.multiItemOrders)
  return (
    <Panel
      title="Data pembelian bersama"
      meta="Pesanan berisi minimal 2 menu, 90 hari terakhir"
    >
      {rows.length ? (
        rows
          .slice(0, 8)
          .map(({ id, name, status }) => (
            <ValueRow
              key={id}
              label={name}
              note={
                status.active
                  ? 'Rekomendasi "Sering dibeli bersama" aktif'
                  : `Aktif setelah ${integer.format(status.threshold)} pesanan`
              }
              value={`${integer.format(status.multiItemOrders)} / ${integer.format(status.threshold)}`}
            />
          ))
      ) : (
        <p className="text-sm text-muted-foreground">Belum ada tenant aktif.</p>
      )}
    </Panel>
  )
}
