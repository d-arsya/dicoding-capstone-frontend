import { createFileRoute } from '@tanstack/react-router'
import { AuditLogPage } from '#/features/platform-admin/audit-log/audit-log-page'

export const Route = createFileRoute('/platform/audit-log')({
  component: AuditLogPage,
})
