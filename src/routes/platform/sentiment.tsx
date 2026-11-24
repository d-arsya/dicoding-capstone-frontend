import { createFileRoute } from '@tanstack/react-router'
import { PlatformSentimentPage } from '#/features/platform-admin/sentiment/platform-sentiment-page'

export const Route = createFileRoute('/platform/sentiment')({
  component: PlatformSentimentRoute,
})

function PlatformSentimentRoute() {
  return <PlatformSentimentPage />
}
