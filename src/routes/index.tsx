import { createFileRoute } from '@tanstack/react-router'
import { SystemStatusPage } from '#/features/system-status/system-status-page'

export const Route = createFileRoute('/')({ component: SystemStatusPage })
