import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowRight,
  Clock,
  Download,
  FileSpreadsheet,
  Store,
  User,
} from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { DateRangePicker } from '#/components/ui/date-range-picker'
import type { DateRange } from '#/components/ui/date-range-picker'
import { DropdownField } from '#/components/ui/dropdown'
import { SearchInput } from '#/components/ui/input'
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
  auditActionFilterOptions,
  auditAdminFilterOptions,
  auditLogEventsFixture,
  auditTenantFilterOptions,
} from './audit-log-fixtures'
import type { AuditActionType, AuditLogEvent } from './audit-log-fixtures'

function getActionBadge(actionType: AuditActionType, label: string) {
  switch (actionType) {
    case 'tenant_deactivate':
    case 'sign_in_failed':
      return (
        <Badge variant="danger" showDot={true}>
          {label}
        </Badge>
      )
    case 'tenant_create':
    case 'tenant_reactivate':
      return (
        <Badge variant="success" showDot={true}>
          {label}
        </Badge>
      )
    case 'password_link':
      return (
        <Badge variant="warning" showDot={true}>
          {label}
        </Badge>
      )
    case 'sign_in':
      return (
        <Badge variant="info" showDot={true}>
          {label}
        </Badge>
      )
    default:
      return (
        <Badge variant="neutral" showDot={false}>
          {label}
        </Badge>
      )
  }
}

export function AuditLogPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDateRange, setSelectedDateRange] = useState<
    DateRange | undefined
  >({
    from: new Date(2026, 10, 9),
    to: new Date(2026, 10, 9),
  })
  const [selectedActionFilter, setSelectedActionFilter] =
    useState('All actions')
  const [selectedAdminFilter, setSelectedAdminFilter] = useState('All admins')
  const [selectedTenantFilter, setSelectedTenantFilter] =
    useState('All tenants')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 6
  const [selectedEventId, setSelectedEventId] = useState<string>(
    auditLogEventsFixture[2]?.id ?? '',
  ) // Defaults to event 3 (Tenant deactivated)
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false)

  // Filtered events
  const filteredEvents = useMemo(() => {
    let result = [...auditLogEventsFixture]

    // Date range filter
    if (selectedDateRange?.from) {
      const eventDate = new Date(2026, 10, 9)
      const from = new Date(
        selectedDateRange.from.getFullYear(),
        selectedDateRange.from.getMonth(),
        selectedDateRange.from.getDate(),
      )
      const to = selectedDateRange.to
        ? new Date(
            selectedDateRange.to.getFullYear(),
            selectedDateRange.to.getMonth(),
            selectedDateRange.to.getDate(),
            23,
            59,
            59,
          )
        : new Date(
            selectedDateRange.from.getFullYear(),
            selectedDateRange.from.getMonth(),
            selectedDateRange.from.getDate(),
            23,
            59,
            59,
          )

      if (eventDate < from || eventDate > to) {
        result = []
      }
    }

    // Action filter
    if (selectedActionFilter !== 'All actions') {
      result = result.filter((e) =>
        e.action.toLowerCase().includes(selectedActionFilter.toLowerCase()),
      )
    }

    // Admin filter
    if (selectedAdminFilter !== 'All admins') {
      result = result.filter((e) => e.actorName === selectedAdminFilter)
    }

    // Tenant filter
    if (selectedTenantFilter !== 'All tenants') {
      result = result.filter((e) => e.targetName === selectedTenantFilter)
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (e) =>
          e.action.toLowerCase().includes(q) ||
          e.actorName.toLowerCase().includes(q) ||
          e.targetName.toLowerCase().includes(q) ||
          (e.targetId && e.targetId.toLowerCase().includes(q)) ||
          e.ip.includes(q),
      )
    }

    return result
  }, [
    selectedDateRange,
    selectedActionFilter,
    selectedAdminFilter,
    selectedTenantFilter,
    searchQuery,
  ])

  const totalPages = Math.ceil(filteredEvents.length / pageSize) || 1

  // Paginated events slice
  const paginatedEvents = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredEvents.slice(start, start + pageSize)
  }, [filteredEvents, currentPage, pageSize])

  const handleSearchChange = (val: string) => {
    setSearchQuery(val)
    setCurrentPage(1)
  }

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setSelectedDateRange(range)
    setCurrentPage(1)
  }

  const handleActionFilterChange = (val: string) => {
    setSelectedActionFilter(val)
    setCurrentPage(1)
  }

  const handleAdminFilterChange = (val: string) => {
    setSelectedAdminFilter(val)
    setCurrentPage(1)
  }

  const handleTenantFilterChange = (val: string) => {
    setSelectedTenantFilter(val)
    setCurrentPage(1)
  }

  // Active selected event
  const selectedEvent = useMemo(() => {
    return (
      auditLogEventsFixture.find((e) => e.id === selectedEventId) ??
      auditLogEventsFixture[0]
    )
  }, [selectedEventId])

  const handleSelectEvent = (event: AuditLogEvent) => {
    setSelectedEventId(event.id)
    setIsMobileDetailOpen(true)
  }

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6">
      {/* Page Head (Pencil P23: HbaVF) */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-[12px] font-semibold text-muted-foreground">
            Platform <span className="mx-1">/</span> Audit log
          </p>
          <h1 className="text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
            Audit log
          </h1>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="w-full sm:w-72">
            <SearchInput
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search action, tenant, IP…"
              aria-label="Cari event log"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => alert('Export CSV diproses')}
            className="w-full shrink-0 gap-2 border-border bg-card shadow-xs sm:w-auto"
          >
            <Download className="size-4 text-muted-foreground" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {/* Filters Bar (Pencil P23: KTxOm) */}
      <div className="no-scrollbar flex items-center gap-3 overflow-x-auto pb-1 sm:pb-0">
        <div className="w-60 shrink-0">
          <DateRangePicker
            value={selectedDateRange}
            onValueChange={handleDateRangeChange}
          />
        </div>

        <div className="w-48 shrink-0">
          <DropdownField
            label=""
            leadingIcon={<Activity className="size-4" />}
            placeholder="All actions"
            options={auditActionFilterOptions.map((opt) => ({
              label: opt,
              value: opt,
            }))}
            value={selectedActionFilter}
            onValueChange={(val) => handleActionFilterChange(val)}
          />
        </div>

        <div className="w-44 shrink-0">
          <DropdownField
            label=""
            leadingIcon={<User className="size-4" />}
            placeholder="All admins"
            options={auditAdminFilterOptions.map((a) => ({
              label: a,
              value: a,
            }))}
            value={selectedAdminFilter}
            onValueChange={(val) => handleAdminFilterChange(val)}
          />
        </div>

        <div className="w-48 shrink-0">
          <DropdownField
            label=""
            leadingIcon={<Store className="size-4" />}
            placeholder="All tenants"
            options={auditTenantFilterOptions.map((t) => ({
              label: t,
              value: t,
            }))}
            value={selectedTenantFilter}
            onValueChange={(val) => handleTenantFilterChange(val)}
          />
        </div>
      </div>

      {/* Main Split Layout: Table on Left, Detail Inspector on Right */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Column: Events Log Table (xl:col-span-7 2xl:col-span-8) */}
        <div className="xl:col-span-7 2xl:col-span-8">
          <Card className="overflow-hidden rounded-[var(--radius-2xl)] border-border bg-card shadow-sm">
            {/* Empty State */}
            {filteredEvents.length === 0 ? (
              <TableEmpty
                icon={
                  <FileSpreadsheet className="size-8 text-muted-foreground/50" />
                }
                title="Tidak ada event audit log yang cocok"
                description="Coba ubah kata kunci pencarian atau sesuaikan filter audit."
              />
            ) : (
              <>
                {/* MOBILE VIEW (< md): Card List */}
                <div className="divide-y divide-border md:hidden">
                  {paginatedEvents.map((event) => {
                    const isSelected = event.id === selectedEventId
                    return (
                      <div
                        key={event.id}
                        onClick={() => handleSelectEvent(event)}
                        className={cn(
                          'flex cursor-pointer flex-col gap-2.5 p-3.5 transition-colors',
                          isSelected
                            ? 'bg-primary-soft/60'
                            : 'hover:bg-muted/40',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[12px] font-bold text-foreground">
                            {event.time}
                          </span>
                          {getActionBadge(event.actionType, event.action)}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[12px]">
                          <div>
                            <p className="font-semibold text-foreground">
                              {event.actorName}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {event.actorRole}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-foreground">
                              {event.targetName}
                            </p>
                            {event.targetId && (
                              <p className="font-mono text-[10px] text-muted-foreground">
                                {event.targetId}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                          <span className="font-mono">{event.ip}</span>
                          <span className="font-semibold text-primary">
                            Lihat detail &rarr;
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* DESKTOP VIEW (>= md): Modular TanStack Base Table */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="py-3 pl-5 pr-3">TIME</TableHead>
                        <TableHead className="px-3 py-3">ACTOR</TableHead>
                        <TableHead className="px-3 py-3">ACTION</TableHead>
                        <TableHead className="px-3 py-3">TARGET</TableHead>
                        <TableHead className="py-3 pl-3 pr-5">IP</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedEvents.map((event) => {
                        const isSelected = event.id === selectedEventId
                        return (
                          <TableRow
                            key={event.id}
                            onClick={() => handleSelectEvent(event)}
                            className={cn(
                              'cursor-pointer transition-colors',
                              isSelected
                                ? 'bg-primary-soft/80 font-medium'
                                : 'hover:bg-muted/40',
                            )}
                          >
                            {/* TIME */}
                            <TableCell className="py-3.5 pl-5 pr-3 font-mono text-[12px] font-bold text-foreground">
                              {event.time}
                            </TableCell>

                            {/* ACTOR */}
                            <TableCell className="px-3 py-3.5">
                              <p className="font-semibold text-foreground">
                                {event.actorName}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {event.actorRole}
                              </p>
                            </TableCell>

                            {/* ACTION */}
                            <TableCell className="px-3 py-3.5">
                              {getActionBadge(event.actionType, event.action)}
                            </TableCell>

                            {/* TARGET */}
                            <TableCell className="px-3 py-3.5">
                              <p className="font-semibold text-foreground">
                                {event.targetName}
                              </p>
                              {event.targetId && (
                                <p className="font-mono text-[11px] text-muted-foreground">
                                  {event.targetId}
                                </p>
                              )}
                            </TableCell>

                            {/* IP */}
                            <TableCell className="py-3.5 pl-3 pr-5 font-mono text-[12px] text-muted-foreground">
                              {event.ip}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* Modular Pagination (Pencil P02: Rgjoy) */}
                <TablePagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredEvents.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  itemLabel="events"
                />
              </>
            )}
          </Card>
        </div>

        {/* Right Column: Event Detail Inspector (Desktop xl:col-span-5 2xl:col-span-4) */}
        <div className="hidden xl:col-span-5 xl:block 2xl:col-span-4">
          <Card className="sticky top-5 rounded-[var(--radius-2xl)] border-border bg-card p-5 shadow-sm">
            <EventDetailContent event={selectedEvent} />
          </Card>
        </div>
      </div>

      {/* Mobile Drawer Modal for Event Details (< xl) */}
      <Modal
        open={isMobileDetailOpen}
        onOpenChange={setIsMobileDetailOpen}
        title="Detail Kejadian Audit"
        footer={
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsMobileDetailOpen(false)}
            className="w-full"
          >
            Tutup
          </Button>
        }
      >
        <EventDetailContent event={selectedEvent} />
      </Modal>
    </div>
  )
}

function EventDetailContent({ event }: { event: AuditLogEvent }) {
  return (
    <div className="flex flex-col gap-5 text-[13px]">
      {/* Title & Timestamp Header */}
      <div className="flex flex-col gap-1 border-b border-border pb-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Event Detail
          </span>
          {getActionBadge(event.actionType, event.action)}
        </div>
        <h3 className="text-[17px] font-bold text-foreground">
          {event.action}
        </h3>
        <p className="flex items-center gap-1.5 font-mono text-[12px] text-muted-foreground">
          <Clock className="size-3.5" />
          <span>{event.timestamp}</span>
        </p>
      </div>

      {/* WHO & WHAT */}
      <div className="flex flex-col gap-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          WHO & WHAT
        </p>

        <div className="rounded-[var(--radius-xl)] bg-[var(--surface-muted)]/60 p-3.5">
          <div className="flex flex-col gap-3">
            <div>
              <span className="text-[11px] text-muted-foreground">Actor</span>
              <p className="font-semibold text-foreground">
                {event.actorName}{' '}
                <span className="font-normal text-muted-foreground">
                  · {event.actorRole}
                </span>
              </p>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground">
                Target Entity
              </span>
              <p className="font-semibold text-foreground">
                {event.targetName}
              </p>
              {event.targetId && (
                <p className="font-mono text-[11px] text-muted-foreground">
                  tenant_id: {event.targetId}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CHANGES DIFF (If any) */}
      {event.changes && event.changes.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            CHANGES
          </p>

          <div className="flex flex-col gap-2 rounded-[var(--radius-xl)] bg-[var(--surface-muted)]/60 p-3.5">
            {event.changes.map((diff) => (
              <div
                key={diff.field}
                className="flex items-center justify-between border-b border-border/40 pb-2 last:border-0 last:pb-0"
              >
                <span className="text-[12px] font-medium text-muted-foreground">
                  {diff.field}
                </span>
                <div className="flex items-center gap-2 text-[12px]">
                  <span className="rounded bg-muted px-2 py-0.5 font-semibold text-muted-foreground line-through">
                    {diff.before}
                  </span>
                  <ArrowRight className="size-3 text-muted-foreground" />
                  <span
                    className={cn(
                      'rounded px-2 py-0.5 font-bold',
                      diff.isDestructive
                        ? 'bg-danger-soft text-danger'
                        : 'bg-success-soft text-success',
                    )}
                  >
                    {diff.after}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTEXT */}
      <div className="flex flex-col gap-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          CONTEXT
        </p>

        <div className="flex flex-col gap-2 rounded-[var(--radius-xl)] bg-[var(--surface-muted)]/60 p-3.5 text-[12px]">
          <div className="flex justify-between">
            <span className="text-muted-foreground">IP & Lokasi</span>
            <span className="font-mono font-medium text-foreground">
              {event.ip} {event.location ? `· ${event.location}` : ''}
            </span>
          </div>

          {event.device && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Device / OS</span>
              <span className="font-medium text-foreground">
                {event.device}
              </span>
            </div>
          )}

          {event.requestId && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Request ID</span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {event.requestId}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
