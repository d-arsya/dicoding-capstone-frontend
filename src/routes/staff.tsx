import { createFileRoute, redirect } from '@tanstack/react-router'
import { StaffManagementPage } from '#/features/tenant-staff/staff-management-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/staff')({
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
    )
    if (result.session.user.role === 'cashier') {
      throw redirect({ to: '/app' })
    }
    return result
  },
  component: StaffManagementPage,
})
