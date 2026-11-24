import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { hostContextQueryOptions } from '#/app/host-context'
import { CustomerReviewPage } from '#/features/reviews/customer-review-page'

const reviewSearchSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional().catch(undefined),
})

export const Route = createFileRoute('/orders/$orderToken_/review')({
  validateSearch: reviewSearchSchema,
  beforeLoad: async ({ context }) => {
    const host = await context.queryClient.ensureQueryData(
      hostContextQueryOptions(window.location.hostname),
    )
    if (host.surface !== 'public') throw redirect({ to: '/' })
  },
  component: CustomerReviewRoute,
})

function CustomerReviewRoute() {
  const { orderToken } = Route.useParams()
  const { rating } = Route.useSearch()
  return <CustomerReviewPage orderToken={orderToken} initialRating={rating} />
}
