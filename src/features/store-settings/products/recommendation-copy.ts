import type { RecommendationRole } from '#/lib/api/recommendation'

/** Arti peran kategori untuk rekomendasi (rencana-rekomendasi.md 3.2). */
export const RECOMMENDATION_ROLE_OPTIONS: ReadonlyArray<{
  value: RecommendationRole
  label: string
}> = [
  { value: 'utama', label: 'Makanan utama' },
  { value: 'minuman', label: 'Minuman' },
  { value: 'pendamping', label: 'Pendamping (camilan, sayur, nasi)' },
  { value: 'sambal', label: 'Sambal' },
  { value: 'penutup', label: 'Penutup' },
  { value: 'paket', label: 'Paket' },
  { value: 'lainnya', label: 'Tidak direkomendasikan otomatis' },
]

export const MAX_COMPANIONS = 5
