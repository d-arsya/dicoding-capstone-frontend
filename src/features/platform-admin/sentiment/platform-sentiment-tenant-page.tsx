import { Link } from '@tanstack/react-router'
import { MessageSquare, RefreshCw, Smile, Star } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import {
  MetricCard,
  Panel,
  PanelEmpty,
  ValueRow,
} from '#/features/owner-dashboard/components/report-blocks'
import { integer } from '#/features/owner-dashboard/reporting-format'
import { usePlatformSentimentTenant } from '#/hooks/use-platform-sentiment'
import { apiErrorMessage } from '#/lib/api/errors'

type PlatformSentimentTenantPageProps = {
  tenantId: string
  days: number
}

export function PlatformSentimentTenantPage({
  tenantId,
  days,
}: PlatformSentimentTenantPageProps) {
  const detail = usePlatformSentimentTenant(tenantId, days)

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6">
      <header>
        <Link
          to="/platform/sentiment"
          className="text-sm font-semibold text-primary hover:underline"
        >
          ← Semua tenant
        </Link>
        <p className="mt-3 text-xs font-semibold text-muted-foreground">
          Platform / Sentimen AI / Tenant
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {detail.data?.tenantName ?? 'Rincian sentimen tenant'}
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Angka agregat periode {days} hari terakhir. Isi komentar pelanggan
          tidak ditampilkan; pembukaan halaman ini dicatat di audit log.
        </p>
      </header>

      {detail.isPending ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : detail.isError ? (
        <FeedbackState
          variant="error"
          title="Rincian sentimen tenant belum dapat dimuat"
          description={apiErrorMessage(
            detail.error,
            'Periksa layanan sentimen lalu coba lagi.',
          )}
          action={
            <Button size="sm" onClick={() => void detail.refetch()}>
              Coba lagi
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Total ulasan"
              value={integer.format(detail.data.totals.totalReviews)}
              note={`Minggu ini: ${integer.format(detail.data.totals.thisWeekReviews)}`}
              icon={<MessageSquare />}
            />
            <MetricCard
              label="Rata-rata rating"
              value={
                detail.data.totals.averageRating !== null
                  ? `${detail.data.totals.averageRating.toFixed(2)} / 5`
                  : '—'
              }
              note="Skala bintang 1–5"
              icon={<Star />}
            />
            <MetricCard
              label="Positif / Netral / Negatif"
              value={`${integer.format(detail.data.totals.positiveCount)} / ${integer.format(detail.data.totals.neutralCount)} / ${integer.format(detail.data.totals.negativeCount)}`}
              note={`Belum dinilai: ${integer.format(detail.data.totals.unscoredCount)}`}
              icon={<Smile />}
            />
            <MetricCard
              label="Override Rate Admin"
              value={
                detail.data.totals.overrideRate !== null
                  ? `${detail.data.totals.overrideRate}%`
                  : '—'
              }
              note={`${integer.format(detail.data.totals.overrideCount)} / ${integer.format(detail.data.totals.manualLabeledCount)} koreksi manual`}
              icon={<RefreshCw />}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel
              title="Distribusi Rating Bintang"
              meta="Jumlah ulasan berdasarkan rating 1 sampai 5."
            >
              {(() => {
                const maxCount = Math.max(
                  1,
                  ...detail.data.ratingDistribution.map((b) => b.count),
                )
                return (
                  <div className="space-y-3">
                    {detail.data.ratingDistribution.map((bucket) => (
                      <div
                        key={bucket.rating}
                        className="flex items-center gap-3"
                      >
                        <span className="flex w-10 items-center gap-1 text-xs font-bold">
                          {bucket.rating}
                          <Star className="size-3.5 fill-warning text-warning" />
                        </span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${Math.round((bucket.count / maxCount) * 100)}%`,
                            }}
                          />
                        </div>
                        <span className="w-10 text-right text-xs font-semibold text-muted-foreground">
                          {integer.format(bucket.count)}
                        </span>
                      </div>
                    ))}
                  </div>
                )
              })()}
            </Panel>

            <Panel
              title="Breakdown per Versi Model"
              meta="Statistik scoring dan override rate per versi artefak."
            >
              {detail.data.byModelVersion.length === 0 ? (
                <PanelEmpty text="Belum ada ulasan yang dinilai oleh model AI pada periode ini." />
              ) : (
                <div className="space-y-3">
                  {detail.data.byModelVersion.map((ver) => (
                    <ValueRow
                      key={ver.modelVersion}
                      label={ver.modelVersion}
                      note={`${integer.format(ver.totalScored)} dinilai · ${integer.format(ver.manualLabeledCount)} koreksi manual`}
                      value={
                        ver.overrideRate !== null
                          ? `Override ${ver.overrideRate}%`
                          : 'Override —'
                      }
                    />
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}
