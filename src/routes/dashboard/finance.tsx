import { createFileRoute } from '@tanstack/react-router'
import { FinanceDetailPage } from '#/features/owner-dashboard/finance-detail/finance-detail-page'

export const Route = createFileRoute('/dashboard/finance')({
  component: FinanceDetailPage,
})
