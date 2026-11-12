import { cn } from '#/lib/utils'

function columns(count: number) {
  return { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }
}

/* ------------------------------------------------------------------ */
/* Hourly revenue (today)                                              */
/* ------------------------------------------------------------------ */

export interface HourlyPoint {
  hour: string
  /** `null` marks the hour that has not closed yet. */
  value: number | null
}

const hourlyVariants = {
  desktop: {
    height: 'h-[151px]',
    gap: 'gap-2.5',
    radius: 'rounded-t-[6px]',
    maxBarPx: 140,
    pendingBarPx: 23,
  },
  phone: {
    height: 'h-[81px]',
    gap: 'gap-[5px]',
    radius: 'rounded-t-[4px]',
    maxBarPx: 80,
    pendingBarPx: 13,
  },
} as const

const PHONE_TICK_HOURS: readonly string[] = ['07', '12', '16', '20']

interface HourlyBarsProps {
  points: readonly HourlyPoint[]
  variant: keyof typeof hourlyVariants
  ariaLabel: string
}

function HourlyBars({ points, variant, ariaLabel }: HourlyBarsProps) {
  const config = hourlyVariants[variant]
  const peak = Math.max(...points.map((point) => point.value ?? 0))

  return (
    <>
      <div
        role="img"
        aria-label={ariaLabel}
        className={cn(
          'grid items-end border-b border-border pb-px',
          config.height,
          config.gap,
        )}
        style={columns(points.length)}
      >
        {points.map((point) => {
          if (point.value === null) {
            return variant === 'desktop' ? (
              <div
                key={point.hour}
                className={cn(
                  'border-[1.5px] border-b-0 border-dashed border-[var(--border-strong)] bg-card',
                  config.radius,
                )}
                style={{ height: config.pendingBarPx }}
              />
            ) : (
              <div
                key={point.hour}
                className={cn('bg-muted', config.radius)}
                style={{ height: config.pendingBarPx }}
              />
            )
          }

          return (
            <div
              key={point.hour}
              className={cn(
                config.radius,
                point.value === peak
                  ? 'bg-primary'
                  : 'bg-[var(--primary-soft)]',
              )}
              style={{
                height: Math.round((point.value / peak) * config.maxBarPx),
              }}
            />
          )
        })}
      </div>
      {variant === 'desktop' ? (
        <div
          aria-hidden="true"
          className={cn(
            'grid text-center text-[11px] text-muted-foreground',
            config.gap,
          )}
          style={columns(points.length)}
        >
          {points.map((point) => (
            <span key={point.hour}>{point.hour}</span>
          ))}
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="flex justify-between text-[10px] text-muted-foreground"
        >
          {points
            .filter((point) => PHONE_TICK_HOURS.includes(point.hour))
            .map((point) => (
              <span key={point.hour}>{point.hour}</span>
            ))}
        </div>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Daily revenue, this week vs last week                               */
/* ------------------------------------------------------------------ */

export interface DailyComparison {
  day: string
  current: number
  previous: number
}

const dailyVariants = {
  desktop: {
    height: 'h-[161px]',
    groupGap: 'gap-7 px-2',
    barGap: 'gap-1',
    radius: 'rounded-t-[6px]',
    labelSize: 'text-[11px]',
    maxBarPx: 150,
  },
  phone: {
    height: 'h-[121px]',
    groupGap: 'gap-2',
    barGap: 'gap-0.5',
    radius: 'rounded-t-[4px]',
    labelSize: 'text-[10px]',
    maxBarPx: 110,
  },
} as const

interface DailyComparisonBarsProps {
  days: readonly DailyComparison[]
  ariaLabel: string
  variant?: keyof typeof dailyVariants
}

function DailyComparisonBars({
  days,
  ariaLabel,
  variant = 'desktop',
}: DailyComparisonBarsProps) {
  const config = dailyVariants[variant]
  const peak = Math.max(...days.flatMap((day) => [day.current, day.previous]))
  const barHeight = (value: number) =>
    Math.round((value / peak) * config.maxBarPx)

  return (
    <>
      <div
        role="img"
        aria-label={ariaLabel}
        className={cn(
          'grid items-end border-b border-border pb-px',
          config.height,
          config.groupGap,
        )}
        style={columns(days.length)}
      >
        {days.map((day) => (
          <div
            key={day.day}
            className={cn('flex h-full items-end', config.barGap)}
          >
            <div
              className={cn('flex-1 bg-[var(--border-strong)]', config.radius)}
              style={{ height: barHeight(day.previous) }}
            />
            <div
              className={cn('flex-1 bg-primary', config.radius)}
              style={{ height: barHeight(day.current) }}
            />
          </div>
        ))}
      </div>
      <div
        aria-hidden="true"
        className={cn(
          'grid text-center text-muted-foreground',
          config.groupGap,
          config.labelSize,
        )}
        style={columns(days.length)}
      >
        {days.map((day) => (
          <span key={day.day}>{day.day}</span>
        ))}
      </div>
    </>
  )
}

function LegendSwatch({
  label,
  className,
}: {
  label: string
  className: string
}) {
  return (
    <span className="flex items-center gap-1.5 text-[12px] whitespace-nowrap text-muted-foreground">
      <span className={cn('size-2.5 rounded-[3px]', className)} />
      {label}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Positive-review trend                                               */
/* ------------------------------------------------------------------ */

export interface ReviewTrendPoint {
  label: string
  positivePct: number
}

/**
 * The design draws these bars on a truncated axis (the 82 % bar is 92 px and
 * every extra point adds 3 px), so heights are derived from that scale rather
 * than from 0 %.
 */
const REVIEW_BAR_BASE_PCT = 51.33
const REVIEW_BAR_PX_PER_POINT = 3

interface ReviewTrendBarsProps {
  points: readonly ReviewTrendPoint[]
  ariaLabel: string
}

function ReviewTrendBars({ points, ariaLabel }: ReviewTrendBarsProps) {
  const lastIndex = points.length - 1

  return (
    <>
      <div
        role="img"
        aria-label={ariaLabel}
        className="grid h-[141px] items-end gap-5 border-b border-border px-2 pb-px"
        style={columns(points.length)}
      >
        {points.map((point, index) => (
          <div key={point.label} className="flex flex-col items-center gap-1">
            <span className="text-[12px] font-semibold">
              {point.positivePct}%
            </span>
            <div
              className={cn(
                'w-full rounded-t-[6px]',
                index === lastIndex ? 'bg-success' : 'bg-success-soft',
              )}
              style={{
                height: Math.round(
                  (point.positivePct - REVIEW_BAR_BASE_PCT) *
                    REVIEW_BAR_PX_PER_POINT,
                ),
              }}
            />
          </div>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="grid gap-5 px-2 text-center text-[11px] text-muted-foreground"
        style={columns(points.length)}
      >
        {points.map((point) => (
          <span key={point.label}>{point.label}</span>
        ))}
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Proportional horizontal bars                                        */
/* ------------------------------------------------------------------ */

interface SentimentSplitBarProps {
  positive: number
  neutral: number
  negative: number
}

function SentimentSplitBar({
  positive,
  neutral,
  negative,
}: SentimentSplitBarProps) {
  return (
    <div
      role="img"
      aria-label={`${positive} positive, ${neutral} neutral, ${negative} negative`}
      className="flex h-2.5 overflow-hidden rounded-full"
    >
      <div className="bg-success" style={{ flex: positive }} />
      <div className="bg-[var(--border-strong)]" style={{ flex: neutral }} />
      <div className="bg-destructive" style={{ flex: negative }} />
    </div>
  )
}

interface ShareBarProps {
  /** 0–1 share of the track. */
  ratio: number
}

function ShareBar({ ratio }: ShareBarProps) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-[var(--primary-soft)]">
      <div
        className="h-full rounded-full bg-primary"
        style={{ width: `${Math.round(ratio * 100)}%` }}
      />
    </div>
  )
}

export {
  DailyComparisonBars,
  HourlyBars,
  LegendSwatch,
  ReviewTrendBars,
  SentimentSplitBar,
  ShareBar,
}
