import { useMemo, useState } from 'react'
import {
  Check,
  Crown,
  Edit,
  Eye,
  KeyRound,
  MoreHorizontal,
  RotateCcw,
  Shield,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { InputField, SearchInput } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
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
  adminListFixture,
  roleOptions,
  roleStatsFixture,
} from './admins-fixtures'
import type { AdminRole, AdminStatus } from './admins-fixtures'

type StatusFilterTab = 'All' | 'Active' | 'Invited' | 'Suspended'

const roleBadgeVariantMap: Record<AdminRole, 'accent' | 'info' | 'neutral'> = {
  'Super Admin': 'accent',
  Admin: 'info',
  Viewer: 'neutral',
}

const statusBadgeVariantMap: Record<
  AdminStatus,
  'success' | 'warning' | 'danger'
> = {
  Active: 'success',
  Invited: 'warning',
  Suspended: 'danger',
}

function getRoleIcon(role: AdminRole) {
  switch (role) {
    case 'Super Admin':
      return {
        icon: Crown,
        wrapperClass: 'bg-[var(--secondary-soft)] text-secondary',
      }
    case 'Admin':
      return {
        icon: Shield,
        wrapperClass: 'bg-[var(--info-soft)] text-info',
      }
    case 'Viewer':
      return {
        icon: Eye,
        wrapperClass: 'bg-[var(--surface-muted)] text-muted-foreground',
      }
  }
}

export function PlatformAdminsPage() {
  const [activeTab, setActiveTab] = useState<StatusFilterTab>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedRole, setSelectedRole] = useState('Semua role')
  const [selectedSort, setSelectedSort] = useState<'newest' | 'name'>('newest')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 5
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [actionMenuOpenId, setActionMenuOpenId] = useState<string | null>(null)

  // Filter & sort
  const filteredAdmins = useMemo(() => {
    let result = [...adminListFixture]

    // Status filter
    if (activeTab !== 'All') {
      result = result.filter((item) => item.status === activeTab)
    }

    // Role filter
    if (selectedRole !== 'Semua role') {
      result = result.filter((item) => item.role === selectedRole)
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.email.toLowerCase().includes(q),
      )
    }

    // Sort
    result.sort((a, b) => {
      if (selectedSort === 'name') {
        return a.name.localeCompare(b.name)
      }
      return 0
    })

    return result
  }, [activeTab, selectedRole, searchQuery, selectedSort])

  const totalPages = Math.ceil(filteredAdmins.length / pageSize) || 1

  // Paginated admins slice
  const paginatedAdmins = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredAdmins.slice(start, start + pageSize)
  }, [filteredAdmins, currentPage, pageSize])

  const handleTabChange = (tab: StatusFilterTab) => {
    setActiveTab(tab)
    setCurrentPage(1)
  }

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  const handleRoleChange = (role: string) => {
    setSelectedRole(role)
    setCurrentPage(1)
  }

  const tabCounts = useMemo(() => {
    return {
      All: adminListFixture.length,
      Active: adminListFixture.filter((a) => a.status === 'Active').length,
      Invited: adminListFixture.filter((a) => a.status === 'Invited').length,
      Suspended: adminListFixture.filter((a) => a.status === 'Suspended')
        .length,
    }
  }, [])

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6">
      {/* Page Head (Pencil P22: TqTjg) */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-[12px] font-semibold text-muted-foreground">
            Platform <span className="mx-1">/</span> Platform admins
          </p>
          <h1 className="text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
            Platform admins
          </h1>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="w-full sm:w-72">
            <SearchInput
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search name or email"
              aria-label="Cari administrator"
            />
          </div>
          <Button
            type="button"
            variant="primary"
            onClick={() => setIsInviteModalOpen(true)}
            className="w-full shrink-0 gap-2 shadow-sm sm:w-auto"
          >
            <UserPlus className="size-4" />
            <span>Invite admin</span>
          </Button>
        </div>
      </div>

      {/* Role Metric Cards (Pencil P22: c9DF1 Roles) */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
        {roleStatsFixture.map((item) => {
          const { icon: RoleIcon, wrapperClass } = getRoleIcon(item.role)
          return (
            <Card
              key={item.role}
              className="rounded-[var(--radius-2xl)] border-border bg-card shadow-sm transition-all hover:border-[var(--border-strong)]"
            >
              <CardContent className="flex items-center gap-3 p-4 sm:p-4.5">
                <div
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-full',
                    wrapperClass,
                  )}
                >
                  <RoleIcon className="size-[18px]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-bold text-foreground">
                      {item.role}
                    </span>
                    <span className="text-[12px] font-semibold text-muted-foreground">
                      {item.count}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug text-muted-foreground sm:text-[12px]">
                    {item.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Admins Table Container */}
      <Card className="overflow-hidden rounded-[var(--radius-2xl)] border-border bg-card shadow-sm">
        {/* Table Toolbar */}
        <div className="flex flex-col justify-between gap-3 border-b border-border p-3 sm:gap-4 sm:p-4 md:flex-row md:items-center">
          {/* Status Tabs (Horizontally scrollable on mobile) */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:gap-2 sm:pb-0">
            {(
              ['All', 'Active', 'Invited', 'Suspended'] as StatusFilterTab[]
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
                placeholder="Semua role"
                options={roleOptions.map((r) => ({ label: r, value: r }))}
                value={selectedRole}
                onValueChange={(val) => handleRoleChange(val)}
              />
            </div>
            <div className="w-full sm:w-34">
              <DropdownField
                label=""
                placeholder="Urutkan"
                options={[
                  { label: 'Terbaru', value: 'newest' },
                  { label: 'Nama (A-Z)', value: 'name' },
                ]}
                value={selectedSort}
                onValueChange={(val) =>
                  setSelectedSort(val as 'newest' | 'name')
                }
              />
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filteredAdmins.length === 0 ? (
          <TableEmpty
            icon={<Users className="size-8 text-muted-foreground/50" />}
            title="Tidak ada administrator yang cocok"
            description="Coba ubah kata kunci pencarian atau reset filter role/status."
          />
        ) : (
          <>
            {/* MOBILE VIEW (< md): Card List */}
            <div className="divide-y divide-border md:hidden">
              {paginatedAdmins.map((admin) => (
                <div key={admin.id} className="flex flex-col gap-3 p-4">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-[13px] font-bold text-primary">
                        {admin.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold text-foreground">
                          {admin.name}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {admin.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={roleBadgeVariantMap[admin.role]}
                        showDot={false}
                      >
                        {admin.role}
                      </Badge>
                      <Badge
                        variant={statusBadgeVariantMap[admin.status]}
                        showDot={true}
                      >
                        {admin.status}
                      </Badge>
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="grid grid-cols-2 gap-2 rounded-[var(--radius-lg)] bg-[var(--surface-muted)]/50 p-2.5 text-[11px]">
                    <div>
                      <span className="text-muted-foreground">
                        2-Step Verif:
                      </span>
                      <p className="font-semibold text-foreground">
                        {admin.twoStep === 'On' ? (
                          <span className="font-semibold text-success">
                            Aktif
                          </span>
                        ) : admin.twoStep === 'Off' ? (
                          <span className="text-muted-foreground">
                            Nonaktif
                          </span>
                        ) : (
                          '—'
                        )}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">
                        Ditambahkan:
                      </span>
                      <p className="font-semibold text-foreground">
                        {admin.addedDate}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">
                        Terakhir Masuk:
                      </span>
                      <p className="font-semibold text-foreground">
                        {admin.lastSignIn}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end pt-1">
                    <div className="relative">
                      <button
                        type="button"
                        aria-label={`Aksi untuk ${admin.name}`}
                        onClick={() =>
                          setActionMenuOpenId(
                            actionMenuOpenId === admin.id ? null : admin.id,
                          )
                        }
                        className="flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <MoreHorizontal className="size-3.5" />
                        <span>Aksi</span>
                      </button>

                      {actionMenuOpenId === admin.id && (
                        <>
                          <div
                            className="fixed inset-0 z-40"
                            onClick={() => setActionMenuOpenId(null)}
                          />
                          <div className="absolute right-0 top-8 z-50 w-48 rounded-[var(--radius-xl)] border border-border bg-card p-1.5 shadow-[var(--shadow-elevated)]">
                            <button
                              type="button"
                              onClick={() => setActionMenuOpenId(null)}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                            >
                              <Edit className="size-3.5 text-muted-foreground" />
                              <span>Ubah role</span>
                            </button>
                            {admin.status === 'Invited' && (
                              <button
                                type="button"
                                onClick={() => setActionMenuOpenId(null)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                              >
                                <KeyRound className="size-3.5 text-amber-500" />
                                <span>Kirim ulang undangan</span>
                              </button>
                            )}
                            <div className="my-1 border-t border-border" />
                            {admin.status === 'Suspended' ? (
                              <button
                                type="button"
                                onClick={() => setActionMenuOpenId(null)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-success transition-colors hover:bg-success-soft"
                              >
                                <RotateCcw className="size-3.5" />
                                <span>Aktifkan akun</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setActionMenuOpenId(null)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-danger transition-colors hover:bg-danger-soft"
                              >
                                <UserX className="size-3.5" />
                                <span>Suspend admin</span>
                              </button>
                            )}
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
                    <TableHead className="py-3 pl-6 pr-4">ADMIN</TableHead>
                    <TableHead className="px-4 py-3">ROLE</TableHead>
                    <TableHead className="px-4 py-3 text-center">
                      2-STEP
                    </TableHead>
                    <TableHead className="px-4 py-3">STATUS</TableHead>
                    <TableHead className="px-4 py-3">LAST SIGN-IN</TableHead>
                    <TableHead className="px-4 py-3">ADDED</TableHead>
                    <TableHead className="py-3 pl-4 pr-6 text-right">
                      AKSI
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedAdmins.map((admin) => (
                    <TableRow key={admin.id}>
                      {/* ADMIN */}
                      <TableCell className="py-3.5 pl-6 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft font-bold text-primary">
                            {admin.initials}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-foreground">
                              {admin.name}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {admin.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      {/* ROLE */}
                      <TableCell className="px-4 py-3.5">
                        <Badge
                          variant={roleBadgeVariantMap[admin.role]}
                          showDot={false}
                        >
                          {admin.role}
                        </Badge>
                      </TableCell>

                      {/* 2-STEP */}
                      <TableCell className="px-4 py-3.5 text-center font-medium">
                        {admin.twoStep === 'On' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-success">
                            <Check className="size-3.5" /> On
                          </span>
                        ) : admin.twoStep === 'Off' ? (
                          <span className="font-medium text-muted-foreground">
                            Off
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      {/* STATUS */}
                      <TableCell className="px-4 py-3.5">
                        <Badge
                          variant={statusBadgeVariantMap[admin.status]}
                          showDot={true}
                        >
                          {admin.status}
                        </Badge>
                      </TableCell>

                      {/* LAST SIGN-IN */}
                      <TableCell className="px-4 py-3.5 text-muted-foreground">
                        {admin.lastSignIn}
                      </TableCell>

                      {/* ADDED */}
                      <TableCell className="px-4 py-3.5 text-muted-foreground">
                        {admin.addedDate}
                      </TableCell>

                      {/* AKSI */}
                      <TableCell className="relative py-3.5 pl-4 pr-6 text-right">
                        <button
                          type="button"
                          aria-label={`Aksi untuk ${admin.name}`}
                          onClick={() =>
                            setActionMenuOpenId(
                              actionMenuOpenId === admin.id ? null : admin.id,
                            )
                          }
                          className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <MoreHorizontal className="size-4" />
                        </button>

                        {actionMenuOpenId === admin.id && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setActionMenuOpenId(null)}
                            />
                            <div className="absolute right-6 top-12 z-50 w-48 rounded-[var(--radius-xl)] border border-border bg-card p-1.5 shadow-[var(--shadow-elevated)]">
                              <button
                                type="button"
                                onClick={() => setActionMenuOpenId(null)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                              >
                                <Edit className="size-3.5 text-muted-foreground" />
                                <span>Ubah role</span>
                              </button>
                              {admin.status === 'Invited' && (
                                <button
                                  type="button"
                                  onClick={() => setActionMenuOpenId(null)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                  <KeyRound className="size-3.5 text-amber-500" />
                                  <span>Kirim ulang undangan</span>
                                </button>
                              )}
                              <div className="my-1 border-t border-border" />
                              {admin.status === 'Suspended' ? (
                                <button
                                  type="button"
                                  onClick={() => setActionMenuOpenId(null)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-success transition-colors hover:bg-success-soft"
                                >
                                  <RotateCcw className="size-3.5" />
                                  <span>Aktifkan akun</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setActionMenuOpenId(null)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[12px] font-medium text-danger transition-colors hover:bg-danger-soft"
                                >
                                  <UserX className="size-3.5" />
                                  <span>Suspend admin</span>
                                </button>
                              )}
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
              totalItems={filteredAdmins.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              itemLabel="admins"
            />
          </>
        )}
      </Card>

      {/* Invite Admin Modal */}
      <Modal
        open={isInviteModalOpen}
        onOpenChange={setIsInviteModalOpen}
        title="Undang Administrator Baru"
        description="Undang anggota tim baru untuk mengelola platform Banyu Bening."
        footer={
          <div className="flex w-full flex-col-reverse justify-end gap-2 sm:flex-row sm:gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsInviteModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => setIsInviteModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Kirim Undangan
            </Button>
          </div>
        }
      >
        <form
          className="flex flex-col gap-4 py-2"
          onSubmit={(e) => {
            e.preventDefault()
            setIsInviteModalOpen(false)
          }}
        >
          <InputField
            label="Nama Lengkap"
            placeholder="contoh: Bima Santoso"
            defaultValue=""
            required
          />
          <InputField
            label="Email Serva / Perusahaan"
            type="email"
            placeholder="contoh: bima.santoso@serva.id"
            defaultValue=""
            helperText="Tautan pendaftaran awal akan dikirimkan ke email ini."
            required
          />
          <DropdownField
            label="Role & Izin Akses"
            options={[
              {
                label: 'Super Admin — Akses penuh mengelola admin & tenant',
                value: 'Super Admin',
              },
              {
                label: 'Admin — Mengelola tenant, izin edit & buat',
                value: 'Admin',
              },
              {
                label: 'Viewer — Hanya baca data tenant & audit log',
                value: 'Viewer',
              },
            ]}
            defaultValue="Admin"
          />
        </form>
      </Modal>
    </div>
  )
}
