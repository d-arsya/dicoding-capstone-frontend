import { useId, useMemo, useState } from 'react'
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ReportingAssistant } from '#/lib/api/reporting'
import { cn } from '#/lib/utils'
import { dateOnly, integer, percent, seconds, usd } from '../reporting-format'

const mutedText = { fontSize: 10, fill: 'var(--muted-foreground)' }

type DailyMode = 'funnel_trend' | 'items_added' | 'cost_trend'

export function AssistantDailyTrendChart({
  daily,
}: {
  daily: ReportingAssistant['daily']
}) {
  const [mode, setMode] = useState<DailyMode>('funnel_trend')
  const gradId = useId()

  const summary = useMemo(() => {
    const totalConv = daily.reduce((a, d) => a + d.conversations, 0)
    const totalOrders = daily.reduce((a, d) => a + d.sessionsWithOrder, 0)
    const totalItems = daily.reduce((a, d) => a + d.itemsAdded, 0)
    const activeDays = daily.filter((d) => d.conversations > 0).length
    const peakDay =
      [...daily].sort((a, b) => b.conversations - a.conversations)[0] ?? null
    return {
      avgConvPerDay:
        daily.length > 0 ? Math.round((totalConv / daily.length) * 10) / 10 : 0,
      avgItemsPerConv:
        totalConv > 0 ? Math.round((totalItems / totalConv) * 10) / 10 : 0,
      activeDays,
      peakDay,
      totalOrders,
    }
  }, [daily])

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded-xl bg-muted p-1 text-xs"
          role="group"
          aria-label="Mode grafik tren harian asisten AI"
        >
          {(
            [
              ['funnel_trend', 'Percakapan & Order'],
              ['items_added', 'Item Masuk Keranjang'],
              ['cost_trend', 'Biaya LLM ($)']
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={cn(
                'rounded-lg px-2.5 py-1 font-medium transition-colors',
                mode === key
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {mode === 'funnel_trend' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" />
                Sesi Percakapan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-success" />
                Berakhir Pesanan
              </span>
            </>
          ) : mode === 'items_added' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-secondary" />
                Item Ditambahkan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" />
                Pesan Pelanggan
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-info" />
              Estimasi Biaya Token Harian (USD)
            </span>
          )}
        </div>
      </div>

      <div aria-hidden="true" className="overflow-x-auto pb-2">
        <div
          className="h-56 min-w-full"
          style={{ width: `${Math.max(100, daily.length * 4.5)}%` }}
        >
          <ComposedChart
            responsive
            accessibilityLayer={false}
            data={daily}
            margin={{ top: 14, right: 8, bottom: 0, left: 0 }}
            style={{ width: '100%', height: '100%' }}
          >
            <defs>
              <linearGradient
                id={`${gradId}-conv`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor="var(--chart-1)"
                  stopOpacity={0.3}
                />
                <stop
                  offset="95%"
                  stopColor="var(--chart-1)"
                  stopOpacity={0.02}
                />
              </linearGradient>
              <linearGradient
                id={`${gradId}-cost`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor="var(--chart-4)"
                  stopOpacity={0.32}
                />
                <stop
                  offset="95%"
                  stopColor="var(--chart-4)"
                  stopOpacity={0.02}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--border)"
            />
            <XAxis
              dataKey="date"
              interval={daily.length > 14 ? 1 : 0}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              tick={mutedText}
              tickFormatter={(d: string) =>
                daily.length === 1 ? dateOnly(d) : `${d.slice(8)}/${d.slice(5, 7)}`
              }
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={mutedText}
              width={44}
              tickFormatter={(v: number) =>
                mode === 'cost_trend' ? usd.format(v) : integer.format(v)
              }
            />
            <Tooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
              isAnimationActive={false}
              content={({ active, label }) => {
                const pt = active
                  ? daily.find((item) => item.date === label)
                  : undefined
                return pt ? (
                  <div className="min-w-48 space-y-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs shadow-[var(--shadow-soft)]">
                    <p className="font-semibold text-foreground">
                      {dateOnly(pt.date)}
                    </p>
                    <div className="space-y-1 border-t border-border/70 pt-1.5">
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Percakapan</span>
                        <span className="font-semibold">
                          {integer.format(pt.conversations)} sesi
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">
                          Pesan Pelanggan
                        </span>
                        <span className="font-semibold">
                          {integer.format(pt.messages)} pesan
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">
                          Item ke Keranjang
                        </span>
                        <span className="font-semibold text-secondary-foreground">
                          {integer.format(pt.itemsAdded)} item
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">
                          Berakhir Order
                        </span>
                        <span className="font-semibold text-success-foreground">
                          {integer.format(pt.sessionsWithOrder)} order
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Biaya LLM</span>
                        <span className="font-semibold">
                          {usd.format(pt.costUsd)}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null
              }}
            />

            {mode === 'funnel_trend' ? (
              daily.length === 1 ? (
                <>
                  <Bar
                    dataKey="conversations"
                    fill="var(--chart-1)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="sessionsWithOrder"
                    fill="var(--chart-3)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                    isAnimationActive={false}
                  />
                </>
              ) : (
                <>
                  <Area
                    type="monotone"
                    dataKey="conversations"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    fill={`url(#${gradId}-conv)`}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="sessionsWithOrder"
                    stroke="var(--chart-3)"
                    strokeWidth={2.2}
                    dot={{ r: 2.5, fill: 'var(--chart-3)' }}
                    isAnimationActive={false}
                  />
                </>
              )
            ) : mode === 'items_added' ? (
              <>
                <Bar
                  dataKey="itemsAdded"
                  fill="var(--chart-2)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="messages"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={{ r: 2, fill: 'var(--chart-1)' }}
                  isAnimationActive={false}
                />
              </>
            ) : (
              <Area
                type="monotone"
                dataKey="costUsd"
                stroke="var(--chart-4)"
                strokeWidth={2.5}
                fill={`url(#${gradId}-cost)`}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted/60 px-3 py-2 text-xs">
        <div>
          <p className="text-muted-foreground">Rata-rata sesi/hari</p>
          <p className="mt-0.5 font-semibold">
            {summary.avgConvPerDay.toLocaleString('id-ID')} sesi
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Intensitas keranjang</p>
          <p className="mt-0.5 font-semibold">
            {summary.avgItemsPerConv.toLocaleString('id-ID')} item / sesi
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Hari puncak trafik AI</p>
          <p className="mt-0.5 font-semibold">
            {summary.peakDay && summary.peakDay.conversations > 0
              ? `${dateOnly(summary.peakDay.date)} (${summary.peakDay.conversations} sesi)`
              : '–'}
          </p>
        </div>
      </div>
    </figure>
  )
}

export function AssistantHourlyLoadChart({
  hourly,
}: {
  hourly: ReportingAssistant['hourly']
}) {
  const points = useMemo(
    () =>
      hourly.map((value, hour) => {
        const isLunchPeak = hour >= 11 && hour <= 14
        const isDinnerPeak = hour >= 18 && hour <= 21
        const zone = isLunchPeak
          ? 'Peak Makan Siang'
          : isDinnerPeak
            ? 'Peak Makan Malam'
            : hour >= 7 && hour <= 22
              ? 'Jam Operasional Normal'
              : 'Luar Jam Operasional'
        const fill =
          isLunchPeak || isDinnerPeak
            ? 'var(--chart-2)'
            : hour >= 7 && hour <= 22
              ? 'var(--chart-1)'
              : 'var(--muted-foreground)'
        return {
          hour,
          tick: String(hour).padStart(2, '0'),
          title: `${String(hour).padStart(2, '0')}.00–${String(hour).padStart(2, '0')}.59 WIB`,
          value,
          zone,
          fill,
        }
      }),
    [hourly],
  )

  const totalMessages = hourly.reduce((a, b) => a + b, 0)
  const peakPoint =
    [...points].sort((a, b) => b.value - a.value)[0] ?? null
  const lunchShare =
    totalMessages > 0
      ? Math.round(
          (points
            .filter((p) => p.hour >= 11 && p.hour <= 14)
            .reduce((a, p) => a + p.value, 0) /
            totalMessages) *
            100,
        )
      : 0
  const dinnerShare =
    totalMessages > 0
      ? Math.round(
          (points
            .filter((p) => p.hour >= 18 && p.hour <= 21)
            .reduce((a, p) => a + p.value, 0) /
            totalMessages) *
            100,
        )
      : 0

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-secondary" />
            Jam Sibuk (11–14 &amp; 18–21)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary" />
            Jam Normal
          </span>
        </div>
        {peakPoint && peakPoint.value > 0 ? (
          <span className="font-semibold text-foreground">
            Puncak: {peakPoint.title} ({integer.format(peakPoint.value)} pesan)
          </span>
        ) : null}
      </div>

      <div aria-hidden="true" className="h-52 w-full">
        <BarChart
          responsive
          accessibilityLayer={false}
          data={points}
          margin={{ top: 10, right: 4, bottom: 0, left: 0 }}
          style={{ width: '100%', height: '100%' }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--border)"
          />
          <XAxis
            dataKey="tick"
            interval={2}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
            tick={mutedText}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={mutedText}
            width={32}
          />
          <Tooltip
            cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const pt = active
                ? (payload[0]?.payload as (typeof points)[number] | undefined)
                : undefined
              return pt ? (
                <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-[var(--shadow-soft)]">
                  <p className="font-semibold">{pt.title}</p>
                  <p className="text-[11px] text-muted-foreground">{pt.zone}</p>
                  <p className="mt-1 font-bold">
                    {integer.format(pt.value)} pesan pelanggan
                  </p>
                </div>
              ) : null
            }}
          />
          <Bar
            dataKey="value"
            radius={[4, 4, 0, 0]}
            maxBarSize={22}
            minPointSize={2}
            isAnimationActive={false}
          >
            {points.map((entry) => (
              <Cell key={entry.tick} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/60 px-3 py-2 text-xs">
        <div>
          <p className="text-muted-foreground">Beban Jam Makan Siang (11–14)</p>
          <p className="mt-0.5 font-semibold">{lunchShare}% dari total pesan</p>
        </div>
        <div>
          <p className="text-muted-foreground">Beban Jam Makan Malam (18–21)</p>
          <p className="mt-0.5 font-semibold">
            {dinnerShare}% dari total pesan
          </p>
        </div>
      </div>
    </figure>
  )
}

export function AssistantConversionFunnel({
  totals,
}: {
  totals: ReportingAssistant['totals']
}) {
  const quickReplyPct =
    totals.messages > 0
      ? Math.round((totals.quickReplyMessages / totals.messages) * 100)
      : 0
  const avgItemsPerSession =
    totals.conversations > 0
      ? (totals.itemsAdded / totals.conversations).toLocaleString('id-ID', {
          maximumFractionDigits: 1,
        })
      : '0'

  const stages = [
    {
      label: '1. Total Pesan Pelanggan',
      value: totals.messages,
      unitLabel: 'pesan',
      subtext: `${integer.format(totals.quickReplyMessages)} pesan (${quickReplyPct}%) via Tombol Cepat`,
      pct: 100,
      color: 'var(--chart-4)',
    },
    {
      label: '2. Sesi Percakapan Aktif',
      value: totals.conversations,
      unitLabel: 'sesi',
      subtext:
        totals.conversations > 0
          ? `Rata-rata ${(totals.messages / totals.conversations).toLocaleString('id-ID', { maximumFractionDigits: 1 })} giliran chat per sesi`
          : 'Belum ada sesi',
      pct:
        totals.messages > 0
          ? Math.min(
              100,
              Math.max(
                18,
                Math.round((totals.conversations / totals.messages) * 100),
              ),
            )
          : 0,
      color: 'var(--chart-1)',
    },
    {
      label: '3. Item Masuk Keranjang via AI',
      value: totals.itemsAdded,
      unitLabel: 'porsi',
      subtext: `Rata-rata ${avgItemsPerSession} item ditambahkan per sesi chat`,
      pct:
        totals.conversations > 0
          ? Math.min(
              100,
              Math.max(
                24,
                Math.round(
                  (Math.min(totals.itemsAdded, totals.conversations) /
                    totals.conversations) *
                    100,
                ),
              ),
            )
          : 0,
      color: 'var(--chart-2)',
    },
    {
      label: '4. Sesi Berakhir Pesanan (Converted)',
      value: totals.sessionsWithOrder,
      unitLabel: 'order',
      subtext: `Tingkat Konversi Akhir: ${percent(totals.conversionBps)}`,
      pct:
        totals.conversionBps !== null
          ? Math.max(12, Math.round(totals.conversionBps / 100))
          : 0,
      color: 'var(--chart-3)',
    },
  ]

  return (
    <div className="space-y-3">
      {stages.map((stage) => (
        <div
          key={stage.label}
          className="space-y-1.5 rounded-xl border border-border/70 bg-muted/30 p-2.5"
        >
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-semibold">{stage.label}</span>
            <span className="font-bold">
              {integer.format(stage.value)} {stage.unitLabel}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${stage.value > 0 ? stage.pct : 0}%`,
                backgroundColor: stage.color,
              }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground">{stage.subtext}</p>
        </div>
      ))}
    </div>
  )
}

export function AssistantLatencyReliabilityPanel({
  totals,
}: {
  totals: ReportingAssistant['totals']
}) {
  const completedTurns = Math.max(
    0,
    totals.messages - totals.failedTurns - totals.abortedTurns,
  )
  const successRatePct =
    totals.messages > 0
      ? Math.round((completedTurns / totals.messages) * 1000) / 10
      : 100

  // Target SLA: TTFT < 1500ms, Full Turn < 3500ms
  const maxGaugeMs = Math.max(
    4000,
    totals.firstTextP95Ms ?? 0,
    totals.turnP95Ms ?? 0,
  )
  const latencyBars = [
    {
      label: 'TTFT Median (p50)',
      ms: totals.firstTextP50Ms,
      target: 'Target < 1,0 dtk',
      color: 'var(--chart-3)',
    },
    {
      label: 'TTFT Persentil 95 (p95)',
      ms: totals.firstTextP95Ms,
      target: 'Target < 2,0 dtk',
      color: 'var(--chart-1)',
    },
    {
      label: 'Full Turn Persentil 95 (p95)',
      ms: totals.turnP95Ms,
      target: 'Target < 3,5 dtk',
      color: 'var(--chart-2)',
    },
  ]

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-muted-foreground">
            Distribusi Persentil Latensi Respons (SLA)
          </span>
          <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success-foreground">
            Reliabilitas {successRatePct.toLocaleString('id-ID')}%
          </span>
        </div>
        {latencyBars.map((bar) => {
          const widthPct =
            bar.ms !== null
              ? Math.min(100, Math.max(8, Math.round((bar.ms / maxGaugeMs) * 100)))
              : 0
          return (
            <div key={bar.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>{bar.label}</span>
                <span className="font-bold">{seconds(bar.ms)}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: bar.color,
                  }}
                />
              </div>
              <p className="text-right text-[10px] text-muted-foreground">
                {bar.target}
              </p>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl border border-border/70 bg-muted/40 p-2.5 text-center text-xs">
        <div>
          <p className="text-[11px] text-muted-foreground">Selesai</p>
          <p className="mt-0.5 font-bold text-success-foreground">
            {integer.format(completedTurns)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-muted-foreground">Terputus</p>
          <p className="mt-0.5 font-bold">{integer.format(totals.abortedTurns)}</p>
        </div>
        <div>
          <p className="text-[11px] text-muted-foreground">Gagal</p>
          <p className="mt-0.5 font-bold text-warning-foreground">
            {integer.format(totals.failedTurns)} ({percent(totals.failureBps)})
          </p>
        </div>
      </div>
    </div>
  )
}

export function AssistantTokenEconomicsPanel({
  totals,
}: {
  totals: ReportingAssistant['totals']
}) {
  const totalTokens = totals.tokensIn + totals.tokensOut
  const inSharePct =
    totalTokens > 0 ? Math.round((totals.tokensIn / totalTokens) * 100) : 0
  const outSharePct = totalTokens > 0 ? 100 - inSharePct : 0
  const avgTokensPerMsg =
    totals.messages > 0 ? Math.round(totalTokens / totals.messages) : 0
  const costPerOrder =
    totals.sessionsWithOrder > 0
      ? totals.costUsd / totals.sessionsWithOrder
      : 0

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            Rasio Token Input ({inSharePct}%) vs Output ({outSharePct}%)
          </span>
          <span className="font-bold">{integer.format(totalTokens)} token</span>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${inSharePct}%` }}
            title={`Token Masuk: ${integer.format(totals.tokensIn)}`}
          />
          <div
            className="h-full bg-secondary transition-all"
            style={{ width: `${outSharePct}%` }}
            title={`Token Keluar: ${integer.format(totals.tokensOut)}`}
          />
        </div>
        <div className="flex justify-between text-[11px] text-muted-foreground">
          <span>Input: {integer.format(totals.tokensIn)} tok</span>
          <span>Output: {integer.format(totals.tokensOut)} tok</span>
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-border/70 bg-muted/30 p-3 text-xs">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Rata-rata token / pesan</span>
          <span className="font-semibold">
            {integer.format(avgTokensPerMsg)} token
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            Biaya akuisisi AI / order (CAC)
          </span>
          <span className="font-semibold">{usd.format(costPerOrder)}</span>
        </div>
        <div className="flex justify-between border-t border-border/70 pt-2">
          <span className="font-bold">Total Estimasi Biaya LLM</span>
          <span className="text-sm font-bold text-primary">
            {usd.format(totals.costUsd)}
          </span>
        </div>
      </div>
    </div>
  )
}
