import { createFileRoute } from '@tanstack/react-router'
import { ProductEditorPage } from '#/features/store-settings/products/product-editor-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/settings/products/new')({
  beforeLoad: async ({ context, location }) => {
    await requireTenantSession(context.queryClient, location.href, {
      roles: ['admin'],
    })
  },
  component: () => <ProductEditorPage productId="new" />,
})
