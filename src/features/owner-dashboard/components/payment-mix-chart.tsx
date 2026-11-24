import { Cell, Pie, PieChart, Tooltip } from 'recharts'
import type { ReportingOverview } from '#/lib/api/reporting'
import { integer, rupiah } from '../reporting-format'

type PaymentMixChartProps = {
  items: ReportingOverview['finance']['paymentBreakdown']
  totalCollected: number
}

const COLORS: Record<string, string> = {
  qris: 'var(--chart-1)',
  cash: 'var(--chart-2)',
}

export function PaymentMixChart({
  items,
  totalCollected,
}: PaymentMixChartProps) {
  const totalOrders = items.reduce((acc, item) => acc + item.orderCount, 0)
  const chartData = items.map((item) => ({
    ...item,
    label: item.method === 'cash' ? 'Tunai' : 'QRIS',
    sharePct:
      totalCollected > 0
        ? Math.round((item.amount / totalCollected) * 1000) / 10
        : 0,
    fill: COLORS[item.method] ?? 'var(--chart-4)',
  }))

  const hasData = totalCollected > 0

  return (
    <div className="space-y-4">
      <div className="relative mx-auto h-44 w-full max-w-[220px]">
        <PieChart
          responsive
          style={{ width: '100%', height: '100%' }}
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        >
          <Pie
            data={
              hasData
                ? chartData
                : [{ label: 'Belum ada', amount: 1, fill: 'var(--muted)' }]
            }
            dataKey="amount"
            nameKey="label"
            innerRadius={54}
            outerRadius={76}
            paddingAngle={hasData ? 3 : 0}
            stroke="none"
            isAnimationActive={false}
          >
            {(hasData
              ? chartData
              : [{ label: 'Belum ada', fill: 'var(--muted)' }]
            ).map((entry) => (
              <Cell key={entry.label} fill={entry.fill} />
            ))}
          </Pie>
          {hasData ? (
            <Tooltip
              isAnimationActive={false}
              content={({ active, payload }) => {
                const row = active
                  ? (payload[0]?.payload as
                      (typeof chartData)[number] | undefined)
                  : undefined
                return row ? (
                  <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-[var(--shadow-soft)]">
                    <p className="font-semibold">
                      {row.label} ({row.sharePct.toLocaleString('id-ID')}%)
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {rupiah.format(row.amount)} ·{' '}
                      {integer.format(row.orderCount)} transaksi
                    </p>
                  </div>
                ) : null
              }}
            />
          ) : null}
        </PieChart>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] text-muted-foreground">Total Order</span>
          <span className="text-lg font-bold">
            {integer.format(totalOrders)}
          </span>
          <span className="text-[10px] text-muted-foreground">Paid</span>
        </div>
      </div>

      <div className="space-y-2.5">
        {chartData.map((item) => (
          <div
            key={item.method}
            className="rounded-xl border border-border/70 bg-muted/40 p-2.5"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-semibold">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: item.fill }}
                />
                {item.label}
              </span>
              <span className="font-bold">{rupiah.format(item.amount)}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{integer.format(item.orderCount)} transaksi</span>
              <span>
                {item.sharePct.toLocaleString('id-ID', {
                  maximumFractionDigits: 1,
                })}
                % dari total diterima
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
