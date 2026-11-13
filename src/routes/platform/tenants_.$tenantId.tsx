import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/platform/tenants_/$tenantId')({
  beforeLoad: () => {
    throw redirect({ to: '/platform/tenants' })
  },
})
