import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  FileText,
  Leaf,
  Send,
  Star,
} from 'lucide-react'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import { usePublicOrder } from '#/hooks/use-public-ordering'
import {
  useCreatePublicReview,
  usePublicOrderReview,
} from '#/hooks/use-reviews'
import { apiErrorMessage } from '#/lib/api/errors'
import type { PublicReview, ReviewTag } from '#/lib/api/reviews'
import { cn } from '#/lib/utils'
import { REVIEW_COPY, REVIEW_TAGS } from './review-copy'
import type { ReviewLocale } from './review-copy'

type CustomerReviewPageProps = {
  orderToken: string
  initialRating?: number | undefined
}

const MAX_COMMENT_LENGTH = 500

export type CustomerReviewScreen =
  | 'loading'
  | 'not_found'
  | 'review_lookup_error'
  | 'unpaid'
  | 'just_submitted'
  | 'already_reviewed'
  | 'form'

export function resolveCustomerReviewScreen(state: {
  orderPending: boolean
  orderError: boolean
  orderPaymentStatus: string | undefined
  reviewPending: boolean
  reviewError: boolean
  justSubmitted: PublicReview | null
  existingReview: PublicReview | null | undefined
}): CustomerReviewScreen {
  const reviewEnabled = state.orderPaymentStatus === 'paid'
  if (state.orderPending || (reviewEnabled && state.reviewPending)) {
    return 'loading'
  }
  if (state.orderError || !state.orderPaymentStatus) return 'not_found'
  if (reviewEnabled && state.reviewError) return 'review_lookup_error'
  if (state.orderPaymentStatus !== 'paid') return 'unpaid'
  if (state.justSubmitted) return 'just_submitted'
  if (state.existingReview) return 'already_reviewed'
  return 'form'
}

export function CustomerReviewPage({
  orderToken,
  initialRating,
}: CustomerReviewPageProps) {
  const [locale, setLocale] = useState<ReviewLocale>('id')
  const [rating, setRating] = useState<number>(
    initialRating && initialRating >= 1 && initialRating <= 5
      ? initialRating
      : 5,
  )
  const [selectedTags, setSelectedTags] = useState<ReviewTag[]>([])
  const [comment, setComment] = useState('')
  const [justSubmitted, setJustSubmitted] = useState<PublicReview | null>(null)

  const order = usePublicOrder(orderToken, false)
  const existingReview = usePublicOrderReview(
    orderToken,
    order.data?.paymentStatus === 'paid',
  )
  const submitReview = useCreatePublicReview(orderToken)
  const copy = REVIEW_COPY[locale]

  const toggleTag = (tag: ReviewTag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    )
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = comment.trim()
    submitReview.mutate(
      {
        rating,
        tags: selectedTags,
        ...(trimmed ? { comment: trimmed } : {}),
      },
      {
        onSuccess: (created) => {
          setJustSubmitted(created)
        },
      },
    )
  }

  const screen = resolveCustomerReviewScreen({
    orderPending: order.isPending,
    orderError: order.isError,
    orderPaymentStatus: order.data?.paymentStatus,
    reviewPending: existingReview.isPending,
    reviewError: existingReview.isError,
    justSubmitted,
    existingReview: existingReview.data,
  })

  if (screen === 'loading') {
    return (
      <div className="min-h-screen bg-background">
        <ReviewTopBar
          orderToken={orderToken}
          locale={locale}
          onLocaleChange={setLocale}
        />
        <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (screen === 'not_found' || !order.data) {
    return (
      <div className="min-h-screen bg-background">
        <ReviewTopBar
          orderToken={orderToken}
          locale={locale}
          onLocaleChange={setLocale}
        />
        <FeedbackState
          className="mx-auto mt-16 max-w-md px-4"
          variant="error"
          title="Pesanan tidak ditemukan"
          description="Tautan pesanan tidak valid atau sudah tidak berlaku."
        />
      </div>
    )
  }

  if (screen === 'review_lookup_error') {
    return (
      <div className="min-h-screen bg-background">
        <ReviewTopBar
          orderToken={orderToken}
          locale={locale}
          onLocaleChange={setLocale}
        />
        <FeedbackState
          className="mx-auto mt-16 max-w-md px-4"
          variant="error"
          title="Ulasan belum dapat dibuka"
          description="Status ulasan belum dapat diperiksa. Coba lagi agar ulasan tidak terkirim dua kali."
          action={
            <Button
              variant="outline"
              onClick={() => void existingReview.refetch()}
            >
              Coba lagi
            </Button>
          }
        />
      </div>
    )
  }

  const orderValue = order.data
  const itemPreview = orderValue.items
    .slice(0, 3)
    .map((item) => item.menuName)
    .join(', ')

  if (screen === 'unpaid') {
    return (
      <div className="min-h-screen bg-background">
        <ReviewTopBar
          orderToken={orderToken}
          tableLabel={orderValue.tableName}
          locale={locale}
          onLocaleChange={setLocale}
        />
        <FeedbackState
          className="mx-auto mt-16 max-w-md px-4"
          variant="empty"
          title="Pesanan belum dibayar"
          description="Ulasan baru dapat dikirim setelah pembayaran pesanan dikonfirmasi."
          action={
            <Link to="/orders/$orderToken" params={{ orderToken }}>
              <Button variant="outline">{copy.backToOrder}</Button>
            </Link>
          }
        />
      </div>
    )
  }

  // Screen 3: Baru saja dikirim
  if (screen === 'just_submitted' && justSubmitted) {
    return (
      <div className="min-h-screen bg-background">
        <ReviewTopBar
          orderToken={orderToken}
          tableLabel={orderValue.tableName}
          locale={locale}
          onLocaleChange={setLocale}
        />
        <main className="mx-auto max-w-xl px-4 py-10 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="size-7" />
          </div>
          <h1 className="mt-4 text-[24px] font-bold tracking-tight">
            {copy.thanksTitle}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {copy.thanksSubtitle}
          </p>

          <ReviewSummaryCard
            review={justSubmitted}
            invoiceNumber={orderValue.invoiceNumber}
            locale={locale}
            className="mt-6 text-left"
          />

          <div className="mt-6 flex justify-center">
            <Link to="/orders/$orderToken" params={{ orderToken }}>
              <Button variant="outline" className="min-w-48">
                {copy.backToOrder}
              </Button>
            </Link>
          </div>
        </main>
      </div>
    )
  }

  // Screen 4: Sudah pernah direview sebelumnya
  if (screen === 'already_reviewed' && existingReview.data) {
    return (
      <div className="min-h-screen bg-background">
        <ReviewTopBar
          orderToken={orderToken}
          tableLabel={orderValue.tableName}
          locale={locale}
          onLocaleChange={setLocale}
        />
        <main className="mx-auto max-w-xl px-4 py-10 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-blue-100 text-blue-700">
            <FileText className="size-7" />
          </div>
          <h1 className="mt-4 text-[24px] font-bold tracking-tight">
            {copy.alreadyTitle}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {copy.alreadySubtitle}
          </p>

          <ReviewSummaryCard
            review={existingReview.data}
            invoiceNumber={orderValue.invoiceNumber}
            locale={locale}
            showReceived
            className="mt-6 text-left"
          />

          <div className="mt-6">
            <Link to="/orders/$orderToken" params={{ orderToken }}>
              <Button className="w-full max-w-xs">{copy.backToOrder}</Button>
            </Link>
          </div>
        </main>
      </div>
    )
  }

  // Screen 2: Form ulasan (responsif mobile 1 kolom, desktop 2 kolom sesuai mockup)
  return (
    <div className="min-h-screen bg-background">
      <ReviewTopBar
        orderToken={orderToken}
        tableLabel={orderValue.tableName}
        locale={locale}
        onLocaleChange={setLocale}
        showBack
      />
      <main className="mx-auto max-w-4xl px-4 py-6 md:px-6 md:py-10">
        <div className="mb-6">
          <h1 className="text-[24px] font-bold tracking-tight">
            {copy.yourReview}
          </h1>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Order #{orderValue.invoiceNumber}
            {itemPreview ? ` · ${itemPreview}` : ''}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
        >
          <div className="space-y-5">
            <Card className="p-6 text-center shadow-none">
              <div
                className="flex items-center justify-center gap-2"
                role="radiogroup"
                aria-label={copy.yourReview}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={copy.ratingLabels[star]}
                    onClick={() => setRating(star)}
                    className="rounded-full p-1 transition-transform hover:scale-110 active:scale-95"
                  >
                    <Star
                      className={
                        star <= rating
                          ? 'size-9 fill-amber-400 text-amber-400'
                          : 'size-9 text-muted-foreground/30'
                      }
                    />
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[13px] font-semibold text-foreground">
                {copy.ratingLabels[rating]}
              </p>
            </Card>

            <Card className="p-5 shadow-none">
              <div className="flex items-baseline justify-between">
                <h2 className="text-[14px] font-bold">{copy.whatStoodOut}</h2>
                <span className="text-[11px] text-muted-foreground">
                  {copy.optional}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {REVIEW_TAGS.map((tag) => {
                  const selected = selectedTags.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      aria-pressed={selected}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                        selected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-foreground hover:bg-muted',
                      )}
                    >
                      {selected ? <Check className="size-3.5" /> : null}
                      {copy.tags[tag]}
                    </button>
                  )
                })}
              </div>
            </Card>
          </div>

          <Card className="flex flex-col justify-between p-5 shadow-none">
            <div>
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="review-comment"
                  className="text-[14px] font-bold"
                >
                  {copy.tellUsMore}
                </label>
                <span className="text-[11px] text-muted-foreground">
                  {copy.optional}
                </span>
              </div>
              <textarea
                id="review-comment"
                value={comment}
                maxLength={MAX_COMMENT_LENGTH}
                onChange={(e) => setComment(e.target.value)}
                rows={5}
                placeholder={copy.commentPlaceholder}
                className="mt-3 w-full resize-none rounded-xl border border-input bg-background px-3.5 py-3 text-[13px] leading-relaxed text-foreground outline-none transition-colors focus:border-[#1B2A4A] focus:ring-2 focus:ring-[#1B2A4A]/15"
              />
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>{copy.privacyNote}</span>
                <span>
                  {comment.length} / {MAX_COMMENT_LENGTH}
                </span>
              </div>

              {submitReview.isError ? (
                <Alert variant="danger" className="mt-4">
                  <AlertDescription>
                    {apiErrorMessage(
                      submitReview.error,
                      'Ulasan belum dapat dikirim. Coba lagi sebentar lagi.',
                    )}
                  </AlertDescription>
                </Alert>
              ) : null}
            </div>

            <div className="mt-6">
              <Button
                type="submit"
                loading={submitReview.isPending}
                className="h-11 w-full"
              >
                <Send className="size-4" />
                {copy.sendReview}
              </Button>
              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                {copy.oneReviewPerOrder}
              </p>
            </div>
          </Card>
        </form>
      </main>
    </div>
  )
}

function ReviewTopBar({
  orderToken,
  tableLabel,
  locale,
  onLocaleChange,
  showBack = false,
}: {
  orderToken: string
  tableLabel?: string
  locale: ReviewLocale
  onLocaleChange: (next: ReviewLocale) => void
  showBack?: boolean
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 md:px-6">
        <div className="flex items-center gap-2.5">
          {showBack ? (
            <Link
              to="/orders/$orderToken"
              params={{ orderToken }}
              aria-label="Kembali"
              className="flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-muted"
            >
              <ArrowLeft className="size-4" />
            </Link>
          ) : (
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Leaf className="size-4" />
            </span>
          )}
          {tableLabel ? (
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
              {tableLabel}
            </span>
          ) : null}
        </div>

        <div
          className="inline-flex rounded-full border border-border bg-muted/60 p-0.5 text-[11px] font-bold"
          role="group"
          aria-label="Language"
        >
          {(['en', 'id'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onLocaleChange(code)}
              className={cn(
                'rounded-full px-2.5 py-1 uppercase transition-colors',
                locale === code
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {code}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}

function ReviewSummaryCard({
  review,
  invoiceNumber,
  locale,
  showReceived = false,
  className,
}: {
  review: PublicReview
  invoiceNumber: string
  locale: ReviewLocale
  showReceived?: boolean
  className?: string
}) {
  const copy = REVIEW_COPY[locale]
  const sentTime = new Date(review.createdAt).toLocaleTimeString(
    locale === 'id' ? 'id-ID' : 'en-US',
    { hour: '2-digit', minute: '2-digit' },
  )
  return (
    <Card className={cn('p-5 shadow-none', className)}>
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-bold text-foreground">
          Order #{invoiceNumber}
        </span>
        <span className="text-muted-foreground">{sentTime}</span>
      </div>
      <div className="mt-2 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={
              star <= review.rating
                ? 'size-4 fill-amber-400 text-amber-400'
                : 'size-4 text-muted-foreground/30'
            }
          />
        ))}
      </div>
      {review.comment ? (
        <p className="mt-3 text-[13px] leading-relaxed text-foreground">
          “{review.comment}”
        </p>
      ) : null}
      {review.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {review.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-foreground"
            >
              {copy.tags[tag]}
            </span>
          ))}
        </div>
      ) : null}
      {showReceived ? (
        <p className="mt-4 flex items-center gap-1.5 border-t border-border pt-3 text-[12px] font-medium text-emerald-700">
          <Check className="size-4" />
          {copy.receivedByTeam}
        </p>
      ) : null}
    </Card>
  )
}
