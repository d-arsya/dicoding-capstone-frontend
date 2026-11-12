import { useState } from 'react'
import type { ReactNode } from 'react'
import type { RowData } from '@tanstack/react-table'
import { flexRender } from '@tanstack/react-table'
import type { LegacyColumnDef } from '@tanstack/react-table/legacy'
import {
  getCoreRowModel,
  getPaginationRowModel,
  useLegacyTable,
} from '@tanstack/react-table/legacy'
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

interface DataTableProps<TData extends RowData> {
  columns: LegacyColumnDef<TData, unknown>[]
  data: TData[]
  pageSize?: number
  itemLabel?: string
  emptyTitle?: string
  emptyDescription?: string
  emptyIcon?: ReactNode
  className?: string
  onRowClick?: (row: TData) => void
  selectedRowId?: string
  getRowId?: (row: TData) => string
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  pageSize = 10,
  itemLabel = 'items',
  emptyTitle = 'Tidak ada data ditemukan',
  emptyDescription,
  emptyIcon,
  className,
  onRowClick,
  selectedRowId,
  getRowId,
}: DataTableProps<TData>) {
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize,
  })

  const table = useLegacyTable({
    data,
    columns,
    state: {
      pagination,
    },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: true,
  })

  const rows = table.getRowModel().rows
  const totalPages = table.getPageCount()
  const currentPage = pagination.pageIndex + 1

  return (
    <div className={cn('flex flex-col', className)}>
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id} colSpan={header.colSpan}>
                  {header.isPlaceholder
                    ? null
                    : (flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      ) as ReactNode)}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-32 text-center">
                <TableEmpty
                  icon={emptyIcon}
                  title={emptyTitle}
                  description={emptyDescription}
                />
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => {
              const rowData = row.original
              const rowKey = getRowId ? getRowId(rowData) : row.id
              const isSelected = selectedRowId && rowKey === selectedRowId

              return (
                <TableRow
                  key={row.id}
                  onClick={() => onRowClick?.(rowData)}
                  data-state={isSelected ? 'selected' : undefined}
                  className={cn(
                    onRowClick ? 'cursor-pointer' : undefined,
                    isSelected ? 'bg-primary-soft/80 font-medium' : undefined,
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {
                        flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        ) as ReactNode
                      }
                    </TableCell>
                  ))}
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>

      {/* Modular Pagination (Pencil P02: Rgjoy) */}
      {data.length > 0 && (
        <TablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={data.length}
          pageSize={pagination.pageSize}
          onPageChange={(p) =>
            setPagination((prev) => ({ ...prev, pageIndex: p - 1 }))
          }
          itemLabel={itemLabel}
        />
      )}
    </div>
  )
}
export type { DataTableProps }
