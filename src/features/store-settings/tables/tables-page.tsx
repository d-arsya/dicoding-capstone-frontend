import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { FloatingToast } from '#/components/ui/floating-toast'
import { cn } from '#/lib/utils'
import plusIcon from '../assets/plus-20-light.svg'
import printIcon from '../assets/print-20.svg'
import { SettingsPageHeader } from '../components/settings-page-header'
import { AddTableDialog } from './add-table-dialog'
import { TableCard } from './table-card'
import { tableAreas } from './tables-fixtures'
import type { TableArea } from './tables-fixtures'
import { useTablesStore } from './tables-store'

type AreaFilter = 'All' | TableArea

export function TablesPage() {
  const tables = useTablesStore((state) => state.tables)
  const addTable = useTablesStore((state) => state.addTable)
  const navigate = useNavigate()
  const [filter, setFilter] = useState<AreaFilter>('All')
  const [addOpen, setAddOpen] = useState(false)
  const [added, setAdded] = useState<string | null>(null)

  const printed = tables.filter((table) => table.printed).length
  const unprinted = tables.length - printed
  const visible =
    filter === 'All' ? tables : tables.filter((table) => table.area === filter)
  const filters: readonly AreaFilter[] = ['All', ...tableAreas]
  const countFor = (option: AreaFilter) =>
    option === 'All'
      ? tables.length
      : tables.filter((table) => table.area === option).length

  function open(tableId: string, regenerate = false) {
    void navigate({
      to: '/settings/tables/$tableId',
      params: { tableId },
      search: regenerate ? { regenerate: true } : {},
    })
  }

  function printUnprinted() {
    const first = tables.find((table) => !table.printed)
    if (first) open(first.id)
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <SettingsPageHeader
        crumbs={[{ label: 'Settings' }, { label: 'Tables' }]}
        title="Tables"
        actions={
          <>
            <Button
              variant="outline"
              disabled={unprinted === 0}
              onClick={printUnprinted}
              className="gap-2 pl-[21px]"
            >
              <img src={printIcon} alt="" width={20} height={20} />
              Print Unprinted · {unprinted}
            </Button>
            <Button onClick={() => setAddOpen(true)} className="gap-2 pl-5">
              <img src={plusIcon} alt="" width={20} height={20} />
              Add Table
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div
          role="group"
          aria-label="Filter by area"
          className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto"
        >
          {filters.map((option) => {
            const active = option === filter
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option)}
                className={cn(
                  'h-9 shrink-0 rounded-full px-4 text-[13px] whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/25',
                  active
                    ? 'bg-primary font-semibold text-primary-foreground'
                    : 'border border-border bg-card font-medium hover:bg-muted',
                )}
              >
                {option} · {countFor(option)}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-4 text-[12px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-success"
            />
            {printed} printed
          </span>
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-warning"
            />
            {unprinted} not printed
          </span>
        </div>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {visible.map((table) => (
          <li key={table.id} className="flex [&>*]:w-full">
            <TableCard
              table={table}
              onOpen={() => open(table.id)}
              onRegenerate={() => open(table.id, true)}
            />
          </li>
        ))}
      </ul>

      <AddTableDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        tables={tables}
        onAdd={(input) => {
          const created = addTable(input)
          setAdded(created.name)
        }}
      />
      <FloatingToast
        open={added !== null}
        title={`Table ${added} added`}
        description="Print its QR card and place it on the table."
        onDismiss={() => setAdded(null)}
      />
    </div>
  )
}
