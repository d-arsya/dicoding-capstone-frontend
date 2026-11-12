import { useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  Building2,
  Check,
  Clock,
  Copy,
  Edit,
  ExternalLink,
  KeyRound,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Store,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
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
import { cn } from '#/lib/utils'
import {
  citiesOptions,
  tenantListFixture,
  tenantStatsFixture,
} from './tenants-fixtures'
import type { Tenant, TenantStatus } from './tenants-fixtures'
import { AddTenantModal } from './modals/add-tenant-modal'
import { DeactivateTenantModal } from './modals/deactivate-tenant-modal'
import { EditTenantModal } from './modals/edit-tenant-modal'
import { ReactivateTenantModal } from './modals/reactivate-tenant-modal'
import { ResendPasswordModal } from './modals/resend-password-modal'

type StatusFilterTab = 'All' | 'Active' | 'Pending setup' | 'Inactive'

const statusBadgeVariantMap: Record<
  TenantStatus,
  'success' | 'warning' | 'danger'
> = {
  Active: 'success',
  'Pending setup': 'warning',
  Inactive: 'danger',
}

const PAGE_SIZE = 8

export function TenantsPage() {
  const navigate = useNavigate()
  const [tenants, setTenants] = useState<Tenant[]>([...tenantListFixture])
  const [activeTab, setActiveTab] = useState<StatusFilterTab>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCity, setSelectedCity] = useState('Semua kota')
  const [selectedSort, setSelectedSort] = useState<'newest' | 'name' | 'users'>(
    'newest',
  )
  const [currentPage, setCurrentPage] = useState(1)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [actionMenuOpenId, setActionMenuOpenId] = useState<string | null>(null)
  const [copiedTenantId, setCopiedTenantId] = useState<string | null>(null)

  // Modals state
  const [selectedTenantForEdit, setSelectedTenantForEdit] =
    useState<Tenant | null>(null)
  const [selectedTenantForResend, setSelectedTenantForResend] =
    useState<Tenant | null>(null)
  const [selectedTenantForDeactivate, setSelectedTenantForDeactivate] =
    useState<Tenant | null>(null)
  const [selectedTenantForReactivate, setSelectedTenantForReactivate] =
    useState<Tenant | null>(null)

  // Toast feedback
  const [toastNotification, setToastNotification] = useState<{
    title: string
    message: string
  } | null>(null)

  const showToast = (title: string, message: string) => {
    setToastNotification({ title, message })
    setTimeout(() => setToastNotification(null), 5000)
  }

  // Filter & sort logic
  const filteredTenants = useMemo(() => {
    let result = [...tenants]

    // Status tab filter
    if (activeTab !== 'All') {
      result = result.filter((item) => item.status === activeTab)
    }

    // City filter
    if (selectedCity !== 'Semua kota') {
      result = result.filter((item) => item.city === selectedCity)
    }

    // Search query filter (name, code, city, owner)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.code.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.ownerName.toLowerCase().includes(q) ||
          item.ownerEmail.toLowerCase().includes(q),
      )
    }

    // Sort
    result.sort((a, b) => {
      if (selectedSort === 'name') {
        return a.name.localeCompare(b.name)
      }
      if (selectedSort === 'users') {
        return b.usersCount - a.usersCount
      }
      return 0 // Default order from fixture (newest)
    })

    return result
  }, [activeTab, selectedCity, searchQuery, selectedSort])

  const tabCounts = useMemo(() => {
    return {
      All: tenants.length,
      Active: tenants.filter((t) => t.status === 'Active').length,
      'Pending setup': tenants.filter((t) => t.status === 'Pending setup')
        .length,
      Inactive: tenants.filter((t) => t.status === 'Inactive').length,
    }
  }, [tenants])

  // Pagination calculation
  const totalTenantsCount =
    activeTab === 'All' && selectedCity === 'Semua kota' && !searchQuery.trim()
      ? tenantStatsFixture.totalTenants
      : filteredTenants.length

  const totalPages = Math.max(1, Math.ceil(totalTenantsCount / PAGE_SIZE))

  const paginatedTenants = useMemo(() => {
    // When showing full totalTenants fixture representation
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredTenants.slice(start, start + PAGE_SIZE)
  }, [filteredTenants, currentPage])

  const handleCopyId = (tenantId: string) => {
    void navigator.clipboard.writeText(tenantId)
    setCopiedTenantId(tenantId)
    setTimeout(() => {
      setCopiedTenantId(null)
      setActionMenuOpenId(null)
    }, 1500)
  }

  const handleTabChange = (tab: StatusFilterTab) => {
    setActiveTab(tab)
    setCurrentPage(1)
  }

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6">
      {/* Toast Notification */}
      {toastNotification && (
        <div className="flex items-center justify-between gap-3 rounded-[var(--radius-xl)] border border-border bg-card p-4 shadow-[var(--shadow-elevated)] animate-in fade-in slide-in-from-top-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
              <Check className="size-4.5" />
            </div>
            <div className="flex flex-col">
              <p className="text-[13px] font-bold text-foreground">
                {toastNotification.title}
              </p>
              <p className="text-[12px] text-muted-foreground">
                {toastNotification.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToastNotification(null)}
            aria-label="Tutup notifikasi"
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Page Head (Pencil P02: q9u2fx) */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-[12px] font-semibold text-muted-foreground">
            Platform <span className="mx-1">/</span> Tenants
          </p>
          <h1 className="text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
            Tenants
          </h1>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="w-full sm:w-64">
            <SearchInput
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Search tenant, city or owner"
              aria-label="Cari tenant"
            />
          </div>
          <Button
            type="button"
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            className="w-full shrink-0 gap-2 shadow-sm sm:w-auto"
          >
            <Plus className="size-4" />
            <span>Add tenant</span>
          </Button>
        </div>
      </div>

      {/* Stats Cards (Pencil P02: QwdyE) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {/* Total tenants */}
        <Card className="border-border bg-card shadow-sm">
          <CardContent className="flex items-center gap-3 p-3.5 sm:gap-4 sm:p-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-primary-soft text-primary sm:size-12 sm:rounded-[var(--radius-xl)]">
              <Store className="size-4.5 sm:size-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-[13px]">
                Total tenants
              </p>
              <p className="text-[20px] font-bold tracking-tight text-foreground sm:text-[28px]">
                {tenantStatsFixture.totalTenants}
              </p>
              <p className="truncate text-[10px] font-medium text-emerald-600 sm:text-[11px]">
                {tenantStatsFixture.totalTenantsSub}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Active */}
        <Card className="border-border bg-card shadow-sm">
          <CardContent className="flex items-center gap-3 p-3.5 sm:gap-4 sm:p-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-success-soft text-success sm:size-12 sm:rounded-[var(--radius-xl)]">
              <UserCheck className="size-4.5 sm:size-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-[13px]">
                Active
              </p>
              <p className="text-[20px] font-bold tracking-tight text-foreground sm:text-[28px]">
                {tenantStatsFixture.activeCount}
              </p>
              <p className="truncate text-[10px] font-medium text-muted-foreground sm:text-[11px]">
                {tenantStatsFixture.activeSub}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Pending setup */}
        <Card className="border-border bg-card shadow-sm">
          <CardContent className="flex items-center gap-3 p-3.5 sm:gap-4 sm:p-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-warning-soft text-warning sm:size-12 sm:rounded-[var(--radius-xl)]">
              <Clock className="size-4.5 sm:size-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-[13px]">
                Pending setup
              </p>
              <p className="text-[20px] font-bold tracking-tight text-foreground sm:text-[28px]">
                {tenantStatsFixture.pendingCount}
              </p>
              <p className="truncate text-[10px] font-medium text-amber-600 sm:text-[11px]">
                {tenantStatsFixture.pendingSub}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Inactive */}
        <Card className="border-border bg-card shadow-sm">
          <CardContent className="flex items-center gap-3 p-3.5 sm:gap-4 sm:p-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-danger-soft text-danger sm:size-12 sm:rounded-[var(--radius-xl)]">
              <UserX className="size-4.5 sm:size-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-[13px]">
                Inactive
              </p>
              <p className="text-[20px] font-bold tracking-tight text-foreground sm:text-[28px]">
                {tenantStatsFixture.inactiveCount}
              </p>
              <p className="truncate text-[10px] font-medium text-rose-600 sm:text-[11px]">
                {tenantStatsFixture.inactiveSub}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tenants Table Container (Pencil P02: Q4YL1U) */}
      <Card className="overflow-hidden rounded-[var(--radius-2xl)] border-border bg-card shadow-sm">
        {/* Table Toolbar (Pencil P02: N0JRkj) */}
        <div className="flex flex-col justify-between gap-3 border-b border-border p-3 sm:gap-4 sm:p-4 md:flex-row md:items-center">
          {/* Status Tabs */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:gap-2 sm:pb-0">
            {(
              [
                'All',
                'Active',
                'Pending setup',
                'Inactive',
              ] as StatusFilterTab[]
            ).map((tab) => {
              const isActive = activeTab === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => handleTabChange(tab)}
                  className={cn(
                    'flex h-8.5 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-all sm:h-9 sm:gap-2 sm:px-3.5 sm:text-[13px]',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground',
                  )}
                >
                  <span className="whitespace-nowrap">{tab}</span>
                  <span
                    className={cn(
                      'flex size-4.5 items-center justify-center rounded-full text-[10px] font-bold sm:size-5 sm:text-[11px]',
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-background text-muted-foreground',
                    )}
                  >
                    {tabCounts[tab]}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Secondary Filters */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3">
            <div className="w-full sm:w-38">
              <DropdownField
                label=""
                placeholder="Semua kota"
                options={citiesOptions.map((c) => ({ label: c, value: c }))}
                value={selectedCity}
                onValueChange={(val) => {
                  setSelectedCity(val)
                  setCurrentPage(1)
                }}
              />
            </div>
            <div className="w-full sm:w-34">
              <DropdownField
                label=""
                placeholder="Urutkan"
                options={[
                  { label: 'Terbaru', value: 'newest' },
                  { label: 'Nama (A-Z)', value: 'name' },
                  { label: 'Pengguna', value: 'users' },
                ]}
                value={selectedSort}
                onValueChange={(val) =>
                  setSelectedSort(val as 'newest' | 'name' | 'users')
                }
              />
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filteredTenants.length === 0 ? (
          <TableEmpty
            icon={<Building2 className="size-8 text-muted-foreground/50" />}
            title="Tidak ada tenant yang cocok"
            description="Coba ubah kata kunci pencarian atau reset filter kota/status."
          />
        ) : (
          <>
            {/* MOBILE VIEW (< md): Card List */}
            <div className="divide-y divide-border md:hidden">
              {paginatedTenants.map((tenant) => (
                <div key={tenant.id} className="flex flex-col gap-3 p-4">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-[13px] font-bold text-primary">
                        {tenant.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold text-foreground">
                          {tenant.name}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {tenant.code}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant={statusBadgeVariantMap[tenant.status]}
                      showDot={true}
                    >
                      {tenant.status}
                    </Badge>
                  </div>

                  {/* Card Details Grid */}
                  <div className="grid grid-cols-2 gap-2 rounded-[var(--radius-lg)] bg-[var(--surface-muted)]/50 p-2.5 text-[11px]">
                    <div>
                      <span className="text-muted-foreground">Lokasi:</span>
                      <p className="font-semibold text-foreground">
                        {tenant.city} ({tenant.timezone})
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Pemilik:</span>
                      <p className="truncate font-semibold text-foreground">
                        {tenant.ownerName}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Kapasitas:</span>
                      <p className="font-semibold text-foreground">
                        {tenant.usersCount} users · {tenant.tablesCount} meja
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Terdaftar:</span>
                      <p className="font-semibold text-foreground">
                        {tenant.createdAt}
                      </p>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="truncate text-[11px] text-muted-foreground">
                      {tenant.ownerEmail}
                    </span>

                    <div className="relative">
                      <button
                        type="button"
                        aria-label={`Aksi untuk ${tenant.name}`}
                        onClick={() =>
                          setActionMenuOpenId(
                            actionMenuOpenId === tenant.id ? null : tenant.id,
                          )
                        }
                        className="flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <MoreHorizontal className="size-3.5" />
                        <span>Aksi</span>
                      </button>

                      {/* Dropdown Action Menu */}
                      {actionMenuOpenId === tenant.id && (
                        <>
                          <div
                            className="fixed inset-0 z-40"
                            onClick={() => setActionMenuOpenId(null)}
                          />
                          <div className="absolute right-0 top-8 z-50 w-52 rounded-[var(--radius-xl)] border border-border bg-card p-1.5 shadow-[var(--shadow-elevated)]">
                            <div className="border-b border-border px-3 py-2 text-left">
                              <p className="truncate text-[12px] font-bold text-foreground">
                                {tenant.name}
                              </p>
                              <p className="truncate text-[10px] text-muted-foreground">
                                {tenant.code} · {tenant.status}
                              </p>
                            </div>

                            <div className="py-1">
                              <Link
                                to="/platform/tenants/$tenantId"
                                params={{ tenantId: tenant.id }}
                                onClick={() => setActionMenuOpenId(null)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                              >
                                <ExternalLink className="size-3.5 text-muted-foreground" />
                                <span>Lihat detail</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTenantForEdit(tenant)
                                  setActionMenuOpenId(null)
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                              >
                                <Edit className="size-3.5 text-muted-foreground" />
                                <span>Ubah profil</span>
                              </button>
                              {tenant.status === 'Pending setup' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedTenantForResend(tenant)
                                    setActionMenuOpenId(null)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                  <KeyRound className="size-3.5 text-amber-500" />
                                  <span>Kirim ulang link password</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleCopyId(tenant.id)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                              >
                                {copiedTenantId === tenant.id ? (
                                  <>
                                    <Check className="size-3.5 text-success" />
                                    <span className="font-semibold text-success">
                                      Tersalin!
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="size-3.5 text-muted-foreground" />
                                    <span>Salin tenant_id</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <div className="border-t border-border pt-1">
                              {tenant.status === 'Inactive' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedTenantForReactivate(tenant)
                                    setActionMenuOpenId(null)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-success transition-colors hover:bg-success-soft"
                                >
                                  <RotateCcw className="size-3.5" />
                                  <span>Aktifkan kembali</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedTenantForDeactivate(tenant)
                                    setActionMenuOpenId(null)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-danger transition-colors hover:bg-danger-soft"
                                >
                                  <UserX className="size-3.5" />
                                  <span>Nonaktifkan tenant</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP VIEW (>= md): Modular TanStack Base Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="py-3 pl-6 pr-4">TENANT</TableHead>
                    <TableHead className="px-4 py-3">CITY</TableHead>
                    <TableHead className="px-4 py-3">TIMEZONE</TableHead>
                    <TableHead className="px-4 py-3">OWNER</TableHead>
                    <TableHead className="px-4 py-3 text-center">
                      USERS
                    </TableHead>
                    <TableHead className="px-4 py-3 text-center">
                      TABLES
                    </TableHead>
                    <TableHead className="px-4 py-3">STATUS</TableHead>
                    <TableHead className="px-4 py-3">CREATED</TableHead>
                    <TableHead className="py-3 pl-4 pr-6 text-right">
                      AKSI
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedTenants.map((tenant) => (
                    <TableRow key={tenant.id}>
                      {/* TENANT */}
                      <TableCell className="py-3.5 pl-6 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft font-bold text-primary">
                            {tenant.initials}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-foreground">
                              {tenant.name}
                            </p>
                            <p className="truncate font-mono text-[11px] text-muted-foreground">
                              {tenant.code}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      {/* CITY */}
                      <TableCell className="px-4 py-3.5 font-medium text-foreground">
                        {tenant.city}
                      </TableCell>

                      {/* TIMEZONE */}
                      <TableCell className="px-4 py-3.5 font-medium text-muted-foreground">
                        {tenant.timezone}
                      </TableCell>

                      {/* OWNER */}
                      <TableCell className="px-4 py-3.5">
                        <p className="font-semibold text-foreground">
                          {tenant.ownerName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {tenant.ownerEmail}
                        </p>
                      </TableCell>

                      {/* USERS */}
                      <TableCell className="px-4 py-3.5 text-center font-semibold text-foreground">
                        {tenant.usersCount}
                      </TableCell>

                      {/* TABLES */}
                      <TableCell className="px-4 py-3.5 text-center font-semibold text-foreground">
                        {tenant.tablesCount}
                      </TableCell>

                      {/* STATUS */}
                      <TableCell className="px-4 py-3.5">
                        <Badge
                          variant={statusBadgeVariantMap[tenant.status]}
                          showDot={true}
                        >
                          {tenant.status}
                        </Badge>
                      </TableCell>

                      {/* CREATED */}
                      <TableCell className="px-4 py-3.5 text-muted-foreground">
                        {tenant.createdAt}
                      </TableCell>

                      {/* AKSI MENU */}
                      <TableCell className="relative py-3.5 pl-4 pr-6 text-right">
                        <button
                          type="button"
                          aria-label={`Aksi untuk ${tenant.name}`}
                          onClick={() =>
                            setActionMenuOpenId(
                              actionMenuOpenId === tenant.id ? null : tenant.id,
                            )
                          }
                          className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <MoreHorizontal className="size-4" />
                        </button>

                        {/* Dropdown Action Menu */}
                        {actionMenuOpenId === tenant.id && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setActionMenuOpenId(null)}
                            />
                            <div className="absolute right-6 top-12 z-50 w-52 rounded-[var(--radius-xl)] border border-border bg-card p-1.5 shadow-[var(--shadow-elevated)]">
                              <div className="border-b border-border px-3 py-2 text-left">
                                <p className="truncate text-[12px] font-bold text-foreground">
                                  {tenant.name}
                                </p>
                                <p className="truncate text-[10px] text-muted-foreground">
                                  {tenant.code} · {tenant.status}
                                </p>
                              </div>

                              <div className="py-1">
                                <Link
                                  to="/platform/tenants/$tenantId"
                                  params={{ tenantId: tenant.id }}
                                  onClick={() => setActionMenuOpenId(null)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                  <ExternalLink className="size-3.5 text-muted-foreground" />
                                  <span>Lihat detail</span>
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedTenantForEdit(tenant)
                                    setActionMenuOpenId(null)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                  <Edit className="size-3.5 text-muted-foreground" />
                                  <span>Ubah profil</span>
                                </button>
                                {tenant.status === 'Pending setup' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedTenantForResend(tenant)
                                      setActionMenuOpenId(null)
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                                  >
                                    <KeyRound className="size-3.5 text-amber-500" />
                                    <span>Kirim ulang link password</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleCopyId(tenant.id)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                  {copiedTenantId === tenant.id ? (
                                    <>
                                      <Check className="size-3.5 text-success" />
                                      <span className="font-semibold text-success">
                                        Tersalin!
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="size-3.5 text-muted-foreground" />
                                      <span>Salin tenant_id</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              <div className="border-t border-border pt-1">
                                {tenant.status === 'Inactive' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedTenantForReactivate(tenant)
                                      setActionMenuOpenId(null)
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-success transition-colors hover:bg-success-soft"
                                  >
                                    <RotateCcw className="size-3.5" />
                                    <span>Aktifkan kembali</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedTenantForDeactivate(tenant)
                                      setActionMenuOpenId(null)
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-danger transition-colors hover:bg-danger-soft"
                                  >
                                    <UserX className="size-3.5" />
                                    <span>Nonaktifkan tenant</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Modular Pagination (Pencil P02: Rgjoy) */}
            <TablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalTenantsCount}
              pageSize={PAGE_SIZE}
              onPageChange={(page) => setCurrentPage(page)}
              itemLabel="tenants"
            />
          </>
        )}
      </Card>

      {/* Add Tenant Modal (Pencil P05 & P06) */}
      <AddTenantModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSuccess={(newTenant) => {
          setTenants((prev) => [newTenant, ...prev])
          showToast(
            'Tenant created',
            `${newTenant.name} (${newTenant.code}) berhasil dibuat.`,
          )
          void navigate({
            to: '/platform/tenants/$tenantId',
            params: { tenantId: newTenant.id },
          })
        }}
      />

      {/* Edit Tenant Profile Modal (Pencil P18) */}
      <EditTenantModal
        open={!!selectedTenantForEdit}
        onOpenChange={(open) => !open && setSelectedTenantForEdit(null)}
        tenant={selectedTenantForEdit}
        onSave={(updated) => {
          setTenants((prev) =>
            prev.map((t) => (t.id === updated.id ? updated : t)),
          )
          showToast(
            'Tenant updated',
            `Profil ${updated.name} berhasil diperbarui.`,
          )
        }}
      />

      {/* Resend Password Link Modal (Pencil P20 / iKHmA) */}
      <ResendPasswordModal
        open={!!selectedTenantForResend}
        onOpenChange={(open) => !open && setSelectedTenantForResend(null)}
        tenant={selectedTenantForResend}
        onSuccess={(email) => {
          showToast(
            'New password link sent',
            `${email} · valid until 12 Nov, 15:02 WIB · old link disabled`,
          )
        }}
      />

      {/* Deactivate Tenant Modal (Pencil KKE7i) */}
      <DeactivateTenantModal
        open={!!selectedTenantForDeactivate}
        onOpenChange={(open) => !open && setSelectedTenantForDeactivate(null)}
        tenant={selectedTenantForDeactivate}
        onConfirm={(t) => {
          setTenants((prev) =>
            prev.map((item) =>
              item.id === t.id
                ? { ...item, status: 'Inactive', deactivatedAt: 'Hari ini' }
                : item,
            ),
          )
          showToast('Tenant deactivated', `${t.name} dinonaktifkan.`)
        }}
      />

      {/* Reactivate Tenant Modal (Pencil nQBhx / P11) */}
      <ReactivateTenantModal
        open={!!selectedTenantForReactivate}
        onOpenChange={(open) => !open && setSelectedTenantForReactivate(null)}
        tenant={selectedTenantForReactivate}
        onConfirm={(t) => {
          setTenants((prev) =>
            prev.map((item) =>
              item.id === t.id ? { ...item, status: 'Active' } : item,
            ),
          )
          showToast(
            'Tenant reactivated',
            `${t.name} berhasil diaktifkan kembali.`,
          )
        }}
      />
    </div>
  )
}
