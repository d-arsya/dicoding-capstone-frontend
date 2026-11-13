import { createFileRoute, redirect } from '@tanstack/react-router'
import { ChangePasswordPage } from '#/features/tenant-auth/change-password-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/change-password')({
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
      { allowPasswordChange: true },
    )
    if (!result.session.user.mustChangePassword) {
      throw redirect({ to: '/app' })
    }
    return result
  },
  component: ChangePasswordPage,
})
