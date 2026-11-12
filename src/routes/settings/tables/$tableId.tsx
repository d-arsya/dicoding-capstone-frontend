import { createFileRoute } from '@tanstack/react-router'
import { TableDetailPage } from '#/features/store-settings/tables/table-detail-page'

interface TableDetailSearch {
  /** Opens the regenerate dialog on arrival. */
  regenerate?: true
}

export const Route = createFileRoute('/settings/tables/$tableId')({
  validateSearch: (search: Record<string, unknown>): TableDetailSearch => ({
    regenerate: search.regenerate === true ? true : undefined,
  }),
  component: TableDetailRouteComponent,
})

function TableDetailRouteComponent() {
  const { tableId } = Route.useParams()
  const { regenerate } = Route.useSearch()
  return <TableDetailPage tableId={tableId} regenerate={regenerate} />
}
