import { Link } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import { AssistantContent } from '#/features/owner-dashboard/assistant-page'
import { PeriodControls } from '#/features/owner-dashboard/components/period-controls'
import { resolveAssistantRange } from '#/features/owner-dashboard/reporting-search'
import type { ReportSearch } from '#/features/owner-dashboard/reporting-search'
import {
  usePlatformAssistantTenant,
  usePlatformTenant,
} from '#/hooks/use-platform'
import { apiErrorMessage } from '#/lib/api/errors'

type AssistantTenantPageProps = {
  tenantId: string
  search: ReportSearch
  onSearchChange: (search: ReportSearch) => void
}

/**
 * Rincian Asisten AI satu tenant untuk Platform Admin: angka agregat yang sama
 * dengan laporan Owner. Setiap pembukaan dicatat di audit log Platform.
 */
export function AssistantTenantPage({
  tenantId,
  search,
  onSearchChange,
}: AssistantTenantPageProps) {
  // Zona waktu dari data tenant, supaya laporan (dan audit) cukup diminta sekali.
  const tenant = usePlatformTenant(tenantId)
  const timezone = tenant.data?.timezone ?? 'UTC'
  const range = resolveAssistantRange(search, timezone)
  const report = usePlatformAssistantTenant(
    tenantId,
    range.input ?? {},
    Boolean(tenant.data) && !range.error,
  )

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6">
      <header>
        <Link
          to="/platform/assistant"
          search={search}
          className="text-sm font-semibold text-primary hover:underline"
        >
          ← Semua tenant
        </Link>
        <p className="mt-3 text-xs font-semibold text-muted-foreground">
          Platform / Asisten AI / Tenant
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {tenant.data?.name ?? 'Rincian tenant'}
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Angka agregat dalam zona waktu tenant ({timezone}). Isi percakapan dan
          data pesanan tidak ditampilkan; pembukaan halaman ini dicatat di audit
          log.
        </p>
      </header>

      <PeriodControls
        key={`${search.period ?? 'today'}:${search.from ?? ''}:${search.to ?? ''}`}
        search={search}
        timezone={timezone}
        onChange={onSearchChange}
      />

      {tenant.isError || report.isError ? (
        <FeedbackState
          variant="error"
          title="Rincian tenant belum dapat dimuat"
          description={apiErrorMessage(
            tenant.error ?? report.error,
            'Periksa layanan asisten lalu coba lagi.',
          )}
          action={
            <Button
              size="sm"
              onClick={() => {
                void tenant.refetch()
                void report.refetch()
              }}
            >
              Coba lagi
            </Button>
          }
        />
      ) : range.error ? (
        <FeedbackState
          variant="error"
          title="Rentang tidak valid"
          description={range.error}
        />
      ) : report.data ? (
        <AssistantContent data={report.data} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-32 rounded-2xl" />
          ))}
        </div>
      )}
    </div>
  )
}
