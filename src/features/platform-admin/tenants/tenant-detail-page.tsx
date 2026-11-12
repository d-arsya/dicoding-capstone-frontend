import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  Building2,
  Check,
  Circle,
  CirclePause,
  CirclePlay,
  Copy,
  Hourglass,
  LogIn,
  Mail,
  Package,
  Pencil,
  QrCode,
  RotateCw,
  Send,
  Store,
  Users,
  X,
} from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { cn } from '#/lib/utils'
import { sotoCakHarDetailFixture, tenantListFixture } from './tenants-fixtures'
import type { Tenant, TenantDetail, TenantStatus } from './tenants-fixtures'
import { DeactivateTenantModal } from './modals/deactivate-tenant-modal'
import { EditTenantModal } from './modals/edit-tenant-modal'
import { ReactivateTenantModal } from './modals/reactivate-tenant-modal'
import { ResendPasswordModal } from './modals/resend-password-modal'

interface TenantDetailPageProps {
  tenantId: string
  initialCreated?: boolean
}

const statusBadgeVariantMap: Record<
  TenantStatus,
  'success' | 'warning' | 'neutral'
> = {
  Active: 'success',
  'Pending setup': 'warning',
  Inactive: 'neutral',
}

export function TenantDetailPage({
  tenantId,
  initialCreated = true,
}: TenantDetailPageProps) {
  // Find tenant by ID, or fallback to Soto Cak Har fixture
  const baseTenant = useMemo(() => {
    return (
      tenantListFixture.find((t) => t.id === tenantId) ??
      sotoCakHarDetailFixture
    )
  }, [tenantId])

  const [tenant, setTenant] = useState<TenantDetail>({
    ...sotoCakHarDetailFixture,
    ...baseTenant,
    outletsCount: sotoCakHarDetailFixture.outletsCount,
    productsCount: sotoCakHarDetailFixture.productsCount,
    lastLoginText: sotoCakHarDetailFixture.lastLoginText,
    passwordLinkExpiresIn: sotoCakHarDetailFixture.passwordLinkExpiresIn,
    setupProgress: sotoCakHarDetailFixture.setupProgress,
    activities: sotoCakHarDetailFixture.activities,
  })

  // Toasts
  const [createdToastOpen, setCreatedToastOpen] = useState(
    initialCreated && tenant.id === 'tnt_6p2r9x',
  )
  const [resendToastEmail, setResendToastEmail] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState(false)

  // Modals state
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isResendOpen, setIsResendOpen] = useState(false)
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false)
  const [isReactivateOpen, setIsReactivateOpen] = useState(false)

  const handleCopyId = () => {
    void navigator.clipboard.writeText(tenant.id)
    setCopiedId(true)
    setTimeout(() => setCopiedId(false), 2000)
  }

  const handleUpdateTenant = (updated: Tenant) => {
    setTenant((prev) => ({
      ...prev,
      ...updated,
    }))
  }

  const handleDeactivate = () => {
    setTenant((prev) => ({
      ...prev,
      status: 'Inactive',
      deactivatedAt: 'Hari ini',
    }))
  }

  const handleReactivate = () => {
    setTenant((prev) => ({
      ...prev,
      status: 'Active',
    }))
  }

  const handleResendSuccess = (email: string) => {
    setResendToastEmail(email)
    setTimeout(() => {
      setResendToastEmail(null)
    }, 6000)
  }

  return (
    <div className="flex flex-col gap-5 py-2 sm:gap-6">
      {/* P07 TOAST: Tenant Created (Pending setup) */}
      {createdToastOpen && (
        <div className="flex items-center justify-between gap-3 rounded-[var(--radius-xl)] border border-border bg-card p-4 shadow-[var(--shadow-elevated)] animate-in fade-in slide-in-from-top-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
              <Check className="size-4.5" />
            </div>
            <div className="flex flex-col">
              <p className="text-[13px] font-bold text-foreground">
                Tenant created · {tenant.code}
              </p>
              <p className="text-[12px] text-muted-foreground">
                Owner account ready · password link sent to {tenant.ownerEmail}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCreatedToastOpen(false)}
            aria-label="Tutup notifikasi"
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* P20 TOAST: Password Link Re-sent */}
      {resendToastEmail && (
        <div className="flex items-center justify-between gap-3 rounded-[var(--radius-xl)] border border-border bg-card p-4 shadow-[var(--shadow-elevated)] animate-in fade-in slide-in-from-top-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
              <Check className="size-4.5" />
            </div>
            <div className="flex flex-col">
              <p className="text-[13px] font-bold text-foreground">
                New password link sent
              </p>
              <p className="text-[12px] text-muted-foreground">
                {resendToastEmail} · valid until 12 Nov, 15:02 WIB · old link
                disabled
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setResendToastEmail(null)}
            aria-label="Tutup notifikasi"
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Page Head (Pencil P07: j0IKb) */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="flex flex-col gap-2">
          {/* Breadcrumb back */}
          <Link
            to="/platform/tenants"
            className="flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span>Tenants</span>
            <span className="mx-0.5">/</span>
            <span className="text-foreground">{tenant.name}</span>
          </Link>

          {/* Identity */}
          <div className="flex items-center gap-3.5 pt-1">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-[var(--radius-xl)] bg-[#1E8E4E]/15 text-[20px] font-bold text-[#1E8E4E]">
              {tenant.initials}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[22px] font-bold tracking-tight text-foreground sm:text-[26px]">
                  {tenant.name}
                </h1>
                <Badge
                  variant={statusBadgeVariantMap[tenant.status]}
                  showDot={true}
                >
                  {tenant.status}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                <span className="font-mono">{tenant.code}</span>
                <span>·</span>
                <span>{tenant.city}</span>
                <span>·</span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  {copiedId ? (
                    <>
                      <Check className="size-3 text-success" />
                      <span className="text-success">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3" />
                      <span>Copy ID</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsEditOpen(true)}
            className="gap-2"
          >
            <Pencil className="size-4 text-muted-foreground" />
            <span>Edit profile</span>
          </Button>

          {tenant.status === 'Pending setup' && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsResendOpen(true)}
              className="gap-2"
            >
              <Send className="size-4 text-muted-foreground" />
              <span>Resend password link</span>
            </Button>
          )}

          {tenant.status === 'Inactive' ? (
            <Button
              type="button"
              variant="primary"
              onClick={() => setIsReactivateOpen(true)}
              className="gap-2"
            >
              <CirclePlay className="size-4" />
              <span>Reactivate tenant</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setIsDeactivateOpen(true)}
              className="gap-2"
            >
              <CirclePause className="size-4" />
              <span>Deactivate tenant</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Split Grid (Pencil P07: Body) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* COLUMN LEFT (lg:col-span-7) */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* Card Business Profile (Pencil P07: rMBIz) */}
          <Card className="rounded-[var(--radius-2xl)] border-border bg-card p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4">
              <div className="border-b border-border pb-3">
                <h2 className="text-[16px] font-bold text-foreground">
                  Business profile
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Set when the tenant was created · editable by platform admins
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="border-t border-border pt-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Business name
                  </span>
                  <p className="mt-0.5 text-[14px] font-medium text-foreground">
                    {tenant.name}
                  </p>
                </div>

                <div className="border-t border-border pt-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    City
                  </span>
                  <p className="mt-0.5 text-[14px] font-medium text-foreground">
                    {tenant.city}
                  </p>
                </div>

                <div className="border-t border-border pt-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Tax
                  </span>
                  <p className="mt-0.5 text-[14px] font-medium text-foreground">
                    {tenant.taxType ?? 'PB1 · restaurant tax'} {tenant.taxRate}%
                    · prices {tenant.pricesExcludeTax ? 'exclude' : 'include'}{' '}
                    tax
                  </p>
                </div>

                <div className="border-t border-border pt-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Time zone
                  </span>
                  <p className="mt-0.5 text-[14px] font-medium text-foreground">
                    {tenant.timezone === 'WITA'
                      ? 'Asia/Makassar · WITA (UTC+8)'
                      : tenant.timezone === 'WIT'
                        ? 'Asia/Jayapura · WIT (UTC+9)'
                        : 'Asia/Jakarta · WIB (UTC+7)'}
                  </p>
                </div>

                <div className="border-t border-border pt-3 sm:col-span-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    QR base URL
                  </span>
                  <p className="mt-0.5 font-mono text-[13px] font-medium text-foreground">
                    {tenant.qrBaseUrl ??
                      `https://order.serva.id/${tenant.code}`}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Card Usage (Pencil P07: w9bcpQ) */}
          <Card className="rounded-[var(--radius-2xl)] border-border bg-card p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col justify-between gap-2 border-b border-border pb-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-[16px] font-bold text-foreground">
                    Usage
                  </h2>
                  <p className="text-[12px] text-muted-foreground">
                    Counts only — orders, sales and customer data stay inside
                    the tenant
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 self-start rounded-full bg-[var(--surface-muted)] px-3 py-1 text-[11px] font-semibold text-muted-foreground sm:self-auto">
                  <span className="size-1.5 rounded-full bg-muted-foreground" />
                  <span>No transaction access</span>
                </div>
              </div>

              {/* 4 Usage Metric Tiles */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {/* Staff */}
                <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] bg-[var(--surface-muted)] p-3.5">
                  <Users className="size-4 text-muted-foreground" />
                  <span className="text-[22px] font-bold text-foreground">
                    {tenant.usersCount}
                  </span>
                  <span className="text-[12px] font-semibold text-foreground">
                    Staff accounts
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Owner only
                  </span>
                </div>

                {/* Outlets */}
                <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] bg-[var(--surface-muted)] p-3.5">
                  <Store className="size-4 text-muted-foreground" />
                  <span className="text-[22px] font-bold text-muted-foreground">
                    {tenant.outletsCount}
                  </span>
                  <span className="text-[12px] font-semibold text-foreground">
                    Outlets
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Added by the owner
                  </span>
                </div>

                {/* Tables with QR */}
                <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] bg-[var(--surface-muted)] p-3.5">
                  <QrCode className="size-4 text-muted-foreground" />
                  <span className="text-[22px] font-bold text-muted-foreground">
                    {tenant.tablesCount}
                  </span>
                  <span className="text-[12px] font-semibold text-foreground">
                    Tables with QR
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Not set up yet
                  </span>
                </div>

                {/* Products */}
                <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] bg-[var(--surface-muted)] p-3.5">
                  <Package className="size-4 text-muted-foreground" />
                  <span className="text-[22px] font-bold text-muted-foreground">
                    {tenant.productsCount}
                  </span>
                  <span className="text-[12px] font-semibold text-foreground">
                    Products
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Not set up yet
                  </span>
                </div>
              </div>

              {/* Last sign in text */}
              <div className="flex items-center gap-2 text-[12px] text-muted-foreground pt-1">
                <LogIn className="size-4 text-muted-foreground shrink-0" />
                <span>{tenant.lastLoginText}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* COLUMN RIGHT (lg:col-span-5) */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Card Owner Account (Pencil P07: JdEHj) */}
          <Card className="rounded-[var(--radius-2xl)] border-border bg-card p-5 shadow-sm">
            <div className="flex flex-col gap-3.5">
              <h2 className="text-[15px] font-bold text-foreground">
                Owner account
              </h2>

              <div className="flex items-center gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-[14px] font-bold text-secondary-foreground">
                  HW
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold text-foreground">
                    {tenant.ownerName}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    {tenant.ownerEmail}
                  </p>
                </div>
              </div>

              {tenant.status === 'Pending setup' && (
                <div className="flex items-center gap-2 rounded-[var(--radius-lg)] bg-warning-soft p-3 text-[12px] font-medium text-warning-text">
                  <Mail className="size-4 shrink-0" />
                  <span>{tenant.passwordLinkExpiresIn}</span>
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => setIsResendOpen(true)}
                className="w-full gap-2 border-border"
              >
                <RotateCw className="size-4 text-muted-foreground" />
                <span>Resend password link</span>
              </Button>
            </div>
          </Card>

          {/* Card Setup Progress (Pencil P07: EvUmn) */}
          <Card className="rounded-[var(--radius-2xl)] border-border bg-card p-5 shadow-sm">
            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <h2 className="text-[15px] font-bold text-foreground">
                  Setup progress
                </h2>
                <span className="text-[13px] font-bold text-amber-600">
                  {tenant.setupProgress.completed} /{' '}
                  {tenant.setupProgress.total}
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {tenant.setupProgress.steps.map((step) => {
                  return (
                    <div
                      key={step.id}
                      className="flex items-center gap-2.5 text-[13px]"
                    >
                      {step.status === 'done' ? (
                        <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-white">
                          <Check className="size-3" />
                        </div>
                      ) : step.status === 'waiting' ? (
                        <div className="flex size-5 shrink-0 items-center justify-center rounded-full border border-warning bg-warning-soft text-warning-text">
                          <Hourglass className="size-2.5" />
                        </div>
                      ) : (
                        <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                          <Circle className="size-2" />
                        </div>
                      )}
                      <span
                        className={cn(
                          step.status === 'done'
                            ? 'font-medium text-foreground'
                            : step.status === 'waiting'
                              ? 'font-bold text-foreground'
                              : 'text-muted-foreground',
                        )}
                      >
                        {step.title}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </Card>

          {/* Card Platform Activity (Pencil P07: WKtRs) */}
          <Card className="rounded-[var(--radius-2xl)] border-border bg-card p-5 shadow-sm">
            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <h2 className="text-[15px] font-bold text-foreground">
                  Platform activity
                </h2>
                <Link
                  to="/platform/audit-log"
                  className="text-[12px] font-semibold text-info hover:underline"
                >
                  View audit log &rarr;
                </Link>
              </div>

              <div className="flex flex-col gap-3">
                {tenant.activities.map((act) => (
                  <div key={act.id} className="flex items-start gap-2.5">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground mt-0.5">
                      {act.icon === 'mail' ? (
                        <Mail className="size-3.5" />
                      ) : act.icon === 'user-plus' ? (
                        <Users className="size-3.5" />
                      ) : (
                        <Building2 className="size-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-medium leading-snug text-foreground">
                        {act.title}
                      </p>
                      <span className="text-[11px] text-muted-foreground">
                        {act.time}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Modals */}
      <EditTenantModal
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        tenant={tenant}
        onSave={handleUpdateTenant}
      />

      <ResendPasswordModal
        open={isResendOpen}
        onOpenChange={setIsResendOpen}
        tenant={tenant}
        onSuccess={handleResendSuccess}
      />

      <DeactivateTenantModal
        open={isDeactivateOpen}
        onOpenChange={setIsDeactivateOpen}
        tenant={tenant}
        onConfirm={handleDeactivate}
      />

      <ReactivateTenantModal
        open={isReactivateOpen}
        onOpenChange={setIsReactivateOpen}
        tenant={tenant}
        onConfirm={handleReactivate}
      />
    </div>
  )
}
