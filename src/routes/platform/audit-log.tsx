import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/platform/audit-log')({
  beforeLoad: () => {
    throw redirect({ to: '/platform/tenants' })
  },
})
