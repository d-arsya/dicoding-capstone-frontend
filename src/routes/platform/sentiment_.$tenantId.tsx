import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { PlatformSentimentTenantPage } from '#/features/platform-admin/sentiment/platform-sentiment-tenant-page'

const searchSchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30).catch(30),
})

export const Route = createFileRoute('/platform/sentiment_/$tenantId')({
  validateSearch: searchSchema,
  component: PlatformSentimentTenantRoute,
})

function PlatformSentimentTenantRoute() {
  const { tenantId } = Route.useParams()
  const { days } = Route.useSearch()
  return <PlatformSentimentTenantPage tenantId={tenantId} days={days} />
}
