import { z } from 'zod'

const requiredText = (label: string, max: number) =>
  z
    .string()
    .regex(/\S/, `${label} wajib diisi.`)
    .max(max, `${label} maksimal ${max} karakter.`)

const optionalText = (label: string, max: number) =>
  z
    .string()
    .max(max, `${label} maksimal ${max} karakter.`)
    .transform((value) => value.trim() || null)

// Number inputs arrive as text; an empty field is an error, not 0.
const integerText = (message: string, pattern = /^\d+$/) =>
  z.string().regex(pattern, message).transform(Number).pipe(z.int(message))

const quantityMessage = 'Jumlah harus bilangan bulat 1 atau lebih.'
const quantity = integerText(quantityMessage).pipe(
  z.int().min(1, quantityMessage),
)
const ingredientId = z.string().min(1, 'Pilih bahan.')

export const ingredientSchema = z.object({
  name: requiredText('Nama bahan', 160).transform((value) => value.trim()),
  baseUnit: z.enum(['gram', 'milliliter', 'piece']),
  lowStockThreshold: integerText(
    'Batas minimum harus bilangan bulat 0 atau lebih.',
  ),
  requiresExpiry: z.boolean(),
  isActive: z.boolean(),
})

/** `requiresExpiry` reads the selected ingredient from the loaded list. */
export const purchaseSchema = (
  requiresExpiry: (ingredientId: string) => boolean,
) =>
  z
    .object({
      purchasedOn: z.string().min(1, 'Tanggal pembelian wajib diisi.'),
      supplierName: optionalText('Pemasok', 160),
      referenceNumber: optionalText('Nomor referensi', 120),
      note: optionalText('Catatan', 500),
      items: z
        .array(
          z.object({
            ingredientId,
            quantity,
            totalCost: z
              .int('Total biaya harus bilangan bulat.')
              .min(0, 'Total biaya tidak boleh negatif.'),
            expiresOn: z.string(),
          }),
        )
        .min(1),
    })
    .superRefine(({ items }, context) => {
      items.forEach((item, index) => {
        if (!item.expiresOn && requiresExpiry(item.ingredientId)) {
          context.addIssue({
            code: 'custom',
            path: ['items', index, 'expiresOn'],
            message: 'Tanggal kedaluwarsa wajib diisi untuk bahan ini.',
          })
        }
      })
    })

export const recipeSchema = z.object({
  components: z.array(z.object({ ingredientId, quantity })),
  adjustments: z.array(
    z.object({
      optionChoiceId: z.string().min(1, 'Pilih opsi.'),
      ingredientId,
      quantityDelta: integerText('Isi dengan bilangan bulat.', /^-?\d+$/),
    }),
  ),
})

export const stockOpnameStartSchema = z
  .object({
    scope: z.enum(['full', 'selected']),
    ingredientIds: z.array(z.string()),
  })
  .refine((value) => value.scope === 'full' || value.ingredientIds.length > 0, {
    path: ['ingredientIds'],
    message: 'Pilih minimal satu bahan.',
  })

export const stockOpnameCountSchema = z.object({
  countedQuantity: integerText('Masukkan bilangan bulat nol atau lebih.'),
})

/** A loss (`variance` < 0) needs a reason; a gain needs its value and expiry. */
export const stockOpnameDetailsSchema = (
  variance: number,
  requiresExpiry: boolean,
) =>
  z
    .object({
      reason: z.enum(['damaged', 'shrinkage', 'spilled', 'expired', '']),
      note: z.string().max(500, 'Catatan maksimal 500 karakter.'),
      gainTotalCost: z.int('Nilai harus bilangan bulat.'),
      gainExpiresOn: z.string(),
    })
    .superRefine((value, context) => {
      const issue = (path: string, message: string) =>
        context.addIssue({ code: 'custom', path: [path], message })
      if (variance < 0 && !value.reason)
        issue('reason', 'Pilih alasan selisih.')
      if (variance > 0 && value.gainTotalCost <= 0)
        issue('gainTotalCost', 'Isi nilai total tambahan stok.')
      if (variance > 0 && requiresExpiry && !value.gainExpiresOn)
        issue('gainExpiresOn', 'Tanggal kedaluwarsa wajib diisi.')
    })

export type IngredientFormValues = z.input<typeof ingredientSchema>
export type IngredientValues = z.infer<typeof ingredientSchema>
export type PurchaseFormValues = z.input<ReturnType<typeof purchaseSchema>>
export type PurchaseValues = z.infer<ReturnType<typeof purchaseSchema>>
export type RecipeFormValues = z.input<typeof recipeSchema>
export type RecipeValues = z.infer<typeof recipeSchema>
export type StockOpnameStartValues = z.infer<typeof stockOpnameStartSchema>
export type StockOpnameCountFormValues = z.input<typeof stockOpnameCountSchema>
export type StockOpnameCountValues = z.infer<typeof stockOpnameCountSchema>
export type StockOpnameDetailsValues = z.infer<
  ReturnType<typeof stockOpnameDetailsSchema>
>
