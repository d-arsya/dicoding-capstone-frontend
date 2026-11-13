import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/platform/admins')({
  beforeLoad: () => {
    throw redirect({ to: '/platform/tenants' })
  },
})
