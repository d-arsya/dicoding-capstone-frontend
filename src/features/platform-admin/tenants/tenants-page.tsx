import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  Building2,
  CircleAlert,
  CirclePlay,
  Clock3,
  ExternalLink,
  Pencil,
  Plus,
  PowerOff,
  RefreshCw,
  Store,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { SearchInput } from '#/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TablePagination,
  TableRow,
} from '#/components/ui/table'
import {
  getPlatformTenantSummary,
  listPlatformTenants,
  platformTenantKeys,
} from '#/lib/api/platform'
import type {
  ListPlatformTenantsInput,
  PlatformTenant,
  TenantStatus,
} from '#/lib/api/platform'
import { cn } from '#/lib/utils'
import {
  AddTenantModal,
  EditTenantModal,
  TenantStatusModal,
} from './tenant-modals'
import { TenantStatusBadge } from './tenant-status-badge'

type StatusFilter = 'all' | TenantStatus

const PAGE_SIZE = 8

export function TenantsPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 350)
  const [status, setStatus] = useState<StatusFilter>('all')
  const [city, setCity] = useState('all')
  const [sort, setSort] = useState<'newest' | 'name'>('newest')
  const [page, setPage] = useState(1)
  const [addOpen, setAddOpen] = useState(false)
  const [editTenant, setEditTenant] = useState<PlatformTenant | null>(null)
  const [statusAction, setStatusAction] = useState<{
    tenant: PlatformTenant
    nextStatus: 'active' | 'inactive'
  } | null>(null)

  const listInput = useMemo<ListPlatformTenantsInput>(
    () => ({
      page,
      limit: PAGE_SIZE,
      sort,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(status === 'all' ? {} : { status }),
      ...(city === 'all' ? {} : { city }),
    }),
    [city, debouncedSearch, page, sort, status],
  )
  const summary = useQuery({
    queryKey: platformTenantKeys.summary(),
    queryFn: getPlatformTenantSummary,
  })
  const tenants = useQuery({
    queryKey: platformTenantKeys.list(listInput),
    queryFn: () => listPlatformTenants(listInput),
    placeholderData: keepPreviousData,
  })
  const totalPages = Math.max(
    1,
    Math.ceil((tenants.data?.meta.total ?? 0) / PAGE_SIZE),
  )
  const filtersActive =
    Boolean(debouncedSearch) || status !== 'all' || city !== 'all'

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const resetFilters = () => {
    setSearch('')
    setStatus('all')
    setCity('all')
    setSort('newest')
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
        <div>
          <p className="text-xs font-semibold text-muted-foreground">
            Platform / Tenant
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Pengelolaan tenant
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Kelola metadata, Owner, dan lifecycle tenant tanpa membuka data
            operasional restoran.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="w-full sm:w-72">
            <SearchInput
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="Cari tenant, host, kota, atau Owner"
              aria-label="Cari tenant"
            />
          </div>
          <Button onClick={() => setAddOpen(true)}>
            <Plus /> Buat tenant
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          label="Total tenant"
          value={summary.data?.total}
          icon={<Store />}
          tone="primary"
        />
        <SummaryCard
          label="Aktif"
          value={summary.data?.active}
          icon={<CirclePlay />}
          tone="success"
        />
        <SummaryCard
          label="Pending"
          value={summary.data?.pending}
          icon={<Clock3 />}
          tone="warning"
        />
        <SummaryCard
          label="Nonaktif"
          value={summary.data?.inactive}
          icon={<PowerOff />}
          tone="danger"
        />
      </div>

      <Card className="overflow-hidden rounded-2xl">
        <div className="flex flex-col justify-between gap-3 border-b border-border p-3 sm:p-4 lg:flex-row lg:items-center">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {(
              [
                ['all', 'Semua', summary.data?.total],
                ['active', 'Aktif', summary.data?.active],
                ['pending', 'Pending', summary.data?.pending],
                ['inactive', 'Nonaktif', summary.data?.inactive],
              ] as const
            ).map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setStatus(value)
                  setPage(1)
                }}
                className={cn(
                  'flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition-colors',
                  status === value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
                <span className="rounded-full bg-background/20 px-1.5 py-0.5 text-[10px]">
                  {count ?? '—'}
                </span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <DropdownField
              options={[
                { label: 'Semua kota', value: 'all' },
                ...(summary.data?.cities ?? []).map((value) => ({
                  label: value,
                  value,
                })),
              ]}
              value={city}
              onValueChange={(value) => {
                setCity(value)
                setPage(1)
              }}
              ariaLabel="Filter kota"
            />
            <DropdownField
              options={[
                { label: 'Terbaru', value: 'newest' },
                { label: 'Nama A–Z', value: 'name' },
              ]}
              value={sort}
              onValueChange={(value) => {
                setSort(value as 'newest' | 'name')
                setPage(1)
              }}
              ariaLabel="Urutkan tenant"
            />
          </div>
        </div>

        {tenants.isPending ? <TenantListSkeleton /> : null}
        {tenants.isError ? (
          <ErrorState
            onRetry={() => {
              void tenants.refetch()
              void summary.refetch()
            }}
          />
        ) : null}
        {tenants.data?.items.length === 0 ? (
          <TableEmpty
            icon={<Building2 className="size-8" />}
            title={
              filtersActive ? 'Tidak ada tenant yang cocok' : 'Belum ada tenant'
            }
            description={
              filtersActive
                ? 'Ubah kata kunci atau reset filter untuk melihat tenant lain.'
                : 'Buat tenant pertama beserta Owner awalnya.'
            }
          />
        ) : null}
        {tenants.data?.items.length ? (
          <>
            <div className="divide-y divide-border md:hidden">
              {tenants.data.items.map((tenant) => (
                <TenantMobileCard
                  key={tenant.id}
                  tenant={tenant}
                  onEdit={() => setEditTenant(tenant)}
                  onStatus={(nextStatus) =>
                    setStatusAction({ tenant, nextStatus })
                  }
                />
              ))}
            </div>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Kota & zona waktu</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tenants.data.items.map((tenant) => (
                    <TableRow key={tenant.id}>
                      <TableCell>
                        <TenantIdentity tenant={tenant} />
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-foreground">
                          {tenant.owner?.displayName ?? 'Owner belum tersedia'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {tenant.owner?.email ?? '—'}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-foreground">
                          {tenant.city}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {tenant.timezone}
                        </p>
                      </TableCell>
                      <TableCell>
                        <TenantStatusBadge status={tenant.status} />
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Link
                            to="/platform/tenants/$tenantId"
                            params={{ tenantId: tenant.id }}
                            className={buttonVariants({
                              variant: 'ghost',
                              size: 'icon',
                            })}
                            aria-label={`Lihat ${tenant.name}`}
                          >
                            <ExternalLink />
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Ubah ${tenant.name}`}
                            onClick={() => setEditTenant(tenant)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={
                              tenant.status === 'active'
                                ? `Nonaktifkan ${tenant.name}`
                                : `Aktifkan ${tenant.name}`
                            }
                            onClick={() =>
                              setStatusAction({
                                tenant,
                                nextStatus:
                                  tenant.status === 'active'
                                    ? 'inactive'
                                    : 'active',
                              })
                            }
                          >
                            {tenant.status === 'active' ? (
                              <PowerOff />
                            ) : (
                              <CirclePlay />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <TablePagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={tenants.data.meta.total}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              itemLabel="tenant"
            />
          </>
        ) : null}
      </Card>

      {filtersActive ? (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Reset pencarian dan filter
          </Button>
        </div>
      ) : null}

      <AddTenantModal
        open={addOpen}
        onOpenChange={setAddOpen}
        onSuccess={(message) => toast.success(message)}
      />
      {editTenant ? (
        <EditTenantModal
          key={editTenant.id}
          tenant={editTenant}
          open={true}
          onOpenChange={(open) => {
            if (!open) setEditTenant(null)
          }}
          onSuccess={(message) => toast.success(message)}
        />
      ) : null}
      {statusAction ? (
        <TenantStatusModal
          key={`${statusAction.tenant.id}-${statusAction.nextStatus}`}
          tenant={statusAction.tenant}
          nextStatus={statusAction.nextStatus}
          open={true}
          onOpenChange={(open) => {
            if (!open) setStatusAction(null)
          }}
          onSuccess={(message) => toast.success(message)}
        />
      ) : null}
    </div>
  )
}

function SummaryCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value?: number | undefined
  icon: ReactNode
  tone: 'primary' | 'success' | 'warning' | 'danger'
}) {
  const toneClass = {
    primary: 'bg-primary-soft text-primary',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-danger',
  }[tone]
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4 sm:p-5">
        <div
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5',
            toneClass,
          )}
        >
          {icon}
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-foreground">{value ?? '—'}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function TenantIdentity({ tenant }: { tenant: PlatformTenant }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-xs font-bold text-primary">
        {initials(tenant.name)}
      </div>
      <div className="min-w-0">
        <p className="truncate font-bold text-foreground">{tenant.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {tenant.hostname}
        </p>
      </div>
    </div>
  )
}

function TenantMobileCard({
  tenant,
  onEdit,
  onStatus,
}: {
  tenant: PlatformTenant
  onEdit: () => void
  onStatus: (status: 'active' | 'inactive') => void
}) {
  return (
    <article className="space-y-4 p-4">
      <div className="flex items-start justify-between gap-3">
        <TenantIdentity tenant={tenant} />
        <TenantStatusBadge status={tenant.status} />
      </div>
      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-muted/50 p-3 text-xs">
        <Fact label="Kota" value={tenant.city} />
        <Fact label="Zona waktu" value={tenant.timezone} />
        <Fact label="Owner" value={tenant.owner?.displayName ?? '—'} />
        <Fact label="Slug" value={tenant.slug} />
      </dl>
      <div className="flex flex-wrap justify-end gap-2">
        <Link
          to="/platform/tenants/$tenantId"
          params={{ tenantId: tenant.id }}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          <ExternalLink /> Detail
        </Link>
        <Button variant="outline" size="sm" onClick={onEdit}>
          <Pencil /> Ubah
        </Button>
        <Button
          variant={tenant.status === 'active' ? 'destructive' : 'primary'}
          size="sm"
          onClick={() =>
            onStatus(tenant.status === 'active' ? 'inactive' : 'active')
          }
        >
          {tenant.status === 'active' ? <PowerOff /> : <CirclePlay />}
          {tenant.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
        </Button>
      </div>
    </article>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate font-semibold text-foreground">{value}</dd>
    </div>
  )
}

function TenantListSkeleton() {
  return (
    <div className="space-y-3 p-5" aria-label="Memuat tenant">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="h-16 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  )
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 p-10 text-center">
      <CircleAlert className="size-8 text-danger" />
      <div>
        <p className="font-bold text-foreground">Tenant gagal dimuat</p>
        <p className="text-sm text-muted-foreground">
          Periksa koneksi API lalu coba lagi.
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw /> Coba lagi
      </Button>
    </div>
  )
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timeout = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timeout)
  }, [delay, value])
  return debounced
}
