import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { useIngredients, useInventoryForecast } from '#/hooks/use-inventory'
import type {
  Ingredient,
  Purchase,
  StockBatch,
  StockOpname,
} from '#/lib/api/inventory'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import { formatDate, unitLabels } from '../inventory-format'

const mutedText = { fontSize: 10, fill: 'var(--muted-foreground)' }
const integer = new Intl.NumberFormat('id-ID')

// ============================================================================
// 1. GUDANG (WAREHOUSE): STOCK HEALTH DONUT + ROP THRESHOLD PROXIMITY CHART
// ============================================================================
export function WarehouseAnalyticsPanel({ tenantId }: { tenantId: string }) {
  const allQuery = useIngredients(tenantId, {
    page: 1,
    limit: 100,
    isActive: 'true',
  })

  const stats = useMemo(() => {
    const items = allQuery.data?.items ?? []
    if (items.length === 0) return null

    let inStock = 0
    let lowStock = 0
    let outOfStock = 0
    let withExpired = 0

    for (const ing of items) {
      if (ing.stock.stockStatus === 'in_stock') inStock++
      else if (ing.stock.stockStatus === 'low_stock') lowStock++
      else outOfStock++
      if (ing.stock.expiredQuantity > 0) withExpired++
    }

    const distData = [
      {
        label: 'Stok Aman',
        count: inStock,
        fill: 'var(--chart-3)',
      },
      {
        label: 'Menipis (< ROP)',
        count: lowStock,
        fill: 'var(--chart-5)',
      },
      {
        label: 'Stok Habis',
        count: outOfStock,
        fill: 'var(--destructive)',
      },
    ]

    // Urutkan bahan dengan rasio validQuantity / lowStockThreshold terendah (Reorder Point Proximity)
    const ropRiskItems = [...items]
      .filter((i) => i.lowStockThreshold > 0)
      .map((i) => {
        const ratioPct = Math.round(
          (i.stock.validQuantity / i.lowStockThreshold) * 100,
        )
        return {
          id: i.id,
          name: i.name,
          unit: unitLabels[i.baseUnit],
          validQuantity: i.stock.validQuantity,
          threshold: i.lowStockThreshold,
          ratioPct,
          status: i.stock.stockStatus,
        }
      })
      .sort((a, b) => a.ratioPct - b.ratioPct || a.name.localeCompare(b.name))
      .slice(0, 6)

    return {
      total: items.length,
      inStock,
      lowStock,
      outOfStock,
      withExpired,
      distData,
      ropRiskItems,
    }
  }, [allQuery.data])

  if (!stats) return null

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_1.45fr]">
      <Card>
        <CardHeader>
          <CardTitle>Distribusi Kesehatan Stok Gudang</CardTitle>
          <p className="text-xs text-muted-foreground">
            Klasifikasi status {stats.total} bahan baku aktif terhadap Reorder
            Point (ROP)
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative mx-auto h-40 w-full max-w-[200px]">
            <PieChart
              responsive
              style={{ width: '100%', height: '100%' }}
              margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
            >
              <Pie
                data={stats.distData}
                dataKey="count"
                nameKey="label"
                innerRadius={48}
                outerRadius={70}
                paddingAngle={3}
                stroke="none"
                isAnimationActive={false}
              >
                {stats.distData.map((entry) => (
                  <Cell key={entry.label} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                isAnimationActive={false}
                content={({ active, payload }) => {
                  const row = active
                    ? (payload[0]?.payload as
                        (typeof stats.distData)[number] | undefined)
                    : undefined
                  return row ? (
                    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-[var(--shadow-soft)]">
                      <p className="font-semibold">{row.label}</p>
                      <p className="mt-0.5 text-muted-foreground">
                        {row.count} bahan (
                        {Math.round((row.count / stats.total) * 100)}%)
                      </p>
                    </div>
                  ) : null
                }}
              />
            </PieChart>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] text-muted-foreground">
                Total Bahan
              </span>
              <span className="text-lg font-bold">{stats.total}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            {stats.distData.map((d) => (
              <div
                key={d.label}
                className="rounded-xl border border-border/70 bg-muted/40 p-2"
              >
                <p className="text-[11px] text-muted-foreground">{d.label}</p>
                <p className="mt-0.5 text-sm font-bold">{d.count}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Analisis Kedekatan Ambang Minimum (ROP Proximity)
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            6 bahan dengan rasio Stok Valid terhadap Batas Minimum terendah
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {stats.ropRiskItems.map((item) => {
            const barWidth = Math.min(100, Math.max(4, item.ratioPct))
            return (
              <div key={item.id} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="truncate font-semibold">{item.name}</span>
                  <span className="shrink-0 font-bold">
                    {integer.format(item.validQuantity)} /{' '}
                    {integer.format(item.threshold)} {item.unit} (
                    {item.ratioPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor:
                        item.status === 'out_of_stock'
                          ? 'var(--destructive)'
                          : item.status === 'low_stock'
                            ? 'var(--chart-5)'
                            : 'var(--chart-3)',
                    }}
                  />
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// 2. RESTOCK: ML 7-DAY INGREDIENT DEMAND FORECAST & SAFETY STOCK PANEL
// ============================================================================
export function RestockForecastAnalyticsPanel({
  criticalItems,
  tenantId,
}: {
  criticalItems: Ingredient[]
  tenantId: string
}) {
  const [groupFilter, setGroupFilter] = useState<'all' | 'critical'>('all')
  const forecastQuery = useInventoryForecast(tenantId, 7)

  const criticalIds = useMemo(
    () => new Set(criticalItems.map((i) => i.id)),
    [criticalItems],
  )

  const forecastData = forecastQuery.data
  const periodRange =
    forecastData && forecastData.dates.length > 0
      ? `${forecastData.dates[0]} – ${forecastData.dates[forecastData.dates.length - 1]}`
      : '7 hari ke depan'

  const forecastRows = useMemo(() => {
    const rawItems = forecastData?.items ?? []
    const filtered =
      groupFilter === 'critical'
        ? rawItems.filter((item) => criticalIds.has(item.ingredientId))
        : rawItems

    return filtered.slice(0, 12).map((item) => ({
      id: item.ingredientId,
      name: item.name,
      shortName:
        item.name.length > 18 ? `${item.name.slice(0, 16)}…` : item.name,
      baseUnit: item.baseUnit,
      unit: unitLabels[item.baseUnit],
      group: item.group,
      reliable: item.reliable,
      currentValid: item.currentStock,
      minStock: item.lowStockThreshold,
      weeklyForecast: item.weeklyTotal,
      safetyStock95: item.safetyStock,
      targetStock: item.targetStock,
      suggestedBuy: item.suggestedPurchase,
      estimatedCostIdr: item.estimatedCostIdr,
      status: item.stockStatus,
      note: item.note,
    }))
  }, [criticalIds, forecastData, groupFilter])

  const totalSuggestedCost =
    groupFilter === 'all'
      ? (forecastData?.totalEstimatedCostIdr ?? 0)
      : forecastRows.reduce((acc, r) => acc + r.estimatedCostIdr, 0)
  const needBuyCount = forecastRows.filter((r) => r.suggestedBuy > 0).length

  return (
    <Card data-testid="restock-forecast-panel">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>
              Prediksi Kebutuhan Bahan 7 Hari &amp; Safety Stock (ML)
            </CardTitle>
            <span
              data-testid="forecast-model-badge"
              className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary"
            >
              {forecastData?.modelVersion
                ? `Model ${forecastData.modelVersion}`
                : 'Memuat model…'}{' '}
              · SLA {Math.round((forecastData?.serviceLevel ?? 0.95) * 100)}%
            </span>
          </div>
          <p
            data-testid="forecast-period-range"
            className="mt-1 text-xs text-muted-foreground"
          >
            Periode prediksi: {periodRange} · Perbandingan Stok Valid Saat Ini
            vs Target Stok Mingguan
          </p>
        </div>

        <div
          className="inline-flex rounded-xl bg-muted p-1 text-xs"
          role="group"
          aria-label="Filter kelompok bahan forecast"
        >
          {(
            [
              ['all', 'Semua Bahan'],
              ['critical', `Stok Kritis (${criticalItems.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setGroupFilter(key)}
              className={cn(
                'rounded-lg px-2.5 py-1 font-medium transition-colors',
                groupFilter === key
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {forecastQuery.isPending ? (
          <p className="text-xs text-muted-foreground">
            Memuat prediksi kebutuhan bahan 7 hari dari layanan AI…
          </p>
        ) : forecastQuery.isError ? (
          <p className="text-xs text-destructive">
            Gagal memuat layanan prediksi kebutuhan bahan.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-primary" />
                  Forecast Pemakaian 7 Hari
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-secondary" />
                  Safety Stock (Kuantil 95%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-success" />
                  Stok Valid Saat Ini
                </span>
              </div>
              <span className="font-semibold text-foreground">
                {needBuyCount} bahan direkomendasikan beli · Est.{' '}
                {formatRupiah(totalSuggestedCost)}
              </span>
            </div>

            <div aria-hidden="true" className="h-64 w-full">
              <BarChart
                responsive
                accessibilityLayer={false}
                data={forecastRows.slice(0, 8)}
                margin={{ top: 12, right: 8, bottom: 0, left: 0 }}
                style={{ width: '100%', height: '100%' }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis
                  dataKey="shortName"
                  interval={0}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--border)' }}
                  tick={mutedText}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={mutedText}
                  width={48}
                  tickFormatter={(v: number) => integer.format(v)}
                />
                <Tooltip
                  cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
                  isAnimationActive={false}
                  content={({ active, payload }) => {
                    const row = active
                      ? (payload[0]?.payload as
                          (typeof forecastRows)[number] | undefined)
                      : undefined
                    return row ? (
                      <div className="min-w-52 space-y-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs shadow-[var(--shadow-soft)]">
                        <p className="font-semibold">
                          {row.name} ({row.group})
                        </p>
                        <div className="space-y-1 border-t border-border/70 pt-1.5">
                          <div className="flex justify-between gap-4">
                            <span className="text-muted-foreground">
                              Forecast 7 Hari
                            </span>
                            <span className="font-semibold">
                              {integer.format(row.weeklyForecast)} {row.unit}
                            </span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-muted-foreground">
                              Safety Stock (95%)
                            </span>
                            <span className="font-semibold">
                              +{integer.format(row.safetyStock95)} {row.unit}
                            </span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-muted-foreground">
                              Stok Valid Saat Ini
                            </span>
                            <span className="font-semibold">
                              {integer.format(row.currentValid)} {row.unit}
                            </span>
                          </div>
                          <div className="flex justify-between gap-4 border-t border-border/70 pt-1 font-bold text-primary">
                            <span>Saran Beli (Restock)</span>
                            <span>
                              {integer.format(row.suggestedBuy)} {row.unit}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : null
                  }}
                />
                <Bar
                  dataKey="weeklyForecast"
                  stackId="target"
                  fill="var(--chart-1)"
                  radius={[0, 0, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="safetyStock95"
                  stackId="target"
                  fill="var(--chart-2)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="currentValid"
                  fill="var(--chart-3)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
              </BarChart>
            </div>

            <div className="overflow-x-auto">
              <table
                data-testid="restock-forecast-table"
                className="w-full min-w-[640px] text-left text-xs"
              >
                <thead className="border-b border-border text-muted-foreground">
                  <tr>
                    <th className="py-2 font-semibold">Bahan &amp; ID</th>
                    <th className="py-2 font-semibold">Satuan</th>
                    <th className="py-2 font-semibold">Periode 7 Hari</th>
                    <th className="py-2 text-right font-semibold">
                      Prediksi 7 Hari
                    </th>
                    <th className="py-2 text-right font-semibold">
                      Stok Pengaman
                    </th>
                    <th className="py-2 text-right font-semibold">
                      Saran Beli
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {forecastRows.map((row) => (
                    <tr
                      key={row.id}
                      data-ingredient-id={row.id}
                      className="border-b border-border/60"
                    >
                      <td className="py-2">
                        <span className="font-semibold">{row.name}</span>
                        <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">
                          ({row.id})
                        </span>
                      </td>
                      <td className="py-2" data-field="unit">
                        {row.unit}
                      </td>
                      <td className="py-2" data-field="period">
                        {periodRange}
                      </td>
                      <td className="py-2 text-right" data-field="prediction">
                        {row.weeklyForecast}
                      </td>
                      <td className="py-2 text-right" data-field="safetyStock">
                        {row.safetyStock95}
                      </td>
                      <td className="py-2 text-right font-semibold">
                        {row.suggestedBuy}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// 3. KEDALUWARSA (EXPIRY): FEFO SHELF-LIFE RISK BUCKETS & VALUE AT RISK
// ============================================================================
export function ExpiryRiskAnalyticsPanel({
  expiredBatches,
  upcomingBatches,
  ingredientNames,
}: {
  expiredBatches: StockBatch[]
  upcomingBatches: StockBatch[]
  ingredientNames: Map<string, string>
}) {
  const analysis = useMemo(() => {
    const now = Date.now()
    const buckets = [
      {
        key: 'expired',
        label: 'Sudah EXP (< 0 hr)',
        batchCount: 0,
        totalCost: 0,
        fill: 'var(--destructive)',
      },
      {
        key: 'critical_3d',
        label: 'Kritis (0–3 hr)',
        batchCount: 0,
        totalCost: 0,
        fill: 'var(--chart-5)',
      },
      {
        key: 'warning_7d',
        label: 'Peringatan (4–7 hr)',
        batchCount: 0,
        totalCost: 0,
        fill: 'var(--chart-2)',
      },
      {
        key: 'watch_30d',
        label: 'Pantauan (8–30 hr)',
        batchCount: 0,
        totalCost: 0,
        fill: 'var(--chart-4)',
      },
    ]

    for (const b of expiredBatches) {
      buckets[0]!.batchCount++
      buckets[0]!.totalCost += b.remainingCost
    }

    for (const b of upcomingBatches) {
      const expTime = b.expiresOn ? Date.parse(`${b.expiresOn}T00:00:00Z`) : now
      const diffDays = Math.ceil((expTime - now) / 86_400_000)
      if (diffDays <= 3) {
        buckets[1]!.batchCount++
        buckets[1]!.totalCost += b.remainingCost
      } else if (diffDays <= 7) {
        buckets[2]!.batchCount++
        buckets[2]!.totalCost += b.remainingCost
      } else {
        buckets[3]!.batchCount++
        buckets[3]!.totalCost += b.remainingCost
      }
    }

    const allAtRisk = [...expiredBatches, ...upcomingBatches]
      .map((b) => ({
        id: b.id,
        name: ingredientNames.get(b.ingredientId) ?? 'Bahan',
        expiresOn: b.expiresOn,
        remainingQuantity: b.remainingQuantity,
        remainingCost: b.remainingCost,
      }))
      .sort((a, b) => b.remainingCost - a.remainingCost)
      .slice(0, 5)

    const totalValueAtRisk = buckets.reduce((a, b) => a + b.totalCost, 0)
    return { buckets, allAtRisk, totalValueAtRisk }
  }, [expiredBatches, upcomingBatches, ingredientNames])

  return (
    <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>
            Distribusi Risiko Umur Simpan Batch (FEFO Shelf-Life Buckets)
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Pengelompokan batch berdasarkan sisa hari menuju tanggal kedaluwarsa
            · Nilai modal berisiko: {formatRupiah(analysis.totalValueAtRisk)}
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div aria-hidden="true" className="h-48 w-full">
            <BarChart
              responsive
              accessibilityLayer={false}
              data={analysis.buckets}
              margin={{ top: 10, right: 8, bottom: 0, left: 0 }}
              style={{ width: '100%', height: '100%' }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
              />
              <XAxis
                dataKey="label"
                interval={0}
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
                  const row = active
                    ? (payload[0]?.payload as
                        (typeof analysis.buckets)[number] | undefined)
                    : undefined
                  return row ? (
                    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-[var(--shadow-soft)]">
                      <p className="font-semibold">{row.label}</p>
                      <p className="mt-0.5 text-muted-foreground">
                        {row.batchCount} batch · Modal tersisa{' '}
                        {formatRupiah(row.totalCost)}
                      </p>
                    </div>
                  ) : null
                }}
              />
              <Bar
                dataKey="batchCount"
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
                minPointSize={2}
                isAnimationActive={false}
              >
                {analysis.buckets.map((entry) => (
                  <Cell key={entry.key} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top Nilai Modal Batch Berisiko (Value at Risk)</CardTitle>
          <p className="text-xs text-muted-foreground">
            Prioritas pemakaian dapur untuk mencegah kerugian waste
          </p>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {analysis.allAtRisk.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Tidak ada batch berisiko kedaluwarsa.
            </p>
          ) : (
            analysis.allAtRisk.map((batch) => (
              <div
                key={batch.id}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold">{batch.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    EXP {formatDate(batch.expiresOn)} · Sisa{' '}
                    {integer.format(batch.remainingQuantity)}
                  </p>
                </div>
                <span className="font-bold">
                  {formatRupiah(batch.remainingCost)}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// 4. PEMBELIAN (PURCHASES): PROCUREMENT SPEND & SUPPLIER COST BREAKDOWN
// ============================================================================
export function PurchasesAnalyticsPanel({
  purchases,
}: {
  purchases: Purchase[]
}) {
  const chartData = useMemo(
    () =>
      [...purchases]
        .sort((a, b) => a.purchasedOn.localeCompare(b.purchasedOn))
        .map((p) => ({
          refCode: p.referenceNumber || p.purchasedOn,
          date: formatDate(p.purchasedOn),
          supplier: p.supplierName || 'Pemasok Umum',
          totalCost: p.totalCost,
          itemCount: p.items.length,
          status: p.status,
        })),
    [purchases],
  )

  if (chartData.length === 0) return null

  const totalSpend = chartData.reduce((a, p) => a + p.totalCost, 0)
  const totalItems = chartData.reduce((a, p) => a + p.itemCount, 0)

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle>Distribusi Nilai Pembelian Bahan (PO Spend)</CardTitle>
          <p className="text-xs text-muted-foreground">
            Perbandingan nilai belanja dan jumlah item per dokumen Purchase
            Order
          </p>
        </div>
        <div className="text-right text-xs">
          <span className="text-muted-foreground">
            Total Belanja Tercatat:{' '}
          </span>
          <strong className="text-sm">{formatRupiah(totalSpend)}</strong>
          <span className="text-muted-foreground">
            {' '}
            ({totalItems} baris bahan)
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div aria-hidden="true" className="h-44 w-full">
          <BarChart
            responsive
            accessibilityLayer={false}
            data={chartData}
            margin={{ top: 10, right: 8, bottom: 0, left: 8 }}
            style={{ width: '100%', height: '100%' }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--border)"
            />
            <XAxis
              dataKey="refCode"
              interval={0}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              tick={mutedText}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={mutedText}
              width={56}
              tickFormatter={(v: number) =>
                v >= 1_000_000
                  ? `${(v / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
                  : integer.format(v)
              }
            />
            <Tooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
              isAnimationActive={false}
              content={({ active, payload }) => {
                const row = active
                  ? (payload[0]?.payload as
                      (typeof chartData)[number] | undefined)
                  : undefined
                return row ? (
                  <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-[var(--shadow-soft)]">
                    <p className="font-semibold">{row.refCode}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {row.supplier} · {row.date}
                    </p>
                    <p className="mt-1 font-bold">
                      {formatRupiah(row.totalCost)} ({row.itemCount} bahan)
                    </p>
                  </div>
                ) : null
              }}
            />
            <Bar
              dataKey="totalCost"
              fill="var(--chart-1)"
              radius={[6, 6, 0, 0]}
              maxBarSize={44}
              isAnimationActive={false}
            />
          </BarChart>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// 5. STOCK OPNAME: AUDIT COVERAGE & VARIANCE ANALYTICS
// ============================================================================
export function StockOpnameAnalyticsPanel({
  opnames,
}: {
  opnames: StockOpname[]
}) {
  if (opnames.length === 0) return null

  const totalCounted = opnames.reduce((a, o) => a + o.totals.countedCount, 0)
  const totalAdjusted = opnames.reduce((a, o) => a + o.totals.adjustedCount, 0)
  const accuracyPct =
    totalCounted > 0
      ? Math.round(((totalCounted - totalAdjusted) / totalCounted) * 1000) / 10
      : 100

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Rekapitulasi Akurasi Fisik &amp; Selisih Opname</CardTitle>
          <p className="text-xs text-muted-foreground">
            Perbandingan jumlah bahan yang dihitung vs bahan yang mengalami
            penyesuaian stok
          </p>
        </div>
        <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success-foreground">
          Akurasi Stok {accuracyPct.toLocaleString('id-ID')}%
        </span>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border/70 bg-muted/40 p-3 text-xs">
          <p className="text-muted-foreground">Total Dokumen Opname</p>
          <p className="mt-1 text-lg font-bold">{opnames.length} sesi</p>
        </div>
        <div className="rounded-xl border border-border/70 bg-muted/40 p-3 text-xs">
          <p className="text-muted-foreground">Total Baris Bahan Diaudit</p>
          <p className="mt-1 text-lg font-bold">
            {integer.format(totalCounted)} bahan
          </p>
        </div>
        <div className="rounded-xl border border-border/70 bg-muted/40 p-3 text-xs">
          <p className="text-muted-foreground">Bahan Mengalami Selisih</p>
          <p className="mt-1 text-lg font-bold text-warning-foreground">
            {integer.format(totalAdjusted)} bahan
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
