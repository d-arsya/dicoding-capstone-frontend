import { z } from 'zod'

// Limits mirror backend/src/platform/platform.schemas.ts, which trims before checking length.
const requiredText = (label: string, max: number) =>
  z
    .string()
    .refine((value) => value.trim().length > 0, `${label} wajib diisi.`)
    .refine(
      (value) => value.trim().length <= max,
      `${label} maksimal ${max} karakter.`,
    )

const email = z.email('Masukkan email yang valid.')
const password = z
  .string()
  .min(8, 'Kata sandi minimal 8 karakter.')
  .max(128, 'Kata sandi maksimal 128 karakter.')
const pin = z.string().regex(/^\d{4}$/, 'PIN harus 4 digit angka.')

const tenantProfile = {
  name: requiredText('Nama restoran', 120),
  slug: z
    .string()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug hanya boleh huruf kecil, angka, dan tanda hubung.',
    )
    .max(80, 'Slug maksimal 80 karakter.'),
  hostname: requiredText('Hostname', 253),
  city: requiredText('Kota', 120),
  timezone: requiredText('Zona waktu', 64),
  qrBaseUrl: z.url('Masukkan URL yang valid.'),
  orderExpiryMinutes: z
    .string()
    .regex(/^\d+$/, 'Isi masa berlaku pesanan dalam menit.')
    .transform(Number)
    .pipe(
      z
        .number()
        .min(5, 'Masa berlaku pesanan minimal 5 menit.')
        .max(120, 'Masa berlaku pesanan maksimal 120 menit.'),
    ),
}

export const platformLoginSchema = z.object({ email, password })

export const createTenantSchema = z.object({
  ...tenantProfile,
  ownerDisplayName: requiredText('Nama Owner', 120),
  ownerEmail: email,
  ownerPassword: password,
  ownerPin: pin,
})

export const editTenantSchema = z.object(tenantProfile)

export const editTenantOwnerSchema = z.object({
  displayName: requiredText('Nama Owner', 120),
  email,
})

export const resetOwnerCredentialsSchema = z.object({ password, pin })

export const recordPayoutSchema = z.object({
  transferAmount: z
    .string()
    .min(1, 'Jumlah transfer wajib diisi.')
    .regex(/^\d+$/, 'Jumlah transfer harus angka bulat.')
    .transform(Number)
    .pipe(z.number().min(1000, 'Minimal transfer Rp 1.000.')),
  disbursementFee: z
    .string()
    .regex(/^\d*$/, 'Biaya transfer harus angka bulat.')
    .transform((val) => (val ? Number(val) : 0))
    .pipe(z.number().min(0, 'Biaya transfer tidak boleh negatif.')),
  transferDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal YYYY-MM-DD.'),
  proofStorageKey: requiredText('Kunci bukti transfer', 255),
  bankName: requiredText('Nama bank', 64),
  accountNumber: requiredText('Nomor rekening', 64),
  accountHolderName: requiredText('Nama pemilik rekening', 120),
  referenceNumber: z.string().max(100).optional(),
  notes: z.string().max(500).optional(),
})

export type PlatformLoginValues = z.infer<typeof platformLoginSchema>
export type CreateTenantFormValues = z.input<typeof createTenantSchema>
export type CreateTenantValues = z.infer<typeof createTenantSchema>
export type EditTenantFormValues = z.input<typeof editTenantSchema>
export type EditTenantValues = z.infer<typeof editTenantSchema>
export type EditTenantOwnerValues = z.infer<typeof editTenantOwnerSchema>
export type ResetOwnerCredentialsValues = z.infer<
  typeof resetOwnerCredentialsSchema
>
export type RecordPayoutFormValues = z.input<typeof recordPayoutSchema>
export type RecordPayoutValues = z.infer<typeof recordPayoutSchema>
