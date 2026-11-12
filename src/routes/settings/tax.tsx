import { createFileRoute } from '@tanstack/react-router'
import { TaxPage } from '#/features/store-settings/tax/tax-page'

export const Route = createFileRoute('/settings/tax')({
  component: TaxPage,
})
