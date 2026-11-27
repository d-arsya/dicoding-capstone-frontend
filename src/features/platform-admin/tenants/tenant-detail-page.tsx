import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Activity,
  ArrowLeft,
  Building2,
  Check,
  CirclePlay,
  Copy,
  ExternalLink,
  Globe2,
  KeyRound,
  Pencil,
  Plus,
  PowerOff,
  RefreshCw,
  ShieldCheck,
  UserRoundPen,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button, buttonVariants } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TablePagination,
  TableRow,
} from '#/components/ui/table'
import {
  usePlatformTenant,
  usePlatformTenantActivity,
  usePlatformTenantPayouts,
  usePlatformTenantSettlements,
} from '#/hooks/use-platform'
import type { PlatformTenant, PlatformTenantActivity } from '#/lib/api/platform'
import { cn } from '#/lib/utils'
import {
  EditTenantModal,
  EditTenantOwnerModal,
  RecordPayoutModal,
  ResetOwnerCredentialsModal,
  TenantStatusModal,
} from '../components/tenant-modals'
import { TenantStatusBadge } from '../components/tenant-status-badge'

const ACTIVITY_PAGE_SIZE = 8
const PAYOUT_PAGE_SIZE = 5

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export function TenantDetailPage({ tenantId }: { tenantId: string }) {
  const [activityPage, setActivityPage] = useState(1)
  const [payoutPage, setPayoutPage] = useState(1)
  const [modal, setModal] = useState<
    'edit' | 'owner' | 'credentials' | 'status' | 'payout' | null
  >(null)
  const tenant = usePlatformTenant(tenantId)
  const activity = usePlatformTenantActivity(
    tenantId,
    activityPage,
    ACTIVITY_PAGE_SIZE,
  )
  const settlements = usePlatformTenantSettlements(tenantId)
  const payouts = usePlatformTenantPayouts(
    tenantId,
    payoutPage,
    PAYOUT_PAGE_SIZE,
  )

  if (tenant.isPending) {
    return (
      <div className="space-y-5 py-2" aria-label="Memuat detail tenant">
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid gap-4 xl:grid-cols-2">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    )
  }
  if (tenant.isError) {
    return (
      <FeedbackState
        variant="error"
        className="my-2 min-h-[60vh]"
        title="Detail tenant tidak dapat dimuat"
        description="Tenant mungkin tidak ditemukan atau koneksi API sedang bermasalah."
        action={
          <div className="flex justify-center gap-2">
            <Link
              to="/platform/tenants"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              <ArrowLeft /> Kembali
            </Link>
            <Button
              size="sm"
              onClick={() => {
                void tenant.refetch()
                void activity.refetch()
              }}
            >
              <RefreshCw /> Coba lagi
            </Button>
          </div>
        }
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
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <SectionTitle
                icon={<Wallet className="text-primary" />}
                title="Penyelesaian & Payout (Transfer Manual)"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Ringkasan saldo transaksi online Midtrans dan pencatatan
                transfer dana ke rekening tenant.
              </p>
            </div>
            <Button size="sm" onClick={() => setModal('payout')}>
              <Plus className="size-4" /> Catat Payout Baru
            </Button>
          </div>

          {settlements.data ? (
            <div className="grid gap-3 border-t border-border bg-muted/20 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-3">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                  Total Penjualan QRIS
                </span>
                <p className="mt-1 text-lg font-bold text-foreground">
                  {rupiah.format(settlements.data.totalGrossSales)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                  Total MDR Provider (0,7%)
                </span>
                <p className="mt-1 text-lg font-bold text-warning-foreground">
                  {rupiah.format(settlements.data.totalProviderMdr)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                  MDR Ditanggung Pelanggan
                </span>
                <p className="mt-1 text-lg font-bold text-foreground">
                  {rupiah.format(settlements.data.totalCustomerFees)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                  MDR Dipotong dari Merchant
                </span>
                <p className="mt-1 text-lg font-bold text-warning-foreground">
                  {rupiah.format(settlements.data.totalMdrDeducted)}
                </p>
              </div>
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
                <span className="text-[11px] font-semibold text-primary uppercase">
                  Saldo Siap Payout
                </span>
                <p className="mt-1 text-lg font-bold text-primary">
                  {rupiah.format(settlements.data.remainingPayableBalance)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                  Total Dana Ditransfer
                </span>
                <p className="mt-1 text-lg font-bold text-success">
                  {rupiah.format(settlements.data.totalPaidOut)}
                </p>
              </div>
            </div>
          ) : null}

          {payouts.isPending ? (
            <div className="space-y-3 border-t border-border p-5">
              <Skeleton className="h-12 rounded-xl" />
            </div>
          ) : null}

          {payouts.data?.items.length === 0 ? (
            <p className="border-t border-border p-6 text-center text-sm text-muted-foreground">
              Belum ada riwayat transfer dana payout untuk tenant ini.
            </p>
          ) : null}

          {payouts.data?.items.length ? (
            <>
              <Table className="border-t border-border">
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Nominal Transfer</TableHead>
                    <TableHead>Biaya Transfer</TableHead>
                    <TableHead>Total Dipotong</TableHead>
                    <TableHead>Rekening Tujuan</TableHead>
                    <TableHead>Bukti</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payouts.data.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        {item.transferDate}
                      </TableCell>
                      <TableCell className="font-semibold text-success">
                        {rupiah.format(item.transferAmount)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {rupiah.format(item.disbursementFee)}
                      </TableCell>
                      <TableCell className="font-semibold">
                        {rupiah.format(item.totalDeducted)}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">
                          {item.bankName} · {item.accountNumber}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          a.n. {item.accountHolderName}
                        </div>
                      </TableCell>
                      <TableCell>
                        {item.proofUrl ? (
                          <a
                            href={item.proofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary underline"
                          >
                            Bukti <ExternalLink className="size-3" />
                          </a>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">
                            -
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <TablePagination
                currentPage={payoutPage}
                totalPages={Math.max(
                  1,
                  Math.ceil(payouts.data.meta.total / PAYOUT_PAGE_SIZE),
                )}
                totalItems={payouts.data.meta.total}
                pageSize={PAYOUT_PAGE_SIZE}
                onPageChange={setPayoutPage}
                itemLabel="payout"
              />
            </>
          ) : null}
        </CardContent>
      </Card>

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
                <Skeleton key={index} className="h-14 rounded-xl" />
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
      {modal === 'payout' ? (
        <RecordPayoutModal
          key={`${data.id}-payout`}
          tenantId={data.id}
          tenantName={data.name}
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

type OwnerCardProps = {
  tenant: PlatformTenant
  onEdit: () => void
  onReset: () => void
}

function OwnerCard({ tenant, onEdit, onReset }: OwnerCardProps) {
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

type DetailFactProps = {
  label: string
  value: string
  mono?: boolean | undefined
}

function DetailFact({ label, value, mono = false }: DetailFactProps) {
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
