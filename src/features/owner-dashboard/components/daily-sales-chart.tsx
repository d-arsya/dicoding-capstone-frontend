import { Bar, BarChart, LabelList, Tooltip, XAxis } from 'recharts'
import type { ReportingOverview } from '#/lib/api/reporting'
import { dateOnly, integer, rupiah } from '../reporting-format'

type DailySalesChartProps = {
  points: ReportingOverview['finance']['dailySales']
}

const mutedText = { fontSize: 10, fill: 'var(--muted-foreground)' }

export function DailySalesChart({ points }: DailySalesChartProps) {
  return (
    <figure>
      <div aria-hidden="true" className="overflow-x-auto pb-2">
        <div
          className="h-52 min-w-full"
          style={{ width: `${Math.max(100, points.length * 8)}%` }}
        >
          <BarChart
            responsive
            accessibilityLayer={false}
            data={points}
            margin={{ top: 16, right: 4, bottom: 0, left: 4 }}
            style={{ width: '100%', height: '100%' }}
          >
            <XAxis
              dataKey="date"
              interval={0}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              tick={mutedText}
              tickFormatter={(date: string) => date.slice(8)}
            />
            <Tooltip
              cursor={{ fill: 'var(--muted)' }}
              isAnimationActive={false}
              content={({ active, label }) => {
                const point = active
                  ? points.find((item) => item.date === label)
                  : undefined
                return point ? (
                  <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-[var(--shadow-soft)]">
                    <p className="text-muted-foreground">
                      {dateOnly(point.date)}
                    </p>
                    <p className="mt-0.5 font-semibold">
                      {rupiah.format(point.salesBeforeTax)}
                    </p>
                  </div>
                ) : null
              }}
            />
            <Bar
              dataKey="salesBeforeTax"
              fill="var(--chart-1)"
              radius={[4, 4, 0, 0]}
              maxBarSize={32}
              minPointSize={2}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="paidOrderCount"
                position="top"
                formatter={(count) => count || ''}
                {...mutedText}
              />
            </Bar>
          </BarChart>
        </div>
      </div>
      <table className="sr-only">
        <caption>Grafik penjualan sebelum pajak per hari</caption>
        <thead>
          <tr>
            <th scope="col">Tanggal</th>
            <th scope="col">Transaksi Paid</th>
            <th scope="col">Penjualan sebelum pajak</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.date}>
              <td>{dateOnly(point.date)}</td>
              <td>{integer.format(point.paidOrderCount)}</td>
              <td>{rupiah.format(point.salesBeforeTax)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
