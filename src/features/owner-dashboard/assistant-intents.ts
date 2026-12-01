import type { components } from '#/lib/api/openapi.generated'

export type AssistantIntents = components['schemas']['AssistantIntentsDto']
export type IntentCounts = components['schemas']['AssistantIntentCountsDto']
export type IntentHealth = components['schemas']['AssistantIntentHealthDto']
export type IntentKey = keyof IntentCounts

/** Urutan tampilan dan nama label intent v1 (kontrak-chatbot.md 5.8). */
export const INTENT_ROWS: ReadonlyArray<{
  key: IntentKey
  label: string
  note: string
  color: string
}> = [
  {
    key: 'pemesanan',
    label: 'Pemesanan',
    note: 'Menambah, mengubah, atau menyelesaikan pesanan',
    color: 'var(--chart-1)',
  },
  {
    key: 'tanya_menu',
    label: 'Tanya menu',
    note: 'Daftar menu, harga, rekomendasi',
    color: 'var(--chart-2)',
  },
  {
    key: 'info_resto',
    label: 'Info resto',
    note: 'Jam buka, wifi, pembayaran, fasilitas',
    color: 'var(--chart-3)',
  },
  {
    key: 'keluhan',
    label: 'Keluhan',
    note: 'Pesanan lama, salah, kualitas, pelayanan',
    color: 'var(--destructive)',
  },
  {
    key: 'sapaan_penutup',
    label: 'Sapaan & penutup',
    note: 'Salam dan terima kasih',
    color: 'var(--chart-4)',
  },
  {
    key: 'di_luar_topik',
    label: 'Di luar topik',
    note: 'Tidak terkait restoran',
    color: 'var(--chart-5)',
  },
  {
    key: 'belum_berlabel',
    label: 'Belum berlabel',
    note: 'Pelabelan gagal atau belum selesai',
    color: 'var(--muted-foreground)',
  },
]

export function totalMessages(counts: IntentCounts): number {
  return INTENT_ROWS.reduce((total, row) => total + counts[row.key], 0)
}

/** Basis poin tiap label dari semua pesan pelanggan (termasuk belum berlabel). */
export function intentShares(
  counts: IntentCounts,
): Array<(typeof INTENT_ROWS)[number] & { count: number; bps: number | null }> {
  const total = totalMessages(counts)
  return INTENT_ROWS.map((row) => ({
    ...row,
    count: counts[row.key],
    bps: total ? Math.round((counts[row.key] * 10_000) / total) : null,
  }))
}

/** Porsi label dari tiap sumber dan seberapa sering model berbeda dengan LLM. */
export function healthSummary(health: IntentHealth) {
  const { aturan, model, llm } = health.bySource
  const labeled = aturan + model + llm
  const share = (part: number) =>
    labeled ? Math.round((part * 10_000) / labeled) : null
  return {
    labeled,
    aturanBps: share(aturan),
    modelBps: share(model),
    llmBps: share(llm),
    disagreementBps: health.llmChecked
      ? Math.round((health.modelLlmDisagreed * 10_000) / health.llmChecked)
      : null,
  }
}
