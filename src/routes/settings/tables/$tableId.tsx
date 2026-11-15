import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/settings/tables/$tableId')({
  beforeLoad: () => {
    throw redirect({ to: '/settings/tables', search: { page: 1, search: '' } })
  },
})
