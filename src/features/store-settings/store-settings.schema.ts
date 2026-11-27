import { z } from 'zod'
import type { RestaurantInfo } from '#/lib/api/master-data'

const requiredText = (label: string, max: number) =>
  z
    .string()
    .regex(/\S/, `${label} wajib diisi.`)
    .max(max, `${label} maksimal ${max} karakter.`)

// Empty number inputs were sent as 0, so an empty string still means 0.
const wholeNumber = (message: string) =>
  z.string().regex(/^\d*$/, message).transform(Number)

const sortOrder = wholeNumber(
  'Urutan harus berupa bilangan bulat 0 atau lebih.',
).pipe(z.number().max(1_000_000, 'Urutan maksimal 1.000.000.'))

export const restaurantConfigSchema = z.object({
  name: requiredText('Nama restoran', 120),
  city: requiredText('Kota', 120),
  timezone: requiredText('Zona waktu', 64),
  qrBaseUrl: z.url({
    protocol: /^https?$/,
    error: 'Masukkan URL http(s) yang valid.',
  }),
  orderExpiryMinutes: z
    .string()
    .regex(/^\d+$/, 'Isi batas pembayaran dalam menit.')
    .transform(Number)
    .pipe(
      z
        .number()
        .min(5, 'Batas pembayaran minimal 5 menit.')
        .max(120, 'Batas pembayaran maksimal 120 menit.'),
    ),
  qrisMode: z.enum(['manual_proof', 'midtrans']).default('manual_proof'),
  midtransCredentialMode: z.enum(['platform', 'custom']).default('platform'),
  midtransServerKey: z.string().max(255).optional(),
  midtransClientKey: z.string().max(255).optional(),
  midtransIsProduction: z.boolean().default(false),
  qrisMdrHandling: z.enum(['absorb', 'pass_to_customer']).default('absorb'),
})

export const taxRateSchema = z.object({
  rate: z
    .string()
    .min(1, 'Tarif wajib diisi.')
    .regex(
      /^\d+(\.\d{1,2})?$/,
      'Masukkan tarif berupa angka, maksimal 2 desimal.',
    )
    .transform(Number)
    .pipe(z.number().max(100, 'Tarif harus berada di antara 0% dan 100%.')),
  effectiveFrom: z.string(),
})

export const searchSchema = (max: number) =>
  z.object({
    search: z.string().max(max, `Kata kunci maksimal ${max} karakter.`),
  })

export const categorySchema = z.object({
  name: requiredText('Nama kategori', 120),
  description: z.string().max(500, 'Deskripsi maksimal 500 karakter.'),
  sortOrder,
  isActive: z.boolean(),
})

export const productSchema = z.object({
  categoryId: z.string().min(1, 'Pilih kategori produk.'),
  name: requiredText('Nama produk', 160),
  description: z.string().max(1000, 'Deskripsi maksimal 1000 karakter.'),
  price: z.number().int().min(0, 'Harga tidak boleh negatif.'),
  sortOrder,
  isActive: z.boolean(),
  isAvailable: z.boolean(),
})

export const optionGroupSchema = z
  .object({
    name: requiredText('Nama', 120),
    minSelections: wholeNumber('Isi dengan bilangan bulat.').pipe(
      z.number().max(50, 'Minimal pilihan paling banyak 50.'),
    ),
    maxSelections: wholeNumber('Isi dengan bilangan bulat.').pipe(
      z
        .number()
        .min(1, 'Maksimal pilihan paling sedikit 1.')
        .max(50, 'Maksimal pilihan paling banyak 50.'),
    ),
    sortOrder,
    isActive: z.boolean(),
  })
  .refine((value) => value.minSelections <= value.maxSelections, {
    path: ['minSelections'],
    message: 'Minimal pilihan tidak boleh melebihi maksimal pilihan.',
  })

export const optionChoiceSchema = z.object({
  name: requiredText('Nama', 120),
  priceDelta: z.number().int().min(0),
  sortOrder,
  isActive: z.boolean(),
})

export const tableSchema = z.object({
  code: requiredText('Kode meja', 40),
  name: requiredText('Nama meja', 120),
  sortOrder,
  isActive: z.boolean(),
})

export const WEEKDAYS = [
  { key: 'mon', label: 'Senin' },
  { key: 'tue', label: 'Selasa' },
  { key: 'wed', label: 'Rabu' },
  { key: 'thu', label: 'Kamis' },
  { key: 'fri', label: 'Jumat' },
  { key: 'sat', label: 'Sabtu' },
  { key: 'sun', label: 'Minggu' },
] as const

export const FACILITIES = [
  { value: 'parking', label: 'Parkir' },
  { value: 'prayer_room', label: 'Mushola' },
  { value: 'smoking_area', label: 'Area merokok' },
  { value: 'air_conditioning', label: 'Ruangan ber-AC' },
  { value: 'power_outlets', label: 'Colokan listrik' },
  { value: 'toilet', label: 'Toilet' },
  { value: 'kids_area', label: 'Area bermain anak' },
  { value: 'wheelchair_access', label: 'Akses kursi roda' },
] as const

type Facility = (typeof FACILITIES)[number]['value']
type TriState = 'unknown' | 'yes' | 'no'

const MINUTES_PER_DAY = 24 * 60
const timeToMinutes = (value: string) => {
  const [hours, minutes] = value.split(':').map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

const triState = z.enum(['unknown', 'yes', 'no'])
const fromTriState = (value: TriState) =>
  value === 'unknown' ? null : value === 'yes'
const toTriState = (value: boolean | null): TriState =>
  value === null ? 'unknown' : value ? 'yes' : 'no'
const optionalText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} maksimal ${max} karakter.`)

const sessionSchema = z
  .object({
    open: z.string().regex(/^\d{2}:\d{2}$/, 'Isi jam buka.'),
    close: z.string().regex(/^\d{2}:\d{2}$/, 'Isi jam tutup.'),
  })
  .refine((session) => session.open !== session.close, {
    message: 'Jam tutup tidak boleh sama dengan jam buka.',
    path: ['close'],
  })

/**
 * Form info restoran. Aturan jam buka sama dengan Nest: tutup lebih awal dari
 * buka berarti lewat tengah malam, dan sesi tidak boleh tumpang tindih
 * termasuk ke hari berikutnya (Minggu ke Senin).
 */
export const restaurantInfoSchema = z
  .object({
    days: z.array(
      z.object({
        mode: z.enum(['unset', 'closed', 'open']),
        sessions: z.array(sessionSchema).max(3, 'Maksimal 3 sesi per hari.'),
      }),
    ),
    closures: z
      .array(
        z.object({
          date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pilih tanggal.'),
          note: optionalText('Keterangan', 80),
        }),
      )
      .max(60, 'Maksimal 60 hari libur.'),
    wifiSsid: optionalText('Nama Wi-Fi', 64),
    wifiPassword: optionalText('Kata sandi Wi-Fi', 64),
    wifiPasswordHidden: z.boolean(),
    reservationAccepted: triState,
    reservationContact: optionalText('Kontak reservasi', 40),
    reservationNote: optionalText('Catatan reservasi', 300),
    halalStatus: z.enum(['yes', 'no', 'unknown']),
    takeawayAvailable: triState,
    outsideFoodAllowed: triState,
    policyNote: optionalText('Catatan kebijakan', 300),
    facilities: z.array(z.string()),
    facilityNote: optionalText('Catatan fasilitas', 200),
    // Disimpan lewat PATCH /restaurant-config, bukan bagian body info.
    chatbotKnowledge: optionalText('Catatan lain', 4000),
  })
  .superRefine((value, context) => {
    const intervals: Array<{
      day: number
      index: number
      start: number
      end: number
    }> = []
    value.days.forEach((day, dayIndex) => {
      if (day.mode !== 'open') return
      if (day.sessions.length === 0) {
        context.addIssue({
          code: 'custom',
          message: 'Tambahkan minimal satu sesi atau pilih Tutup.',
          path: ['days', dayIndex, 'mode'],
        })
      }
      day.sessions.forEach((session, index) => {
        const open = timeToMinutes(session.open)
        const close = timeToMinutes(session.close)
        const start = dayIndex * MINUTES_PER_DAY + open
        const length =
          close > open ? close - open : close + MINUTES_PER_DAY - open
        intervals.push({ day: dayIndex, index, start, end: start + length })
      })
    })
    intervals.sort((left, right) => left.start - right.start)
    // Satu sesi saja tidak bisa tumpang tindih dengan dirinya sendiri.
    if (intervals.length > 1) {
      intervals.forEach((current, position) => {
        const wraps = position === intervals.length - 1
        const next = intervals[wraps ? 0 : position + 1]!
        const nextStart = wraps ? next.start + 7 * MINUTES_PER_DAY : next.start
        if (current.end > nextStart) {
          context.addIssue({
            code: 'custom',
            message: 'Sesi tumpang tindih dengan sesi lain.',
            path: ['days', next.day, 'sessions', next.index, 'open'],
          })
        }
      })
    }
    const dates = value.closures.map((closure) => closure.date)
    dates.forEach((date, index) => {
      if (date && dates.indexOf(date) !== index) {
        context.addIssue({
          code: 'custom',
          message: 'Tanggal libur sudah ada.',
          path: ['closures', index, 'date'],
        })
      }
    })
  })
  .transform((value) => ({
    chatbotKnowledge: value.chatbotKnowledge,
    info: {
      weeklyHours: Object.fromEntries(
        WEEKDAYS.flatMap(({ key }, index) => {
          const day = value.days[index]
          if (!day || day.mode === 'unset') return []
          return [[key, day.mode === 'closed' ? [] : day.sessions]]
        }),
      ),
      closures: value.closures,
      wifiSsid: value.wifiSsid || null,
      wifiPassword: value.wifiPassword || null,
      wifiPasswordHidden: value.wifiPasswordHidden,
      reservationAccepted: fromTriState(value.reservationAccepted),
      reservationContact: value.reservationContact || null,
      reservationNote: value.reservationNote,
      halalStatus: value.halalStatus,
      takeawayAvailable: fromTriState(value.takeawayAvailable),
      outsideFoodAllowed: fromTriState(value.outsideFoodAllowed),
      policyNote: value.policyNote,
      facilities: value.facilities as Facility[],
      facilityNote: value.facilityNote,
    },
  }))

export function restaurantInfoFormValues(
  info: RestaurantInfo,
  chatbotKnowledge: string,
): RestaurantInfoFormValues {
  return {
    days: WEEKDAYS.map(({ key }) => {
      const sessions = info.weeklyHours[key]
      if (sessions === undefined) return { mode: 'unset', sessions: [] }
      return {
        mode: sessions.length === 0 ? 'closed' : 'open',
        sessions: sessions.map(({ open, close }) => ({ open, close })),
      }
    }),
    closures: info.closures.map(({ date, note }) => ({ date, note })),
    wifiSsid: info.wifiSsid ?? '',
    wifiPassword: info.wifiPassword ?? '',
    wifiPasswordHidden: info.wifiPasswordHidden,
    reservationAccepted: toTriState(info.reservationAccepted),
    reservationContact: info.reservationContact ?? '',
    reservationNote: info.reservationNote,
    halalStatus: info.halalStatus,
    takeawayAvailable: toTriState(info.takeawayAvailable),
    outsideFoodAllowed: toTriState(info.outsideFoodAllowed),
    policyNote: info.policyNote,
    facilities: [...info.facilities],
    facilityNote: info.facilityNote,
    chatbotKnowledge,
  }
}

export type RestaurantInfoFormValues = z.input<typeof restaurantInfoSchema>
export type RestaurantInfoValues = z.infer<typeof restaurantInfoSchema>
export type RestaurantConfigFormValues = z.input<typeof restaurantConfigSchema>
export type RestaurantConfigValues = z.infer<typeof restaurantConfigSchema>
export type TaxRateFormValues = z.input<typeof taxRateSchema>
export type TaxRateValues = z.infer<typeof taxRateSchema>
export type SearchValues = z.infer<ReturnType<typeof searchSchema>>
export type CategoryFormValues = z.input<typeof categorySchema>
export type CategoryValues = z.infer<typeof categorySchema>
export type ProductFormValues = z.input<typeof productSchema>
export type ProductValues = z.infer<typeof productSchema>
export type OptionGroupFormValues = z.input<typeof optionGroupSchema>
export type OptionGroupValues = z.infer<typeof optionGroupSchema>
export type OptionChoiceFormValues = z.input<typeof optionChoiceSchema>
export type OptionChoiceValues = z.infer<typeof optionChoiceSchema>
export type TableFormValues = z.input<typeof tableSchema>
export type TableValues = z.infer<typeof tableSchema>
