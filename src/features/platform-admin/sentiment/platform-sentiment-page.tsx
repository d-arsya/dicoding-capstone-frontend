import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Smile,
  Star,
} from 'lucide-react'
import { toast } from 'sonner'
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
  MetricCard,
  MiniMetric,
  Panel,
  PanelEmpty,
} from '#/features/owner-dashboard/components/report-blocks'
import { integer } from '#/features/owner-dashboard/reporting-format'
import {
  usePlatformSentimentOverview,
  useReloadPlatformSentimentModel,
} from '#/hooks/use-platform-sentiment'
import { apiErrorMessage } from '#/lib/api/errors'
import { cn } from '#/lib/utils'

const DAY_OPTIONS = [7, 30, 90, 365] as const

export function PlatformSentimentPage() {
  const [days, setDays] = useState<number>(30)
  const overview = usePlatformSentimentOverview(days)
  const reloadModel = useReloadPlatformSentimentModel()

  const handleReload = () => {
    reloadModel.mutate(undefined, {
      onSuccess: (res) => {
        toast.success(`Model ${res.modelVersion} berhasil dimuat ulang.`)
      },
      onError: (err) => {
        toast.error(
          apiErrorMessage(err, 'Gagal memuat ulang model sentimen dari S3.'),
        )
      },
    })
  }

  const totals = overview.data?.totals
  const scoredTotal = totals
    ? totals.positiveCount + totals.neutralCount + totals.negativeCount
    : 0
  const positivePct =
    totals && scoredTotal > 0
      ? Math.round((totals.positiveCount / scoredTotal) * 100)
      : null

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-muted-foreground">
            Platform / Sentimen AI
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Sentimen Ulasan Lintas Tenant
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Angka agregat kepuasan, akurasi model AI, dan Override Rate semua
            tenant. Isi komentar pelanggan tidak ditampilkan.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          loading={reloadModel.isPending}
          onClick={handleReload}
        >
          <RefreshCw />
          Reload Model S3
        </Button>
      </header>

      {/* Period Filter matching Platform Admin style */}
      <div className="flex flex-wrap items-center gap-2">
        {DAY_OPTIONS.map((option) => (
          <Button
            key={option}
            type="button"
            size="sm"
            variant={days === option ? 'primary' : 'outline'}
            onClick={() => setDays(option)}
          >
            {option === 365 ? '1 Tahun' : `${option} Hari`}
          </Button>
        ))}
      </div>

      {overview.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-20 rounded-2xl" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : overview.isError ? (
        <FeedbackState
          variant="error"
          title="Dashboard sentimen belum dapat dimuat"
          description={apiErrorMessage(
            overview.error,
            'Periksa layanan sentimen lalu coba lagi.',
          )}
          action={
            <Button size="sm" onClick={() => void overview.refetch()}>
              Coba lagi
            </Button>
          }
        />
      ) : (
        <>
          {/* Model Health Card */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5',
                    overview.data.modelHealth.ready
                      ? 'bg-success-soft text-success-foreground'
                      : 'bg-warning-soft text-warning-foreground',
                  )}
                >
                  {overview.data.modelHealth.ready ? (
                    <CheckCircle2 />
                  ) : (
                    <ShieldAlert />
                  )}
                </span>
                <div>
                  <p className="text-sm font-bold text-foreground">
                    Layanan Model Sentimen:{' '}
                    {overview.data.modelHealth.ready
                      ? 'Aktif & Siap'
                      : overview.data.modelHealth.configured
                        ? 'Tidak Tersedia'
                        : 'Belum Dikonfigurasi'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Versi aktif:{' '}
                    <span className="font-mono font-semibold text-foreground">
                      {overview.data.modelHealth.modelVersion ?? '—'}
                    </span>
                  </p>
                </div>
              </div>
              <Badge variant="neutral" showDot={false}>
                <Cpu className="size-3.5" />
                Agregat saja · Tanpa PII
              </Badge>
            </CardContent>
          </Card>

          {/* KPI Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label={`Total ulasan (${days} hari)`}
              value={integer.format(overview.data.totals.totalReviews)}
              note={`Minggu ini: ${integer.format(overview.data.totals.thisWeekReviews)}`}
              icon={<MessageSquare />}
            />
            <MetricCard
              label="Sentimen positif"
              value={positivePct !== null ? `${positivePct}%` : '—'}
              note={`Negatif: ${integer.format(overview.data.totals.negativeCount)} · Netral: ${integer.format(overview.data.totals.neutralCount)}`}
              icon={<Smile />}
            />
            <MetricCard
              label="Override Rate Admin"
              value={
                overview.data.totals.overrideRate !== null
                  ? `${overview.data.totals.overrideRate}%`
                  : '—'
              }
              note={`${integer.format(overview.data.totals.overrideCount)} / ${integer.format(overview.data.totals.manualLabeledCount)} koreksi manual`}
              icon={<RefreshCw />}
            />
            <MetricCard
              label="Perlu dicek / Gagal AI"
              value={`${integer.format(overview.data.totals.needsReviewCount)} / ${integer.format(overview.data.totals.failedCount)}`}
              note={
                overview.data.totals.averageRating !== null
                  ? `Rata-rata rating: ${overview.data.totals.averageRating.toFixed(2)} / 5`
                  : 'Belum ada rating'
              }
              icon={<AlertTriangle />}
            />
          </div>

          {/* Model Version Breakdown */}
          <Panel
            title="Performa per Versi Model"
            meta="Jumlah ulasan yang dinilai dan tingkat koreksi manual per versi artefak."
          >
            {overview.data.byModelVersion.length === 0 ? (
              <PanelEmpty text="Belum ada ulasan yang dinilai oleh model AI pada periode ini." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {overview.data.byModelVersion.map((ver) => (
                  <MiniMetric
                    key={ver.modelVersion}
                    label={ver.modelVersion}
                    value={`${integer.format(ver.totalScored)} dinilai`}
                    note={`Koreksi manual: ${integer.format(ver.manualLabeledCount)} · Override: ${ver.overrideRate !== null ? `${ver.overrideRate}%` : '—'}`}
                  />
                ))}
              </div>
            )}
          </Panel>

          {/* Per-Tenant Table using TableCard */}
          <TableCard>
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-base font-bold text-foreground">
                Ringkasan per Tenant
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Klik Detail untuk melihat rincian agregat satu tenant (dicatat
                di audit log platform).
              </p>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead className="text-right">Ulasan</TableHead>
                  <TableHead className="text-right">Rating</TableHead>
                  <TableHead className="text-right">Positif</TableHead>
                  <TableHead className="text-right">Netral</TableHead>
                  <TableHead className="text-right">Negatif</TableHead>
                  <TableHead className="text-right">Override</TableHead>
                  <TableHead className="text-right">Cek / Gagal</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.data.tenants.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9}>
                      <TableEmpty title="Belum ada tenant terdaftar." />
                    </TableCell>
                  </TableRow>
                ) : (
                  overview.data.tenants.map((tenant) => (
                    <TableRow key={tenant.tenantId}>
                      <TableCell>
                        <p className="font-semibold text-foreground">
                          {tenant.tenantName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {tenant.slug}
                        </p>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {integer.format(tenant.totalReviews)}
                      </TableCell>
                      <TableCell className="text-right">
                        {tenant.averageRating !== null ? (
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Star className="size-3.5 fill-warning text-warning" />
                            {tenant.averageRating.toFixed(1)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium text-success-foreground">
                        {integer.format(tenant.positiveCount)}
                      </TableCell>
                      <TableCell className="text-right font-medium text-warning-foreground">
                        {integer.format(tenant.neutralCount)}
                      </TableCell>
                      <TableCell className="text-right font-medium text-danger-foreground">
                        {integer.format(tenant.negativeCount)}
                      </TableCell>
                      <TableCell className="text-right">
                        {tenant.overrideRate !== null
                          ? `${tenant.overrideRate}%`
                          : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        {tenant.needsReviewCount > 0 ||
                        tenant.failedCount > 0 ? (
                          <Badge variant="warning">
                            {tenant.needsReviewCount} / {tenant.failedCount}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">0 / 0</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          to="/platform/sentiment/$tenantId"
                          params={{ tenantId: tenant.tenantId }}
                          search={{ days }}
                          className="text-sm font-semibold text-primary hover:underline"
                        >
                          Detail
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableCard>
        </>
      )}
    </div>
  )
}
