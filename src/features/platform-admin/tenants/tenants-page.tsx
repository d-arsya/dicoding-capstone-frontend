import { useMemo, useState } from 'react'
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
} from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { InputField, SearchInput } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { cn } from '#/lib/utils'
import {
  citiesOptions,
  tenantListFixture,
  tenantStatsFixture,
} from './tenants-fixtures'
import type { TenantStatus } from './tenants-fixtures'

type StatusFilterTab = 'All' | 'Active' | 'Pending setup' | 'Inactive'

const statusBadgeVariantMap: Record<
  TenantStatus,
  'success' | 'warning' | 'danger'
> = {
  Active: 'success',
  'Pending setup': 'warning',
  Inactive: 'danger',
}

export function TenantsPage() {
  const [activeTab, setActiveTab] = useState<StatusFilterTab>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCity, setSelectedCity] = useState('Semua kota')
  const [selectedSort, setSelectedSort] = useState<'newest' | 'name' | 'users'>(
    'newest',
  )
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [actionMenuOpenId, setActionMenuOpenId] = useState<string | null>(null)
  const [copiedTenantId, setCopiedTenantId] = useState<string | null>(null)

  // Filter & sort logic
  const filteredTenants = useMemo(() => {
    let result = [...tenantListFixture]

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
      All: tenantListFixture.length,
      Active: tenantListFixture.filter((t) => t.status === 'Active').length,
      'Pending setup': tenantListFixture.filter(
        (t) => t.status === 'Pending setup',
      ).length,
      Inactive: tenantListFixture.filter((t) => t.status === 'Inactive').length,
    }
  }, [])

  const handleCopyId = (tenantId: string) => {
    void navigator.clipboard.writeText(tenantId)
    setCopiedTenantId(tenantId)
    setTimeout(() => {
      setCopiedTenantId(null)
      setActionMenuOpenId(null)
    }, 1500)
  }

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6">
      {/* Page Head */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-[12px] font-semibold text-muted-foreground">
            Platform <span className="mx-1">/</span> Tenants
          </p>
          <h1 className="text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
            Tenants
          </h1>
          <p className="text-[12px] text-muted-foreground sm:text-[13px]">
            Kelola data restoran, kafe, dan cloud kitchen yang terdaftar di
            platform.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="w-full sm:w-64">
            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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

      {/* Stats Cards (Compact 2x2 on Mobile, 4-col on Desktop) */}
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

      {/* Tenants Container Card */}
      <Card className="overflow-hidden rounded-[var(--radius-2xl)] border-border bg-card shadow-sm">
        {/* Table Toolbar */}
        <div className="flex flex-col justify-between gap-3 border-b border-border p-3 sm:gap-4 sm:p-4 md:flex-row md:items-center">
          {/* Status Tabs (Horizontally scrollable on mobile) */}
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
                  onClick={() => setActiveTab(tab)}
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

          {/* Secondary Filters (2-column on mobile, inline on desktop) */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3">
            <div className="w-full sm:w-38">
              <DropdownField
                label=""
                placeholder="Semua kota"
                options={citiesOptions.map((c) => ({ label: c, value: c }))}
                value={selectedCity}
                onValueChange={(val) => setSelectedCity(val)}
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
          <div className="py-12 text-center text-muted-foreground">
            <Building2 className="mx-auto mb-2 size-8 text-muted-foreground/50" />
            <p className="font-semibold text-foreground">
              Tidak ada tenant yang cocok
            </p>
            <p className="text-[12px]">
              Coba ubah kata kunci pencarian atau reset filter kota/status.
            </p>
          </div>
        ) : (
          <>
            {/* MOBILE VIEW (< md): Card List */}
            <div className="divide-y divide-border md:hidden">
              {filteredTenants.map((tenant) => (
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
                              <button
                                type="button"
                                onClick={() => setActionMenuOpenId(null)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                              >
                                <ExternalLink className="size-3.5 text-muted-foreground" />
                                <span>Lihat detail</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setActionMenuOpenId(null)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                              >
                                <Edit className="size-3.5 text-muted-foreground" />
                                <span>Ubah profil</span>
                              </button>
                              {tenant.status === 'Pending setup' && (
                                <button
                                  type="button"
                                  onClick={() => setActionMenuOpenId(null)}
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
                                  onClick={() => setActionMenuOpenId(null)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-success transition-colors hover:bg-success-soft"
                                >
                                  <RotateCcw className="size-3.5" />
                                  <span>Aktifkan kembali</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setActionMenuOpenId(null)}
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

            {/* DESKTOP & TABLET VIEW (>= md): Full 9-Column Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-border bg-[var(--surface-muted)] text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3 pl-6 pr-4">TENANT</th>
                    <th className="px-4 py-3">CITY</th>
                    <th className="px-4 py-3">TIMEZONE</th>
                    <th className="px-4 py-3">OWNER</th>
                    <th className="px-4 py-3 text-center">USERS</th>
                    <th className="px-4 py-3 text-center">TABLES</th>
                    <th className="px-4 py-3">STATUS</th>
                    <th className="px-4 py-3">CREATED</th>
                    <th className="py-3 pl-4 pr-6 text-right">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredTenants.map((tenant) => (
                    <tr
                      key={tenant.id}
                      className="transition-colors hover:bg-muted/40"
                    >
                      {/* TENANT */}
                      <td className="py-3.5 pl-6 pr-4">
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
                      </td>

                      {/* CITY */}
                      <td className="px-4 py-3.5 font-medium text-foreground">
                        {tenant.city}
                      </td>

                      {/* TIMEZONE */}
                      <td className="px-4 py-3.5 font-medium text-muted-foreground">
                        {tenant.timezone}
                      </td>

                      {/* OWNER */}
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-foreground">
                          {tenant.ownerName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {tenant.ownerEmail}
                        </p>
                      </td>

                      {/* USERS */}
                      <td className="px-4 py-3.5 text-center font-semibold text-foreground">
                        {tenant.usersCount}
                      </td>

                      {/* TABLES */}
                      <td className="px-4 py-3.5 text-center font-semibold text-foreground">
                        {tenant.tablesCount}
                      </td>

                      {/* STATUS */}
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={statusBadgeVariantMap[tenant.status]}
                          showDot={true}
                        >
                          {tenant.status}
                        </Badge>
                      </td>

                      {/* CREATED */}
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {tenant.createdAt}
                      </td>

                      {/* AKSI MENU */}
                      <td className="relative py-3.5 pl-4 pr-6 text-right">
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
                                <button
                                  type="button"
                                  onClick={() => setActionMenuOpenId(null)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                  <ExternalLink className="size-3.5 text-muted-foreground" />
                                  <span>Lihat detail</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActionMenuOpenId(null)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                  <Edit className="size-3.5 text-muted-foreground" />
                                  <span>Ubah profil</span>
                                </button>
                                {tenant.status === 'Pending setup' && (
                                  <button
                                    type="button"
                                    onClick={() => setActionMenuOpenId(null)}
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
                                    onClick={() => setActionMenuOpenId(null)}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-success transition-colors hover:bg-success-soft"
                                  >
                                    <RotateCcw className="size-3.5" />
                                    <span>Aktifkan kembali</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setActionMenuOpenId(null)}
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
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {/* Add Tenant Modal (P05 Placeholder) */}
      <Modal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        title="Tambah Tenant Baru"
        description="Daftarkan entitas restoran atau cabang kafe baru ke dalam Platform Console."
        footer={
          <div className="flex w-full flex-col-reverse justify-end gap-2 sm:flex-row sm:gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => setIsAddModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Simpan & Buat Link Setup
            </Button>
          </div>
        }
      >
        <form
          className="flex flex-col gap-4 py-2"
          onSubmit={(e) => {
            e.preventDefault()
            setIsAddModalOpen(false)
          }}
        >
          <InputField
            label="Nama Tenant / Restoran"
            placeholder="contoh: Fernhouse Eatery & Coffee"
            defaultValue=""
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InputField
              label="Kota"
              placeholder="contoh: Bandung"
              defaultValue=""
              required
            />
            <DropdownField
              label="Zona Waktu"
              options={[
                { label: 'WIB (UTC+7)', value: 'WIB' },
                { label: 'WITA (UTC+8)', value: 'WITA' },
                { label: 'WIT (UTC+9)', value: 'WIT' },
              ]}
              defaultValue="WIB"
            />
          </div>
          <InputField
            label="Nama Lengkap Pemilik (Owner)"
            placeholder="contoh: Rina Anjani"
            defaultValue=""
            required
          />
          <InputField
            label="Email Pemilik (Owner)"
            type="email"
            placeholder="contoh: rina@fernhouse.id"
            defaultValue=""
            helperText="Link aktivasi dan set password akan dikirimkan ke email ini."
            required
          />
        </form>
      </Modal>
    </div>
  )
}
