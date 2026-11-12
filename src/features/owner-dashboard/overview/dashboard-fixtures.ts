/*
 * Hardcoded prototype data transcribed from the Figma "5 Dashboard" frames
 * (5a today, 5b this week, 5d AI panels unavailable, 5e phone). Synthetic
 * sample data: replace with API data once the dashboard endpoints exist.
 * Money is formatted here only because nothing is computed yet.
 *
 * The month snapshot has no Figma frame. It is synthetic and built on top of
 * the week snapshot (1–9 Nov = Sun 1 + Mon 2 + the Tue 3 – Mon 9 week) so the
 * two periods reconcile.
 */
import type {
  DailyComparison,
  HourlyPoint,
  ReviewTrendPoint,
} from '../components/bar-charts'
import type { RankedItem, StatFigure } from '../components/dashboard-stats'
import { formatRupiah } from '../format'

export type Tone = 'danger' | 'warning'

export interface Satisfaction {
  positivePct: number
  periodLabel: string
  deltaLabel: string
  counts: { positive: number; neutral: number; negative: number }
  latestNegative: { table: string; time: string; quote: string }
}

export interface StockAlert {
  id: string
  badge: string
  tone: Tone
  text: string
}

export interface ForecastSummary {
  updatedAt: string
  tomorrow: string
  busiestDay: string
  toBuy: string
}

export interface AttentionItem {
  id: string
  tone: Tone
  text: string
}

export interface TodaySnapshot {
  statusLine: string
  paidOrders: number
  stats: readonly StatFigure[]
  hourly: readonly HourlyPoint[]
  satisfaction: Satisfaction
  stockAlerts: readonly StockAlert[]
  topItems: readonly RankedItem[]
  forecast: ForecastSummary
  phone: {
    heroLabel: string
    heroValue: string
    heroNote: string
    stats: readonly StatFigure[]
    attention: readonly AttentionItem[]
  }
}

/** Shared shape of the "this week" and "this month" views. */
export interface PeriodSnapshot {
  rangeLabel: string
  stats: readonly StatFigure[]
  daily: readonly DailyComparison[]
  dailyAriaLabel: string
  /** Legend of the daily chart: current period first, comparison second. */
  legend: { current: string; previous: string }
  topItemsTitle: string
  phone: {
    heroLabel: string
    stats: readonly StatFigure[]
  }
  reviewTrend: readonly ReviewTrendPoint[]
  reviewTrendAriaLabel: string
  usedVsBought: {
    used: number
    bought: number
    summary: string
  }
  losses: {
    expired: number
    opname: number
    shareLabel: string
  }
  topItems: readonly RankedItem[]
}

export const todaySnapshot: TodaySnapshot = {
  statusLine: 'Live · updated just now · 68 paid orders today',
  paidOrders: 68,
  stats: [
    {
      id: 'net-revenue',
      label: 'Net revenue',
      value: formatRupiah(5_980_000),
      note: '+8% vs last Monday',
      noteTone: 'positive',
    },
    {
      id: 'gross-profit',
      label: 'Gross profit',
      value: formatRupiah(4_485_000),
      note: `After HPP ${formatRupiah(1_495_000)} · 75%`,
    },
    {
      id: 'tax',
      label: 'PB1 tax collected',
      value: formatRupiah(633_000),
      note: '10% until 14:32, then 11%',
    },
    {
      id: 'purchases',
      label: 'Purchases',
      value: formatRupiah(2_221_000),
      note: '2 receipts today',
    },
  ],
  hourly: [
    { hour: '07', value: 182_000 },
    { hour: '08', value: 420_000 },
    { hour: '09', value: 378_000 },
    { hour: '10', value: 308_000 },
    { hour: '11', value: 518_000 },
    { hour: '12', value: 980_000 },
    { hour: '13', value: 763_000 },
    { hour: '14', value: 420_000 },
    { hour: '15', value: 301_000 },
    { hour: '16', value: 343_000 },
    { hour: '17', value: 378_000 },
    { hour: '18', value: 518_000 },
    { hour: '19', value: 308_000 },
    { hour: '20', value: null },
  ],
  satisfaction: {
    positivePct: 87,
    periodLabel: 'This week · 64 reviews',
    deltaLabel: '+2 pts vs last week',
    counts: { positive: 56, neutral: 5, negative: 3 },
    latestNegative: {
      table: 'T-06',
      time: '19:42',
      quote: '“Waited almost 25 minutes for my rice bowl.”',
    },
  },
  stockAlerts: [
    {
      id: 'parmesan',
      badge: 'Below zero',
      tone: 'danger',
      text: 'Parmesan −0.03 kg',
    },
    {
      id: 'matcha',
      badge: 'Critical',
      tone: 'danger',
      text: 'Matcha powder 0.04 kg',
    },
    {
      id: 'exp',
      badge: 'EXP',
      tone: 'warning',
      text: '4 batches within 7 days · 1 expired',
    },
  ],
  topItems: [
    { name: 'Iced Caramel Latte', sold: 21 },
    { name: 'Chicken Rice Bowl', sold: 16 },
    { name: 'Smash Burger', sold: 11 },
    { name: 'Truffle Fries', sold: 9 },
  ],
  forecast: {
    updatedAt: 'Updated 06:00',
    tomorrow: '176 portions',
    busiestDay: 'Sat · 268',
    toBuy: `7 items · ${formatRupiah(7_415_800)}`,
  },
  phone: {
    heroLabel: 'Net revenue · 68 orders',
    heroValue: formatRupiah(5_980_000),
    heroNote: '+8% vs last Monday',
    stats: [
      {
        id: 'gross-profit',
        label: 'Gross profit',
        value: formatRupiah(4_485_000),
        note: '75%',
      },
      {
        id: 'tax',
        label: 'PB1 tax',
        value: formatRupiah(633_000),
        note: '10% → 11%',
      },
      {
        id: 'purchases',
        label: 'Purchases',
        value: formatRupiah(2_221_000),
        note: '2 receipts',
      },
      {
        id: 'positive-reviews',
        label: 'Positive reviews',
        value: '87%',
        note: '+2 pts',
        noteTone: 'positive',
      },
    ],
    attention: [
      { id: 'parmesan', tone: 'danger', text: 'Parmesan below zero' },
      { id: 'exp', tone: 'warning', text: '4 batches expire within 7 days' },
      { id: 'review', tone: 'danger', text: 'New negative review · T-06' },
    ],
  },
}

export const weekSnapshot: PeriodSnapshot = {
  rangeLabel: 'Tue 3 – Mon 9 Nov · compared with the week before',
  legend: { current: 'This week', previous: 'Last week' },
  topItemsTitle: 'Top items this week',
  phone: {
    heroLabel: 'Net revenue · this week',
    stats: [
      {
        id: 'gross-profit',
        label: 'Gross profit',
        value: formatRupiah(31_297_500),
        note: '75%',
      },
      {
        id: 'tax',
        label: 'PB1 tax',
        value: formatRupiah(4_208_000),
        note: 'Mixed rates',
      },
      {
        id: 'purchases',
        label: 'Purchases',
        value: formatRupiah(6_269_000),
        note: '7 receipts',
      },
      {
        id: 'positive-reviews',
        label: 'Positive reviews',
        value: '87%',
        note: '+2 pts',
        noteTone: 'positive',
      },
    ],
  },
  stats: [
    {
      id: 'net-revenue',
      label: 'Net revenue',
      value: formatRupiah(41_730_000),
      note: '+5% vs last week',
      noteTone: 'positive',
    },
    {
      id: 'gross-profit',
      label: 'Gross profit',
      value: formatRupiah(31_297_500),
      note: `After HPP ${formatRupiah(10_432_500)} · 75%`,
    },
    {
      id: 'tax',
      label: 'PB1 tax collected',
      value: formatRupiah(4_208_000),
      note: 'Each order at its own rate',
    },
    {
      id: 'purchases',
      label: 'Purchases',
      value: formatRupiah(6_269_000),
      note: '7 receipts',
    },
  ],
  daily: [
    { day: 'Tue', current: 4_834_000, previous: 4_499_000 },
    { day: 'Wed', current: 5_122_000, previous: 4_882_000 },
    { day: 'Thu', current: 5_313_000, previous: 5_026_000 },
    { day: 'Fri', current: 6_414_000, previous: 6_079_000 },
    { day: 'Sat', current: 7_180_000, previous: 6_900_000 },
    { day: 'Sun', current: 6_893_000, previous: 6_701_000 },
    { day: 'Mon', current: 5_974_000, previous: 5_552_000 },
  ],
  dailyAriaLabel: `Net revenue per day this week versus last week. Saturday highest at ${formatRupiah(7_180_000)} this week, ${formatRupiah(6_900_000)} last week.`,
  reviewTrend: [
    { label: '13 Oct', positivePct: 82 },
    { label: '20 Oct', positivePct: 84 },
    { label: '27 Oct', positivePct: 85 },
    { label: '3 Nov', positivePct: 87 },
  ],
  reviewTrendAriaLabel: 'Positive reviews: 82%, 84%, 85%, 87%',
  usedVsBought: {
    used: 10_432_500,
    bought: 6_269_000,
    summary:
      'You used about Rp 4.2 million more than you bought, so stock went down this week.',
  },
  losses: {
    expired: 36_000,
    opname: 44_100,
    shareLabel: '0.2% of net revenue',
  },
  topItems: [
    { name: 'Iced Caramel Latte', sold: 148 },
    { name: 'Chicken Rice Bowl', sold: 112 },
    { name: 'Smash Burger', sold: 79 },
    { name: 'Flat White', sold: 71 },
  ],
}

export const monthSnapshot: PeriodSnapshot = {
  rangeLabel:
    '1 – 9 Nov · month to date, compared with the same days in October',
  legend: { current: 'This month', previous: 'Last month' },
  topItemsTitle: 'Top items this month',
  phone: {
    heroLabel: 'Net revenue · this month',
    stats: [
      {
        id: 'gross-profit',
        label: 'Gross profit',
        value: formatRupiah(40_822_500),
        note: '75%',
      },
      {
        id: 'tax',
        label: 'PB1 tax',
        value: formatRupiah(5_487_000),
        note: 'Mixed rates',
      },
      {
        id: 'purchases',
        label: 'Purchases',
        value: formatRupiah(8_934_000),
        note: '10 receipts',
      },
      {
        id: 'positive-reviews',
        label: 'Positive reviews',
        value: '87%',
        note: '+2 pts',
        noteTone: 'positive',
      },
    ],
  },
  stats: [
    {
      id: 'net-revenue',
      label: 'Net revenue',
      value: formatRupiah(54_430_000),
      note: '+8% vs same days in October',
      noteTone: 'positive',
    },
    {
      id: 'gross-profit',
      label: 'Gross profit',
      value: formatRupiah(40_822_500),
      note: `After HPP ${formatRupiah(13_607_500)} · 75%`,
    },
    {
      id: 'tax',
      label: 'PB1 tax collected',
      value: formatRupiah(5_487_000),
      note: 'Each order at its own rate',
    },
    {
      id: 'purchases',
      label: 'Purchases',
      value: formatRupiah(8_934_000),
      note: '10 receipts',
    },
  ],
  daily: [
    { day: '1', current: 6_800_000, previous: 5_100_000 },
    { day: '2', current: 5_900_000, previous: 6_200_000 },
    { day: '3', current: 4_834_000, previous: 6_900_000 },
    { day: '4', current: 5_122_000, previous: 6_600_000 },
    { day: '5', current: 5_313_000, previous: 5_400_000 },
    { day: '6', current: 6_414_000, previous: 4_500_000 },
    { day: '7', current: 7_180_000, previous: 4_800_000 },
    { day: '8', current: 6_893_000, previous: 5_000_000 },
    { day: '9', current: 5_974_000, previous: 6_000_000 },
  ],
  dailyAriaLabel: `Net revenue per day, 1 to 9 November versus 1 to 9 October. Highest on 7 November at ${formatRupiah(7_180_000)}.`,
  reviewTrend: weekSnapshot.reviewTrend,
  reviewTrendAriaLabel: weekSnapshot.reviewTrendAriaLabel,
  usedVsBought: {
    used: 13_607_500,
    bought: 8_934_000,
    summary:
      'You used about Rp 4.7 million more than you bought, so stock went down this month.',
  },
  losses: {
    expired: 54_000,
    opname: 61_300,
    shareLabel: '0.2% of net revenue',
  },
  topItems: [
    { name: 'Iced Caramel Latte', sold: 190 },
    { name: 'Chicken Rice Bowl', sold: 144 },
    { name: 'Smash Burger', sold: 101 },
    { name: 'Flat White', sold: 92 },
  ],
}
