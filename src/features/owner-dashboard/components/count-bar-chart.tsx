import { Bar, BarChart, Tooltip, XAxis } from 'recharts'
import { integer } from '../reporting-format'

export type CountBarPoint = {
  key: string
  /** Label sumbu X yang pendek, mis. "23" atau "14". */
  tick: string
  /** Judul tooltip dan tabel aksesibilitas, mis. "23 Nov 2026" atau "14.00". */
  title: string
  value: number
}

type CountBarChartProps = {
  points: CountBarPoint[]
  caption: string
  valueLabel: string
  /** Muat selebar panel tanpa gulir; label sumbu X ditampilkan tiap `tickEvery`. */
  fit?: boolean | undefined
  tickEvery?: number | undefined
}

const mutedText = { fontSize: 10, fill: 'var(--muted-foreground)' }

/** Grafik batang hitungan (percakapan per hari, pesan per jam), pola `DailySalesChart`. */
export function CountBarChart({
  points,
  caption,
  valueLabel,
  fit = false,
  tickEvery = 1,
}: CountBarChartProps) {
  return (
    <figure>
      <div aria-hidden="true" className="overflow-x-auto pb-2">
        <div
          className="h-44 min-w-full"
          style={{
            width: fit ? '100%' : `${Math.max(100, points.length * 6)}%`,
          }}
        >
          <BarChart
            responsive
            accessibilityLayer={false}
            data={points}
            margin={{ top: 12, right: 4, bottom: 0, left: 4 }}
            style={{ width: '100%', height: '100%' }}
          >
            <XAxis
              dataKey="tick"
              interval={tickEvery - 1}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              tick={mutedText}
            />
            <Tooltip
              cursor={{ fill: 'var(--muted)' }}
              isAnimationActive={false}
              content={({ active, payload }) => {
                const point = active
                  ? (payload[0]?.payload as CountBarPoint | undefined)
                  : undefined
                return point ? (
                  <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-[var(--shadow-soft)]">
                    <p className="text-muted-foreground">{point.title}</p>
                    <p className="mt-0.5 font-semibold">
                      {integer.format(point.value)} {valueLabel}
                    </p>
                  </div>
                ) : null
              }}
            />
            <Bar
              dataKey="value"
              fill="var(--chart-1)"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              minPointSize={2}
              isAnimationActive={false}
            />
          </BarChart>
        </div>
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {points.map((point) => (
            <tr key={point.key}>
              <th scope="row">{point.title}</th>
              <td>
                {integer.format(point.value)} {valueLabel}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
