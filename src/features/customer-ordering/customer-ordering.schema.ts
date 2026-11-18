import { z } from 'zod'
import type { MenuItem } from '#/lib/api/public-ordering'

const phoneMessage = 'Masukkan nomor telepon yang dapat dihubungi.'

/** Mirrors the backend `normalizePhone`: the number must become valid E.164. */
function normalizesToE164(value: string) {
  const compact = value.replace(/[ ()-]/g, '')
  const normalized = compact.startsWith('00')
    ? `+${compact.slice(2)}`
    : compact.startsWith('0')
      ? `+62${compact.slice(1)}`
      : compact.startsWith('+')
        ? compact
        : `+${compact}`
  return /^\+[1-9][0-9]{7,14}$/.test(normalized)
}

// Text limits apply to the raw value, as the old `maxLength` attributes did.
export const checkoutSchema = z.object({
  customerName: z.string().max(120, 'Nama maksimal 120 karakter.'),
  customerPhone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{8,20}$/, phoneMessage)
    .refine(normalizesToE164, phoneMessage),
  paymentMethod: z.enum(['cash', 'qris']),
})

/** Every option group must stay within its min/max, as the backend checks. */
export function cartItemSchema(item: MenuItem) {
  return z.object({
    optionChoiceIds: z.array(z.string()).superRefine((ids, context) => {
      const invalid = item.optionGroups.find((group) => {
        const count = group.choices.filter((choice) =>
          ids.includes(choice.id),
        ).length
        return count < group.minSelections || count > group.maxSelections
      })
      if (invalid)
        context.addIssue({
          code: 'custom',
          message: `${invalid.name} membutuhkan ${invalid.minSelections}–${invalid.maxSelections} pilihan.`,
        })
    }),
    note: z.string().max(200, 'Catatan maksimal 200 karakter.'),
    quantity: z.int().min(1).max(20),
  })
}

export type CheckoutValues = z.infer<typeof checkoutSchema>
export type CartItemValues = z.infer<ReturnType<typeof cartItemSchema>>
