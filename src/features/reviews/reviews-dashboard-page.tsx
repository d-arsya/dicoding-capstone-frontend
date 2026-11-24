import { useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  Star,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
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
  ReviewExportRow,
  ReviewItem,
  ReviewSentimentLabel,
} from '#/lib/api/reviews'
import { cn } from '#/lib/utils'
import { REVIEW_COPY } from './review-copy'

type ReviewsDashboardPageProps = {
  canRelabel: boolean
}

type FilterKey = 'all' | 'negative' | 'low_confidence' | 'positive' | 'neutral'

const SENTIMENT_OPTIONS: ReadonlyArray<{
  value: ReviewSentimentLabel
  label: string
  dotClass: string
}> = [
  { value: 'positive', label: 'Positif', dotClass: 'bg-emerald-500' },
  { value: 'neutral', label: 'Netral', dotClass: 'bg-amber-500' },
  { value: 'negative', label: 'Negatif', dotClass: 'bg-rose-500' },
]

export function ReviewsDashboardPage({
  canRelabel,
}: ReviewsDashboardPageProps) {
  const [filter, setFilter] = useState<FilterKey>('all')
  const [page, setPage] = useState(1)
  const [selectedReview, setSelectedReview] = useState<ReviewItem | null>(null)
  const [draftSentiment, setDraftSentiment] =
    useState<ReviewSentimentLabel>('neutral')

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">
            Ulasan Pelanggan
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Pantau kepuasan pelanggan, cek prediksi sentimen ragu, dan koreksi
            label manual untuk melatih ulang model AI.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          loading={exportLabeled.isPending}
          onClick={handleExportCsv}
        >
          <Download className="size-4" />
          Ekspor Dataset CSV
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Sentimen Positif"
          value={positivePct !== null ? `${positivePct}%` : '—'}
          loading={summary.isPending}
        />
        <KpiCard
          label="Minggu Ini"
          value={summary.data ? String(summary.data.thisWeekReviews) : '—'}
          loading={summary.isPending}
        />
        <KpiCard
          label="Rata-rata Rating"
          value={
            summary.data?.averageRating !== null &&
            summary.data?.averageRating !== undefined
              ? `${summary.data.averageRating.toFixed(1)} ★`
              : '—'
          }
          loading={summary.isPending}
        />
        <KpiCard
          label="Perlu Dicek"
          value={summary.data ? String(summary.data.needsReviewCount) : '—'}
          accent="warning"
          loading={summary.isPending}
        />
      </div>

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
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setFilter(item.key)
              setPage(1)
            }}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors',
              filter === item.key
                ? 'border-[#1B2A4A] bg-[#1B2A4A] text-white'
                : 'border-border bg-card text-foreground hover:bg-muted',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Master-Detail Layout: Desktop 2 kolom (list + Fix Label panel), Mobile 1 kolom + bottom sheet */}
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
              title="Gagal memuat ulasan"
              description={apiErrorMessage(
                reviews.error,
                'Daftar ulasan belum dapat dimuat saat ini.',
              )}
              action={
                <Button
                  variant="outline"
                  onClick={() => void reviews.refetch()}
                >
                  <RefreshCw className="size-4" /> Coba lagi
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
                      'cursor-pointer p-4 shadow-none transition-colors hover:border-[#1B2A4A]/40',
                      isSelected &&
                        'border-[#1B2A4A] bg-[#1B2A4A]/[0.03] ring-1 ring-[#1B2A4A]/20',
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[12px]">
                        <span className="inline-flex items-center gap-1 font-bold text-foreground">
                          <Star className="size-3.5 fill-amber-400 text-amber-400" />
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
                      <p className="mt-2.5 text-[13px] leading-relaxed text-foreground">
                        {item.comment}
                      </p>
                    ) : (
                      <p className="mt-2 text-[12px] italic text-muted-foreground">
                        Tanpa komentar tertulis
                      </p>
                    )}

                    {item.tags.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                          >
                            {copy.tags[tag]}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-2">
                        {item.aiNeedsReview && !item.manualSentiment ? (
                          <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                            <AlertTriangle className="size-3.5" />
                            Keyakinan rendah · periksa label
                          </span>
                        ) : item.manualSentiment ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="size-3.5" />
                            Label manual tersimpan
                          </span>
                        ) : null}
                      </div>

                      {canRelabel && item.aiStatus === 'failed' ? (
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
                          <RefreshCw className="size-3.5" />
                          Ulangi AI
                        </Button>
                      ) : null}
                    </div>
                  </Card>
                )
              })}

              {reviews.data.meta.total > reviews.data.meta.limit ? (
                <div className="flex items-center justify-between pt-2 text-[12px] text-muted-foreground">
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
            <Card className="sticky top-6 p-5 shadow-none">
              <FixLabelContent
                review={selectedReview}
                canRelabel={canRelabel}
                draftSentiment={draftSentiment}
                onSelectSentiment={setDraftSentiment}
                onSave={handleSaveLabel}
                saving={setManual.isPending}
                onClose={() => setSelectedReview(null)}
              />
            </Card>
          ) : (
            <Card className="p-6 text-center shadow-none">
              <p className="text-[13px] font-semibold text-foreground">
                Pilih ulasan untuk diperiksa
              </p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {canRelabel
                  ? 'Klik salah satu ulasan di sebelah kiri untuk melihat detail prediksi AI dan memperbaiki label manual.'
                  : 'Klik salah satu ulasan di sebelah kiri untuk melihat detail prediksi AI (mode baca saja untuk Owner).'}
              </p>
            </Card>
          )}
        </aside>
      </div>

      {/* Mobile Bottom Sheet: Fix Label */}
      <Dialog.Root
        open={Boolean(selectedReview)}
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
}: {
  review: ReviewItem
  canRelabel: boolean
  draftSentiment: ReviewSentimentLabel
  onSelectSentiment: (value: ReviewSentimentLabel) => void
  onSave: () => void
  saving: boolean
  onClose: () => void
}) {
  const aiPct =
    review.aiConfidence !== null ? Math.round(review.aiConfidence * 100) : null
  const aiLabelText = review.aiSentiment
    ? REVIEW_COPY.id.sentiments[review.aiSentiment]
    : 'Belum dinilai'

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-bold">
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

      <div className="rounded-xl bg-muted/60 p-3.5 text-[12px]">
        <p className="text-muted-foreground">
          {review.tableCode ? `${review.tableCode} · ` : ''}
          {review.rating} bintang · AI: {aiLabelText}
          {aiPct !== null ? ` (${aiPct}%)` : ''}
        </p>
        <p className="mt-1.5 text-[13px] font-medium text-foreground">
          {review.comment ?? 'Tanpa komentar tertulis'}
        </p>
      </div>

      <div>
        <p className="text-[12px] font-semibold text-foreground">
          Sentimen yang benar
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {SENTIMENT_OPTIONS.map((option) => {
            const active = draftSentiment === option.value
            return (
              <button
                key={option.value}
                type="button"
                disabled={!canRelabel}
                onClick={() => onSelectSentiment(option.value)}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-[12px] font-semibold transition-colors',
                  active
                    ? 'border-[#1B2A4A] bg-[#1B2A4A]/5 text-[#1B2A4A] ring-1 ring-[#1B2A4A]'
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

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Disimpan sebagai label manual dan dipakai untuk melatih ulang model
        sentimen. Rating bintang pelanggan tidak berubah.
      </p>

      {canRelabel ? (
        <Button
          type="button"
          loading={saving}
          onClick={onSave}
          className="h-10 w-full bg-[#1B2A4A] text-white hover:bg-[#1B2A4A]/90"
        >
          Simpan Label
        </Button>
      ) : (
        <p className="rounded-lg bg-muted px-3 py-2 text-center text-[11px] font-medium text-muted-foreground">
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
      <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
        {item.aiStatus === 'pending'
          ? 'Menunggu AI'
          : item.aiStatus === 'failed'
            ? 'AI Gagal'
            : 'Tanpa Label'}
      </span>
    )
  }

  const pct =
    !item.manualSentiment && item.aiConfidence !== null
      ? ` ${Math.round(item.aiConfidence * 100)}%`
      : ''
  const label = REVIEW_COPY.id.sentiments[effective]

  if (item.aiNeedsReview && !item.manualSentiment) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
        <AlertTriangle className="size-3" />
        {label}
        {pct}
      </span>
    )
  }

  const color =
    effective === 'positive'
      ? 'bg-emerald-100 text-emerald-800'
      : effective === 'negative'
        ? 'bg-rose-100 text-rose-800'
        : 'bg-amber-100 text-amber-800'

  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        color,
      )}
    >
      {label}
      {item.manualSentiment ? ' · Manual' : pct}
    </span>
  )
}

function KpiCard({
  label,
  value,
  accent,
  loading,
}: {
  label: string
  value: string
  accent?: 'warning'
  loading?: boolean
}) {
  return (
    <Card
      className={cn(
        'p-4 shadow-none',
        accent === 'warning' && 'border-amber-200 bg-amber-50/70',
      )}
    >
      {loading ? (
        <Skeleton className="h-7 w-16" />
      ) : (
        <p className="text-[22px] font-bold tracking-tight text-foreground">
          {value}
        </p>
      )}
      <p className="mt-1 text-[12px] text-muted-foreground">{label}</p>
    </Card>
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
  const escape = (value: string | number | null) => {
    const str = value === null ? '' : String(value)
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
