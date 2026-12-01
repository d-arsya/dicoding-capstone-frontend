import type { ComplaintCategory } from '#/lib/api/complaints'

export const COMPLAINT_CATEGORY_LABEL: Record<ComplaintCategory, string> = {
  lama: 'Pesanan lama',
  salah_pesanan: 'Salah pesanan',
  kualitas_makanan: 'Kualitas makanan',
  pelayanan: 'Pelayanan',
  lainnya: 'Lainnya',
}

/** "baru saja", "5 menit lalu", "2 jam lalu" dari waktu keluhan masuk. */
export function minutesAgo(iso: string, now: number = Date.now()): string {
  const minutes = Math.max(
    0,
    Math.floor((now - new Date(iso).getTime()) / 60_000),
  )
  if (minutes < 1) return 'baru saja'
  if (minutes < 60) return `${minutes} menit lalu`
  return `${Math.floor(minutes / 60)} jam lalu`
}
