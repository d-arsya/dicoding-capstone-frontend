import { createFileRoute } from '@tanstack/react-router'
import { TenantsPage } from '#/features/platform-admin/tenants/tenants-page'

export const Route = createFileRoute('/platform/tenants')({
  component: TenantsPage,
})
