import { useEffect, useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Download,
  RefreshCw,
  Smile,
  Star,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import {
  MetricCard,
  Panel,
} from '#/features/owner-dashboard/components/report-blocks'
import { integer } from '#/features/owner-dashboard/reporting-format'
import {
  useExportLabeledReviews,
  useRetryReviewSentiment,
  useReviews,
  useReviewsSummary,
  useSetManualSentiment,
} from '#/hooks/use-reviews'
import { apiErrorMessage } from '#/lib/api/errors'
import type {
  ListReviewsParams,
  ReviewAiStatus,
  ReviewExportRow,
  ReviewItem,
  ReviewSentimentLabel,
} from '#/lib/api/reviews'
import type { TenantRole } from '#/lib/api/tenant'
import { cn } from '#/lib/utils'
import { ComplaintsSection } from './components/complaints-section'
import { REVIEW_COPY } from './review-copy'

export function canRelabelReviews(role: TenantRole): boolean {
  return role === 'admin'
}

export function reviewMutationControls(
  canRelabel: boolean,
  aiStatus: ReviewAiStatus,
) {
  return {
    showSaveButton: canRelabel,
    sentimentButtonsDisabled: !canRelabel,
    showRetryAiButton: canRelabel && aiStatus === 'failed',
  }
}

type ReviewsDashboardPageProps = {
  tenantId: string
  canRelabel: boolean
}

type FilterKey = 'all' | 'negative' | 'low_confidence' | 'positive' | 'neutral'

const SENTIMENT_OPTIONS: ReadonlyArray<{
  value: ReviewSentimentLabel
  label: string
  dotClass: string
}> = [
  { value: 'positive', label: 'Positif', dotClass: 'bg-success-foreground' },
  { value: 'neutral', label: 'Netral', dotClass: 'bg-warning-foreground' },
  { value: 'negative', label: 'Negatif', dotClass: 'bg-danger-foreground' },
]

export function ReviewsDashboardPage({
  tenantId,
  canRelabel,
}: ReviewsDashboardPageProps) {
  const [filter, setFilter] = useState<FilterKey>('all')
  const [page, setPage] = useState(1)
  const [selectedReview, setSelectedReview] = useState<ReviewItem | null>(null)
  const [draftSentiment, setDraftSentiment] =
    useState<ReviewSentimentLabel>('neutral')
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const sync = () => setIsDesktop(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const queryParams: ListReviewsParams = {
    page,
    pageSize: 20,
    ...(filter === 'negative' ? { sentiment: 'negative' } : {}),
    ...(filter === 'positive' ? { sentiment: 'positive' } : {}),
    ...(filter === 'neutral' ? { sentiment: 'neutral' } : {}),
    ...(filter === 'low_confidence' ? { needsReview: true } : {}),
  }

  const summary = useReviewsSummary()
  const reviews = useReviews(queryParams)
  const setManual = useSetManualSentiment()
  const retryAi = useRetryReviewSentiment()
  const exportLabeled = useExportLabeledReviews()

  const copy = REVIEW_COPY.id

  const openEditor = (item: ReviewItem) => {
    setSelectedReview(item)
    setDraftSentiment(item.manualSentiment ?? item.aiSentiment ?? 'neutral')
  }

  const handleSaveLabel = () => {
    if (!selectedReview || !canRelabel) return
    setManual.mutate(
      { reviewId: selectedReview.id, sentiment: draftSentiment },
      {
        onSuccess: (updated) => {
          setSelectedReview(updated)
          toast.success('Label manual berhasil disimpan.')
        },
        onError: (err) => {
          toast.error(apiErrorMessage(err, 'Gagal menyimpan label manual.'))
        },
      },
    )
  }

  const handleRetryAi = (reviewId: string) => {
    retryAi.mutate(reviewId, {
      onSuccess: () => {
        toast.success('Analisis sentimen AI dijadwalkan ulang.')
      },
      onError: (err) => {
        toast.error(apiErrorMessage(err, 'Gagal menjadwalkan ulang AI.'))
      },
    })
  }

  const handleExportCsv = () => {
    exportLabeled.mutate(undefined, {
      onSuccess: (rows) => {
        if (!rows.length) {
          toast.info('Belum ada ulasan berlabel manual untuk diekspor.')
          return
        }
        downloadCsv(rows)
        toast.success(`${rows.length} ulasan berlabel diekspor ke CSV.`)
      },
      onError: (err) => {
        toast.error(apiErrorMessage(err, 'Gagal mengekspor dataset ulasan.'))
      },
    })
  }

  const scoredTotal = summary.data
    ? summary.data.positiveCount +
      summary.data.neutralCount +
      summary.data.negativeCount
    : 0
  const positivePct =
    summary.data && scoredTotal > 0
      ? Math.round((summary.data.positiveCount / scoredTotal) * 100)
      : null

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-muted-foreground">
            Tenant / Ulasan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Ulasan Pelanggan
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Pantau kepuasan pelanggan, periksa prediksi sentimen ragu, dan
            koreksi label manual untuk melatih ulang model AI.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          loading={exportLabeled.isPending}
          onClick={handleExportCsv}
        >
          <Download />
          Ekspor Dataset CSV
        </Button>
      </header>

      {/* KPI Cards */}
      {summary.isPending ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Sentimen positif"
            value={positivePct !== null ? `${positivePct}%` : '—'}
            note={
              summary.data
                ? `${integer.format(summary.data.positiveCount)} positif · ${integer.format(summary.data.negativeCount)} negatif`
                : 'Belum ada data'
            }
            icon={<Smile />}
          />
          <MetricCard
            label="Ulasan minggu ini"
            value={
              summary.data ? integer.format(summary.data.thisWeekReviews) : '—'
            }
            note={
              summary.data
                ? `Total ${integer.format(summary.data.totalReviews)} ulasan`
                : '7 hari terakhir'
            }
            icon={<CalendarDays />}
          />
          <MetricCard
            label="Rata-rata rating"
            value={
              summary.data?.averageRating !== null &&
              summary.data?.averageRating !== undefined
                ? `${summary.data.averageRating.toFixed(1)} / 5`
                : '—'
            }
            note={
              summary.data
                ? `${integer.format(summary.data.manualLabeledCount)} dikoreksi manual`
                : 'Skala 1 sampai 5'
            }
            icon={<Star />}
          />
          <MetricCard
            label="Perlu dicek"
            value={
              summary.data ? integer.format(summary.data.needsReviewCount) : '—'
            }
            note="Keyakinan AI di zona ragu"
            icon={<AlertTriangle />}
          />
        </div>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'all', label: 'Semua' },
            { key: 'negative', label: 'Negatif' },
            { key: 'low_confidence', label: 'Perlu dicek' },
            { key: 'positive', label: 'Positif' },
            { key: 'neutral', label: 'Netral' },
          ] as const
        ).map((item) => (
          <Button
            key={item.key}
            type="button"
            size="sm"
            variant={filter === item.key ? 'primary' : 'outline'}
            onClick={() => {
              setFilter(item.key)
              setPage(1)
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {/* Master-Detail Layout */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          {reviews.isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
            </div>
          ) : reviews.isError ? (
            <FeedbackState
              variant="error"
              title="Daftar ulasan belum dapat dimuat"
              description={apiErrorMessage(
                reviews.error,
                'Periksa koneksi lalu coba lagi.',
              )}
              action={
                <Button size="sm" onClick={() => void reviews.refetch()}>
                  <RefreshCw /> Coba lagi
                </Button>
              }
            />
          ) : reviews.data.data.length === 0 ? (
            <FeedbackState
              variant="empty"
              title="Belum ada ulasan"
              description="Ulasan pelanggan yang sesuai filter akan tampil di sini."
            />
          ) : (
            <>
              {reviews.data.data.map((item) => {
                const isSelected = selectedReview?.id === item.id
                return (
                  <Card
                    key={item.id}
                    onClick={() => openEditor(item)}
                    className={cn(
                      'cursor-pointer transition-colors hover:border-primary/40',
                      isSelected &&
                        'border-primary bg-primary-soft/20 ring-1 ring-primary/30',
                    )}
                  >
                    <CardContent className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 font-bold text-foreground">
                            <Star className="size-3.5 fill-warning text-warning" />
                            {item.rating}
                          </span>
                          {item.tableCode ? (
                            <span className="font-semibold text-foreground">
                              {item.tableCode}
                            </span>
                          ) : null}
                          <span className="text-muted-foreground">
                            {formatReviewTime(item.createdAt)}
                          </span>
                        </div>
                        <SentimentBadge item={item} />
                      </div>

                      {item.comment ? (
                        <p className="text-sm leading-relaxed text-foreground">
                          {item.comment}
                        </p>
                      ) : (
                        <p className="text-xs italic text-muted-foreground">
                          Tanpa komentar tertulis
                        </p>
                      )}

                      {item.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {item.tags.map((tag) => (
                            <Badge key={tag} variant="neutral" showDot={false}>
                              {copy.tags[tag]}
                            </Badge>
                          ))}
                        </div>
                      ) : null}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
                        <div>
                          {item.aiNeedsReview && !item.manualSentiment ? (
                            <span className="inline-flex items-center gap-1 font-medium text-warning-foreground">
                              <AlertTriangle className="size-3.5" />
                              Keyakinan rendah · periksa label
                            </span>
                          ) : item.manualSentiment ? (
                            <span className="inline-flex items-center gap-1 font-medium text-success-foreground">
                              <CheckCircle2 className="size-3.5" />
                              Label manual tersimpan
                            </span>
                          ) : null}
                        </div>

                        {reviewMutationControls(canRelabel, item.aiStatus)
                          .showRetryAiButton ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            loading={retryAi.isPending}
                            onClick={(e) => {
                              e.stopPropagation()
                              handleRetryAi(item.id)
                            }}
                          >
                            <RefreshCw />
                            Ulangi AI
                          </Button>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}

              {reviews.data.meta.total > reviews.data.meta.limit ? (
                <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
                  <span>
                    Halaman {reviews.data.meta.page} dari{' '}
                    {Math.ceil(
                      reviews.data.meta.total / reviews.data.meta.limit,
                    )}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Sebelumnya
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={
                        page * reviews.data.meta.limit >=
                        reviews.data.meta.total
                      }
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Berikutnya
                    </Button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>

        {/* Desktop Side Panel: Fix Label */}
        <aside className="hidden lg:block">
          {selectedReview ? (
            <Panel
              title={canRelabel ? 'Perbaiki Label' : 'Detail Sentimen'}
              meta={
                selectedReview.invoiceNumber
                  ? `Order #${selectedReview.invoiceNumber}`
                  : undefined
              }
              className="sticky top-6"
            >
              <FixLabelContent
                review={selectedReview}
                canRelabel={canRelabel}
                draftSentiment={draftSentiment}
                onSelectSentiment={setDraftSentiment}
                onSave={handleSaveLabel}
                saving={setManual.isPending}
                onClose={() => setSelectedReview(null)}
              />
            </Panel>
          ) : (
            <Panel
              title="Detail & Koreksi Label"
              meta={canRelabel ? 'Mode Admin' : 'Mode baca saja (Owner)'}
            >
              <p className="text-sm text-muted-foreground">
                {canRelabel
                  ? 'Pilih salah satu ulasan di sebelah kiri untuk melihat detail prediksi AI dan memperbaiki label manual.'
                  : 'Pilih salah satu ulasan di sebelah kiri untuk melihat detail prediksi AI.'}
              </p>
            </Panel>
          )}
        </aside>
      </div>

      <ComplaintsSection tenantId={tenantId} />

      {/* Mobile Bottom Sheet: Fix Label */}
      <Dialog.Root
        open={Boolean(selectedReview) && !isDesktop}
        onOpenChange={(open) => {
          if (!open) setSelectedReview(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden" />
          <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl border-t border-border bg-card p-5 shadow-2xl outline-none lg:hidden">
            {selectedReview ? (
              <FixLabelContent
                review={selectedReview}
                canRelabel={canRelabel}
                draftSentiment={draftSentiment}
                onSelectSentiment={setDraftSentiment}
                onSave={handleSaveLabel}
                saving={setManual.isPending}
                onClose={() => setSelectedReview(null)}
                showMobileHeader
              />
            ) : null}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}

function FixLabelContent({
  review,
  canRelabel,
  draftSentiment,
  onSelectSentiment,
  onSave,
  saving,
  onClose,
  showMobileHeader = false,
}: {
  review: ReviewItem
  canRelabel: boolean
  draftSentiment: ReviewSentimentLabel
  onSelectSentiment: (value: ReviewSentimentLabel) => void
  onSave: () => void
  saving: boolean
  onClose: () => void
  showMobileHeader?: boolean
}) {
  const aiPct =
    review.aiConfidence != null ? Math.round(review.aiConfidence * 100) : null
  const aiLabelText = review.aiSentiment
    ? REVIEW_COPY.id.sentiments[review.aiSentiment]
    : 'Belum dinilai'

  return (
    <div className="space-y-4">
      {showMobileHeader ? (
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">
            {canRelabel ? 'Perbaiki Label' : 'Detail Sentimen'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}

      <div className="rounded-2xl bg-muted p-3.5 text-xs">
        <p className="text-muted-foreground">
          {review.tableCode ? `${review.tableCode} · ` : ''}
          {review.rating} bintang · AI: {aiLabelText}
          {aiPct !== null ? ` (${aiPct}%)` : ''}
        </p>
        <p className="mt-1.5 text-sm font-medium text-foreground">
          {review.comment ?? 'Tanpa komentar tertulis'}
        </p>
      </div>

      <div>
        <p className="text-xs font-semibold text-foreground">
          Sentimen yang benar
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {SENTIMENT_OPTIONS.map((option) => {
            const active = draftSentiment === option.value
            return (
              <button
                key={option.value}
                type="button"
                disabled={
                  reviewMutationControls(canRelabel, review.aiStatus)
                    .sentimentButtonsDisabled
                }
                onClick={() => onSelectSentiment(option.value)}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors',
                  active
                    ? 'border-primary bg-primary-soft text-primary ring-1 ring-primary'
                    : 'border-border bg-card text-foreground hover:bg-muted',
                  !canRelabel && 'cursor-not-allowed opacity-70',
                )}
              >
                <span className={cn('size-2 rounded-full', option.dotClass)} />
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Disimpan sebagai label manual dan dipakai untuk melatih ulang model
        sentimen. Rating bintang pelanggan tidak berubah.
      </p>

      {reviewMutationControls(canRelabel, review.aiStatus).showSaveButton ? (
        <div className="flex gap-2">
          <Button
            type="button"
            loading={saving}
            onClick={onSave}
            className="flex-1"
          >
            Simpan Label
          </Button>
          {!showMobileHeader ? (
            <Button type="button" variant="outline" onClick={onClose}>
              Tutup
            </Button>
          ) : null}
        </div>
      ) : (
        <p className="rounded-xl bg-muted px-3 py-2 text-center text-xs font-medium text-muted-foreground">
          Hanya Admin yang dapat mengubah label manual.
        </p>
      )}
    </div>
  )
}

function SentimentBadge({ item }: { item: ReviewItem }) {
  const effective = item.effectiveSentiment
  if (!effective) {
    return (
      <Badge variant={item.aiStatus === 'failed' ? 'danger' : 'neutral'}>
        {item.aiStatus === 'pending'
          ? 'Menunggu AI'
          : item.aiStatus === 'failed'
            ? 'AI Gagal'
            : 'Tanpa Label'}
      </Badge>
    )
  }

  const pct =
    !item.manualSentiment && item.aiConfidence != null
      ? ` ${Math.round(item.aiConfidence * 100)}%`
      : ''
  const label = REVIEW_COPY.id.sentiments[effective]

  if (item.aiNeedsReview && !item.manualSentiment) {
    return (
      <Badge variant="warning">
        {label}
        {pct}
      </Badge>
    )
  }

  const variant =
    effective === 'positive'
      ? 'success'
      : effective === 'negative'
        ? 'danger'
        : 'warning'

  return (
    <Badge variant={variant}>
      {label}
      {item.manualSentiment ? ' · Manual' : pct}
    </Badge>
  )
}

function formatReviewTime(iso: string) {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function downloadCsv(rows: ReviewExportRow[]) {
  const header = [
    'review_id',
    'rating',
    'comment',
    'manual_sentiment',
    'ai_sentiment',
    'ai_prob_positive',
    'ai_model_version',
    'manual_labeled_at',
  ]
  const escape = (value: string | number | null | undefined) => {
    const str = value == null ? '' : String(value)
    return `"${str.replace(/"/g, '""')}"`
  }
  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.reviewId,
        r.rating,
        r.comment,
        r.manualSentiment,
        r.aiSentiment,
        r.aiProbPositive,
        r.aiModelVersion,
        r.manualLabeledAt,
      ]
        .map(escape)
        .join(','),
    ),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `reviews-labeled-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
