import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { cn } from '#/lib/utils'
import downloadIcon from '../assets/download.svg'
import { ShareBar } from '../components/bar-charts'
import { DashboardCard, DashboardPanel } from '../components/dashboard-card'
import { PeriodSwitch } from '../components/period-switch'
import { formatRupiah } from '../format'
import { financeTodaySnapshot as snapshot } from './finance-fixtures'

/* The finance detail only has a "today" design and data. */
const enabledPeriods = ['today'] as const

const headCell = 'h-auto px-0 py-2 text-[11px] font-medium first:pl-0 last:pr-0'
const bodyCell = 'px-0 py-3 first:pl-0 last:pr-0'

interface LedgerRowProps {
  title: string
  note: string
  value: string
  /** Deduction rows are indented and use regular weight. */
  nested?: boolean
}

function LedgerRow({ title, note, value, nested = false }: LedgerRowProps) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-4 border-b border-border pt-3 pb-[13px]',
        nested && 'pl-6',
      )}
    >
      <div className="flex flex-col gap-0.5">
        <p className={cn(nested ? 'text-[13px]' : 'text-[15px] font-semibold')}>
          {title}
        </p>
        <p className="text-[12px] text-muted-foreground">{note}</p>
      </div>
      <p
        className={cn(
          'whitespace-nowrap',
          nested ? 'text-[15px]' : 'text-[18px] font-semibold',
        )}
      >
        {value}
      </p>
    </div>
  )
}

interface HighlightRowProps {
  title: string
  note: ReactNode
  value: string
  className: string
}

function HighlightRow({ title, note, value, className }: HighlightRowProps) {
  return (
    <div className="py-1">
      <div
        className={cn(
          'flex items-baseline justify-between gap-4 rounded-[var(--radius-lg)] px-4 py-3.5',
          className,
        )}
      >
        <div className="flex flex-col gap-0.5">
          <p className="text-[15px] font-bold">{title}</p>
          <p className="text-[12px]">{note}</p>
        </div>
        <p className="text-[22px] font-bold whitespace-nowrap">{value}</p>
      </div>
    </div>
  )
}

function LedgerCard() {
  return (
    <DashboardCard className="gap-1 px-[18px] py-5 lg:px-7 lg:py-6">
      <h2 className="pb-3 text-[18px] leading-[1.3] font-semibold">
        How today’s numbers are made
      </h2>

      <LedgerRow
        title="Gross sales"
        note={`What guests paid · ${snapshot.paidOrders} paid orders`}
        value={formatRupiah(snapshot.grossSales)}
      />
      <LedgerRow
        nested
        title="− PB1 tax"
        note="Collected for the local government, not your income"
        value={formatRupiah(-snapshot.taxCollected)}
      />

      <HighlightRow
        title="Net revenue"
        note="Order subtotals, before tax"
        value={formatRupiah(snapshot.netRevenue)}
        className="bg-[var(--primary-soft)]"
      />

      <div className="flex flex-col gap-1.5 border-b border-border pt-2.5 pb-[13px] pl-6">
        <p className="text-[12px] font-medium text-muted-foreground">
          Already left out of net revenue
        </p>
        {snapshot.exclusions.map((row) => (
          <div
            key={row.id}
            className="flex justify-between gap-4 text-[13px] whitespace-nowrap"
          >
            <span>{row.label}</span>
            <span className="text-muted-foreground">
              {formatRupiah(row.amount)}
            </span>
          </div>
        ))}
      </div>

      <LedgerRow
        nested
        title="− HPP (cost of what sold)"
        note="Recipe cost × items sold, at each batch’s cost"
        value={formatRupiah(-snapshot.hpp)}
      />

      <HighlightRow
        title="Gross profit"
        note={
          <span className="text-success-foreground">
            {snapshot.grossProfitNote}
          </span>
        }
        value={formatRupiah(snapshot.grossProfit)}
        className="bg-success-soft"
      />

      <p className="text-[12px] leading-[1.45] text-muted-foreground">
        Rent, salaries and utilities aren’t recorded here, so this is not net
        profit.
      </p>
    </DashboardCard>
  )
}

/** Phone stand-in for the five-column tax table. */
function TaxRecapList() {
  const { rows, totals } = snapshot.taxRecap

  return (
    <div className="flex flex-col lg:hidden">
      {rows.map((row) => (
        <div
          key={row.id}
          className="flex flex-col gap-1 border-b border-border py-3"
        >
          <div className="flex items-baseline justify-between gap-3 text-[13px] font-semibold">
            <span>{row.rate}</span>
            <span>{formatRupiah(row.tax)}</span>
          </div>
          <p className="text-[12px] text-muted-foreground">
            {row.window} · {row.orders} orders · {formatRupiah(row.subtotal)}{' '}
            subtotal
          </p>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-3 pt-3 text-[13px] font-bold">
        <span>Total · {totals.orders} orders</span>
        <span>{formatRupiah(totals.tax)}</span>
      </div>
    </div>
  )
}

function TaxRecapPanel() {
  const { taxRecap } = snapshot

  return (
    <DashboardPanel
      title="PB1 tax recap"
      meta={taxRecap.note}
      className="gap-2.5 py-6"
    >
      <div className="hidden lg:block">
        <Table className="table-fixed">
          <TableHeader className="bg-transparent tracking-normal normal-case">
            <TableRow className="hover:bg-transparent">
              <TableHead className={headCell}>Rate</TableHead>
              <TableHead className={headCell}>Orders placed</TableHead>
              <TableHead className={cn(headCell, 'text-right')}>
                Orders
              </TableHead>
              <TableHead className={cn(headCell, 'text-right')}>
                Subtotal
              </TableHead>
              <TableHead className={cn(headCell, 'text-right')}>Tax</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {taxRecap.rows.map((row) => (
              <TableRow key={row.id} className="hover:bg-transparent">
                <TableCell className={cn(bodyCell, 'font-semibold')}>
                  {row.rate}
                </TableCell>
                <TableCell className={bodyCell}>{row.window}</TableCell>
                <TableCell className={cn(bodyCell, 'text-right')}>
                  {row.orders}
                </TableCell>
                <TableCell className={cn(bodyCell, 'text-right')}>
                  {formatRupiah(row.subtotal)}
                </TableCell>
                <TableCell className={cn(bodyCell, 'text-right')}>
                  {formatRupiah(row.tax)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter className="bg-transparent font-bold">
            <TableRow className="hover:bg-transparent">
              <TableCell className={bodyCell}>Total</TableCell>
              <TableCell className={bodyCell} />
              <TableCell className={cn(bodyCell, 'text-right')}>
                {taxRecap.totals.orders}
              </TableCell>
              <TableCell className={cn(bodyCell, 'text-right')}>
                {formatRupiah(taxRecap.totals.subtotal)}
              </TableCell>
              <TableCell className={cn(bodyCell, 'text-right')}>
                {formatRupiah(taxRecap.totals.tax)}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
      <TaxRecapList />
      <p className="text-[12px] text-muted-foreground">
        Each order keeps the rate it was placed with. Voids and refunds reduce
        tax at that same rate.
      </p>
    </DashboardPanel>
  )
}

function HppByCategoryPanel() {
  const largest = Math.max(...snapshot.hppByCategory.map((row) => row.amount))

  return (
    <DashboardPanel title="HPP by category" className="gap-2.5 py-6">
      {snapshot.hppByCategory.map((row) => (
        <div key={row.id} className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[13px] whitespace-nowrap">
            <span>{row.name}</span>
            <span className="font-semibold">{formatRupiah(row.amount)}</span>
          </div>
          <ShareBar ratio={row.amount / largest} />
        </div>
      ))}
    </DashboardPanel>
  )
}

function PurchasesPanel() {
  return (
    <DashboardPanel title="Purchases today" className="gap-2 py-6 lg:flex-1">
      {snapshot.purchases.map((row) => (
        <div
          key={row.id}
          className="flex justify-between gap-3 text-[13px] whitespace-nowrap"
        >
          <span>{row.label}</span>
          <span>{formatRupiah(row.amount)}</span>
        </div>
      ))}
      <p className="text-[12px] text-muted-foreground">
        Purchases add stock. They count as cost only when the ingredients are
        used, through HPP.
      </p>
    </DashboardPanel>
  )
}

export function FinanceDetailPage() {
  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 lg:px-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-[12px] text-muted-foreground">
            <Link to="/dashboard" className="hover:underline">
              Dashboard
            </Link>{' '}
            › Finance detail
          </p>
          <h1 className="text-[22px] leading-[1.2] font-bold tracking-[-0.5px] lg:text-[28px]">
            Finance detail · today
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PeriodSwitch
            value="today"
            enabledPeriods={enabledPeriods}
            onValueChange={() => undefined}
          />
          <Button
            variant="outline"
            className="h-11 gap-2 pr-[21px] pl-[17px] text-[13px]"
          >
            <img src={downloadIcon} alt="" width={18} height={18} />
            Export
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_560px]">
        <LedgerCard />
        <div className="flex flex-col gap-5">
          <TaxRecapPanel />
          <HppByCategoryPanel />
          <PurchasesPanel />
        </div>
      </div>
    </div>
  )
}
