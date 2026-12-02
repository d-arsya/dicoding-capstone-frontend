import { z } from 'zod'
import type { MenuItem } from '#/lib/api/public-ordering'

// Text limits apply to the raw value, as the old `maxLength` attributes did.
export const shiftCashSchema = z.object({
  amount: z
    .int('Nominal harus bilangan bulat.')
    .min(0, 'Nominal tidak boleh negatif.'),
})

export const proofRejectionSchema = z
  .object({
    rejectionCode: z.enum([
      'unreadable',
      'amount_mismatch',
      'wrong_recipient',
      'duplicate',
      'other',
    ]),
    rejectionNote: z.string().max(200, 'Catatan maksimal 200 karakter.'),
  })
  .refine(
    (value) =>
      value.rejectionCode !== 'other' || /\S/.test(value.rejectionNote),
    {
      path: ['rejectionNote'],
      message: 'Catatan wajib diisi untuk alasan lainnya.',
    },
  )

export const manualQrisSchema = z.object({
  externalReference: z
    .string()
    .max(120, 'Referensi eksternal maksimal 120 karakter.'),
  verified: z
    .boolean()
    .refine(
      (value) => value,
      'Centang konfirmasi setelah memverifikasi di aplikasi merchant.',
    ),
})

export const voidOrderSchema = z.object({
  reason: z
    .string()
    .regex(/\S/, 'Alasan wajib diisi.')
    .max(200, 'Alasan maksimal 200 karakter.'),
  ownerPin: z.string().regex(/^\d{4}$/, 'PIN Owner harus 4 digit angka.'),
})

const draftLineSchema = z
  .object({
    menu: z.custom<MenuItem>(),
    quantity: z.int().min(1).max(20),
    note: z.string().max(200, 'Catatan maksimal 200 karakter.'),
    optionChoiceIds: z.array(z.string()),
    recommendationRequestId: z.string().optional(),
  })
  .superRefine((line, context) => {
    const incomplete = line.menu.optionGroups.some((group) => {
      const count = group.choices.filter((choice) =>
        line.optionChoiceIds.includes(choice.id),
      ).length
      return count < group.minSelections || count > group.maxSelections
    })
    if (incomplete)
      context.addIssue({
        code: 'custom',
        path: ['optionChoiceIds'],
        message: `Pilihan untuk ${line.menu.name} belum lengkap.`,
      })
  })

/** Item limits mirror the backend order schema. */
export const additionalOrderSchema = z.object({
  paymentMethod: z.enum(['cash', 'qris']),
  items: z
    .array(draftLineSchema)
    .min(1, 'Tambahkan minimal satu menu.')
    .max(30, 'Maksimal 30 menu dalam satu invoice.')
    .refine(
      (items) => items.reduce((total, line) => total + line.quantity, 0) <= 100,
      'Jumlah total tidak boleh melebihi 100.',
    ),
})

export type ShiftCashValues = z.infer<typeof shiftCashSchema>
export type ProofRejectionValues = z.infer<typeof proofRejectionSchema>
export type ManualQrisValues = z.infer<typeof manualQrisSchema>
export type VoidOrderValues = z.infer<typeof voidOrderSchema>
export type AdditionalOrderValues = z.infer<typeof additionalOrderSchema>
export type DraftLine = AdditionalOrderValues['items'][number]
