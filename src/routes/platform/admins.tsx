import { createFileRoute } from '@tanstack/react-router'
import { PlatformAdminsPage } from '#/features/platform-admin/admins/admins-page'

export const Route = createFileRoute('/platform/admins')({
  component: PlatformAdminsPage,
})
