import { getRouteApi } from '@tanstack/react-router'

const inventoryRoute = getRouteApi('/inventory')

export function useInventorySession() {
  const { session } = inventoryRoute.useRouteContext()
  return {
    tenantId: session.user.tenantId,
    isAdmin: session.user.role === 'admin',
  }
}
