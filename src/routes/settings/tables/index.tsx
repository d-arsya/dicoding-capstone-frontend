import { createFileRoute } from '@tanstack/react-router'
import { TablesPage } from '#/features/store-settings/tables/tables-page'

export const Route = createFileRoute('/settings/tables/')({
  component: TablesPage,
})
