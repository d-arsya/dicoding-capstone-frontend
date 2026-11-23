import { z } from 'zod'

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
  chatbotEnabled: z.boolean().default(false),
  chatbotKnowledge: z
    .string()
    .max(4000, 'Informasi pengetahuan maksimal 4000 karakter.')
    .default(''),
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
