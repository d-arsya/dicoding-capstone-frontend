import { z } from 'zod'
import { dayCount, validDate } from './reporting-search'

export const customRangeSchema = z
  .object({ from: z.string(), to: z.string() })
  .superRefine(({ from, to }, context) => {
    if (!validDate(from) || !validDate(to) || from > to)
      context.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'Periksa kembali tanggal mulai dan selesai.',
      })
    else if (dayCount(from, to) > 366)
      context.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'Rentang laporan maksimal 366 hari.',
      })
  })

export type CustomRangeValues = z.infer<typeof customRangeSchema>
