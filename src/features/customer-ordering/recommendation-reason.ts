import type { RecommendedMenu } from '#/lib/api/recommendation'

const MEAL_TIME_LABEL: Record<string, string> = {
  pagi: 'pagi',
  siang: 'siang',
  sore: 'sore',
  malam: 'malam',
}

/**
 * Teks alasan di kartu rekomendasi (rencana-rekomendasi.md 4.3). Disusun dari sumber
 * dan menu acuan, bukan teks bebas dari layanan AI. Margin tidak pernah jadi alasan.
 */
export function recommendationReason(
  item: Pick<RecommendedMenu, 'source' | 'anchor'>,
  mealTime: string,
  menuName: (menuItemId: string) => string | undefined,
): string {
  const anchorName = item.anchor ? menuName(item.anchor) : undefined
  switch (item.source) {
    case 'kurasi':
      return anchorName ? `Cocok dengan ${anchorName}` : 'Pilihan restoran'
    case 'pembelian_bersama':
      return anchorName
        ? `Sering dipesan bersama ${anchorName}`
        : 'Sering dipesan bersama'
    case 'kategori':
      return 'Pas untuk melengkapi pesanan'
    case 'terlaris':
      return `Paling laris ${MEAL_TIME_LABEL[mealTime] ?? ''} ini`.replace(
        '  ',
        ' ',
      )
    case 'andalan':
      return 'Andalan kami'
    default:
      return 'Paling laris'
  }
}
