import { createFileRoute, redirect } from '@tanstack/react-router'
import { ProductEditorPage } from '#/features/store-settings/products/product-editor-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/settings/products/new')({
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
    )
    if (result.session.user.role !== 'admin') throw redirect({ to: '/app' })
  },
  component: () => <ProductEditorPage productId="new" />,
})
