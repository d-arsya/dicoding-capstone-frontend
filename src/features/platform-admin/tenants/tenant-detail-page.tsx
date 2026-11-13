import { useState } from 'react'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  Activity,
  ArrowLeft,
  Building2,
  Check,
  CircleAlert,
  CirclePlay,
  Copy,
  Globe2,
  KeyRound,
  Pencil,
  PowerOff,
  RefreshCw,
  ShieldCheck,
  UserRoundPen,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button, buttonVariants } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { TablePagination } from '#/components/ui/table'
import {
  getPlatformTenant,
  getPlatformTenantActivity,
  platformTenantKeys,
} from '#/lib/api/platform'
import type { PlatformTenant, PlatformTenantActivity } from '#/lib/api/platform'
import { cn } from '#/lib/utils'
import {
  EditTenantModal,
  EditTenantOwnerModal,
  ResetOwnerCredentialsModal,
  TenantStatusModal,
} from './tenant-modals'
import { TenantStatusBadge } from './tenant-status-badge'

const ACTIVITY_PAGE_SIZE = 8

export function TenantDetailPage({ tenantId }: { tenantId: string }) {
  const [activityPage, setActivityPage] = useState(1)
  const [modal, setModal] = useState<
    'edit' | 'owner' | 'credentials' | 'status' | null
  >(null)
  const tenant = useQuery({
    queryKey: platformTenantKeys.detail(tenantId),
    queryFn: () => getPlatformTenant(tenantId),
  })
  const activity = useQuery({
    queryKey: platformTenantKeys.activity(
      tenantId,
      activityPage,
      ACTIVITY_PAGE_SIZE,
    ),
    queryFn: () =>
      getPlatformTenantActivity(tenantId, activityPage, ACTIVITY_PAGE_SIZE),
  })

  if (tenant.isPending) return <DetailSkeleton />
  if (tenant.isError) {
    return (
      <DetailError
        onRetry={() => {
          void tenant.refetch()
          void activity.refetch()
        }}
      />
    )
  }

  const data = tenant.data
  const nextStatus = data.status === 'active' ? 'inactive' : 'active'

  return (
    <div className="flex flex-col gap-5 py-2 sm:gap-6">
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <Link
            to="/platform/tenants"
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft /> Kembali ke tenant
          </Link>
          <div className="flex items-center gap-3">
            <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary-soft text-lg font-bold text-primary">
              {initials(data.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {data.name}
                </h1>
                <TenantStatusBadge status={data.status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {data.city} · {data.hostname}
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setModal('edit')}>
            <Pencil /> Ubah tenant
          </Button>
          <Button
            variant={data.status === 'active' ? 'destructive' : 'primary'}
            size="sm"
            onClick={() => setModal('status')}
          >
            {data.status === 'active' ? <PowerOff /> : <CirclePlay />}
            {data.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
          </Button>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardContent className="p-5 sm:p-6">
            <SectionTitle icon={<Building2 />} title="Profil tenant" />
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <DetailFact label="Nama" value={data.name} />
              <DetailFact label="Slug" value={data.slug} mono />
              <DetailFact label="Kota" value={data.city} />
              <DetailFact label="Zona waktu" value={data.timezone} />
              <DetailFact
                label="Masa berlaku pesanan"
                value={`${data.orderExpiryMinutes} menit`}
              />
              <DetailFact
                label="Dibuat"
                value={formatDateTime(data.createdAt)}
              />
              <DetailFact
                label="Terakhir diperbarui"
                value={formatDateTime(data.updatedAt)}
              />
              <div>
                <dt className="text-xs text-muted-foreground">UUID tenant</dt>
                <dd className="mt-1 flex items-center gap-2">
                  <code className="min-w-0 truncate text-xs font-semibold text-foreground">
                    {data.id}
                  </code>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Salin UUID tenant"
                    onClick={() => {
                      void navigator.clipboard.writeText(data.id)
                      toast.success('UUID tenant disalin.')
                    }}
                  >
                    <Copy />
                  </Button>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardContent className="p-5 sm:p-6">
              <SectionTitle icon={<Globe2 />} title="Hostname & QR" />
              <dl className="mt-5 space-y-4">
                <DetailFact label="Hostname aktif" value={data.hostname} mono />
                <DetailFact label="URL dasar QR" value={data.qrBaseUrl} mono />
              </dl>
              <p className="mt-4 rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
                DNS, sertifikat, dan pemasangan domain diverifikasi manual di
                luar aplikasi. Perubahan hostname berlaku langsung.
              </p>
            </CardContent>
          </Card>

          <OwnerCard
            tenant={data}
            onEdit={() => setModal('owner')}
            onReset={() => setModal('credentials')}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-5 sm:p-6">
            <SectionTitle icon={<Activity />} title="Aktivitas platform" />
            <p className="mt-1 text-xs text-muted-foreground">
              Hanya aksi Platform Admin untuk tenant ini.
            </p>
          </div>
          {activity.isPending ? (
            <div className="space-y-3 border-t border-border p-5">
              {Array.from({ length: 3 }, (_, index) => (
                <div
                  key={index}
                  className="h-14 animate-pulse rounded-xl bg-muted"
                />
              ))}
            </div>
          ) : null}
          {activity.isError ? (
            <div className="flex items-center justify-between gap-3 border-t border-border p-5">
              <p className="text-sm text-danger">Aktivitas gagal dimuat.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void activity.refetch()}
              >
                <RefreshCw /> Coba lagi
              </Button>
            </div>
          ) : null}
          {activity.data?.items.length === 0 ? (
            <p className="border-t border-border p-8 text-center text-sm text-muted-foreground">
              Belum ada aktivitas platform untuk tenant ini.
            </p>
          ) : null}
          {activity.data?.items.length ? (
            <>
              <div className="divide-y divide-border border-t border-border">
                {activity.data.items.map((item) => (
                  <ActivityRow key={item.id} item={item} />
                ))}
              </div>
              <TablePagination
                currentPage={activityPage}
                totalPages={Math.max(
                  1,
                  Math.ceil(activity.data.meta.total / ACTIVITY_PAGE_SIZE),
                )}
                totalItems={activity.data.meta.total}
                pageSize={ACTIVITY_PAGE_SIZE}
                onPageChange={setActivityPage}
                itemLabel="aktivitas"
              />
            </>
          ) : null}
        </CardContent>
      </Card>

      {modal === 'edit' ? (
        <EditTenantModal
          key={`${data.id}-${data.updatedAt}`}
          tenant={data}
          open={true}
          onOpenChange={(open) => {
            if (!open) setModal(null)
          }}
          onSuccess={(message) => toast.success(message)}
        />
      ) : null}
      {modal === 'owner' ? (
        <EditTenantOwnerModal
          key={`${data.id}-${data.owner?.id ?? 'no-owner'}`}
          tenant={data}
          open={true}
          onOpenChange={(open) => {
            if (!open) setModal(null)
          }}
          onSuccess={(message) => toast.success(message)}
        />
      ) : null}
      {modal === 'credentials' ? (
        <ResetOwnerCredentialsModal
          key={data.id}
          tenant={data}
          open={true}
          onOpenChange={(open) => {
            if (!open) setModal(null)
          }}
          onSuccess={(message) => toast.success(message)}
        />
      ) : null}
      {modal === 'status' ? (
        <TenantStatusModal
          key={`${data.id}-${nextStatus}`}
          tenant={data}
          nextStatus={nextStatus}
          open={true}
          onOpenChange={(open) => {
            if (!open) setModal(null)
          }}
          onSuccess={(message) => toast.success(message)}
        />
      ) : null}
    </div>
  )
}

function OwnerCard({
  tenant,
  onEdit,
  onReset,
}: {
  tenant: PlatformTenant
  onEdit: () => void
  onReset: () => void
}) {
  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <SectionTitle icon={<ShieldCheck />} title="Owner tenant" />
          {tenant.owner ? (
            <Badge
              variant={tenant.owner.status === 'active' ? 'success' : 'danger'}
              showDot
            >
              {tenant.owner.status === 'active' ? 'Aktif' : 'Dinonaktifkan'}
            </Badge>
          ) : null}
        </div>
        {tenant.owner ? (
          <>
            <dl className="mt-5 space-y-4">
              <DetailFact label="Nama" value={tenant.owner.displayName} />
              <DetailFact label="Email" value={tenant.owner.email} />
              <div>
                <dt className="text-xs text-muted-foreground">
                  Status kredensial
                </dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {tenant.owner.mustChangePassword
                    ? 'Wajib mengganti kata sandi saat login'
                    : 'Kata sandi sudah diganti'}
                </dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={onEdit}>
                <UserRoundPen /> Ubah Owner
              </Button>
              <Button variant="outline" size="sm" onClick={onReset}>
                <KeyRound /> Reset kredensial
              </Button>
            </div>
          </>
        ) : (
          <div className="mt-5 rounded-xl bg-danger-soft p-4">
            <p className="font-semibold text-danger">
              Owner tenant tidak ditemukan
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Periksa data legacy sebelum tenant diaktifkan.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ActivityRow({ item }: { item: PlatformTenantActivity }) {
  const label = activityLabel(item.action)
  return (
    <div className="flex gap-3 px-5 py-4 sm:px-6">
      <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
        {item.action.includes('created') ? <Building2 /> : <Check />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {item.operatorEmail} · {formatDateTime(item.createdAt)}
        </p>
        {activityDetail(item) ? (
          <p className="mt-1 break-words text-xs text-muted-foreground">
            {activityDetail(item)}
          </p>
        ) : null}
      </div>
    </div>
  )
}

function activityLabel(action: string) {
  const labels: Record<string, string> = {
    'tenant.created': 'Tenant dan Owner awal dibuat',
    'tenant.updated': 'Profil tenant diperbarui',
    'tenant.owner_updated': 'Identitas Owner diperbarui',
    'tenant.owner_credentials_reset': 'Kredensial Owner direset',
    'tenant.activated': 'Tenant diaktifkan',
    'tenant.deactivated': 'Tenant dinonaktifkan',
  }
  return labels[action] ?? action
}

function activityDetail(item: PlatformTenantActivity) {
  const fields = item.metadata.fields
  if (
    Array.isArray(fields) &&
    fields.every((field) => typeof field === 'string')
  ) {
    return `Field: ${fields.join(', ')}`
  }
  const from = item.metadata.from
  const to = item.metadata.to
  if (typeof from === 'string' && typeof to === 'string') {
    return `${from} → ${to}`
  }
  return null
}

function SectionTitle({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 text-foreground [&_svg]:size-4.5 [&_svg]:text-primary">
      {icon}
      <h2 className="font-bold">{title}</h2>
    </div>
  )
}

function DetailFact({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'mt-1 break-words font-semibold text-foreground',
          mono && 'font-mono text-xs',
        )}
      >
        {value}
      </dd>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="space-y-5 py-2" aria-label="Memuat detail tenant">
      <div className="h-24 animate-pulse rounded-2xl bg-muted" />
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="h-80 animate-pulse rounded-2xl bg-muted" />
        <div className="h-80 animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  )
}

function DetailError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="max-w-md text-center">
        <CircleAlert className="mx-auto size-10 text-danger" />
        <h1 className="mt-3 text-xl font-bold text-foreground">
          Detail tenant tidak dapat dimuat
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tenant mungkin tidak ditemukan atau koneksi API sedang bermasalah.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Link
            to="/platform/tenants"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <ArrowLeft /> Kembali
          </Link>
          <Button size="sm" onClick={onRetry}>
            <RefreshCw /> Coba lagi
          </Button>
        </div>
      </div>
    </div>
  )
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value))
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}
