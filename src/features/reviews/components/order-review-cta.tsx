import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { CheckCircle2, RefreshCw, Star } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { usePublicOrderReview } from '#/hooks/use-reviews'
import { REVIEW_COPY } from '../review-copy'
import type { ReviewLocale } from '../review-copy'

type OrderReviewCtaProps = {
  orderToken: string
  isPaid: boolean
  locale?: ReviewLocale
}

export function OrderReviewCta({
  orderToken,
  isPaid,
  locale = 'id',
}: OrderReviewCtaProps) {
  const [dismissed, setDismissed] = useState(false)
  const [hoveredStar, setHoveredStar] = useState<number | null>(null)
  const navigate = useNavigate()
  const review = usePublicOrderReview(orderToken, isPaid)
  const copy = REVIEW_COPY[locale]

  if (!isPaid || review.isPending) return null

  if (review.isError) {
    return (
      <Card className="flex items-center justify-between gap-4 p-4 shadow-none">
        <p className="text-[12px] text-muted-foreground">
          Status ulasan belum dapat diperiksa.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void review.refetch()}
        >
          <RefreshCw /> Coba lagi
        </Button>
      </Card>
    )
  }

  if (review.data) {
    return (
      <Card className="flex items-center justify-between gap-4 border-border p-4 shadow-none">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-foreground">
              {copy.alreadyReviewedBadge}
            </p>
            <div className="mt-0.5 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={
                    n <= review.data!.rating
                      ? 'size-3.5 fill-amber-400 text-amber-400'
                      : 'size-3.5 text-muted-foreground/30'
                  }
                />
              ))}
            </div>
          </div>
        </div>
        <Link
          to="/orders/$orderToken/review"
          params={{ orderToken }}
          className="shrink-0 text-[12px] font-semibold text-primary hover:underline"
        >
          {copy.viewReview}
        </Link>
      </Card>
    )
  }

  if (dismissed) return null

  return (
    <Card className="overflow-hidden border-0 bg-primary p-6 text-center text-primary-foreground shadow-sm">
      <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-white/15 text-warning">
        <Star className="size-5 fill-warning text-warning" />
      </div>
      <h2 className="mt-3 text-lg font-bold tracking-tight">{copy.ctaTitle}</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-primary-foreground/80">
        {copy.ctaSubtitle}
      </p>

      <div
        className="mt-5 flex items-center justify-center gap-2.5"
        role="group"
        aria-label={copy.ctaTitle}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const active = hoveredStar !== null && star <= hoveredStar
          return (
            <button
              key={star}
              type="button"
              onMouseEnter={() => setHoveredStar(star)}
              onMouseLeave={() => setHoveredStar(null)}
              onClick={() =>
                void navigate({
                  to: '/orders/$orderToken/review',
                  params: { orderToken },
                  search: { rating: star },
                })
              }
              aria-label={`${star} / 5`}
              className="flex size-11 items-center justify-center rounded-full border border-white/25 bg-white/10 transition-transform hover:scale-105 hover:border-warning hover:bg-white/20 active:scale-95"
            >
              <Star
                className={
                  active
                    ? 'size-5 fill-warning text-warning'
                    : 'size-5 text-primary-foreground/85'
                }
              />
            </button>
          )
        })}
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setDismissed(true)}
        className="mt-4 text-xs text-primary-foreground/80 hover:bg-white/10 hover:text-primary-foreground"
      >
        {copy.maybeLater}
      </Button>
    </Card>
  )
}
