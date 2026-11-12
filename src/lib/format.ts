const rupiahNumber = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
})

/** `5980000` → `Rp 5.980.000`; negative amounts use a true minus sign. */
export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? '−' : ''
  return `${sign}Rp ${rupiahNumber.format(Math.abs(amount))}`
}

/** `64000` → `64.000` (no currency symbol), for inputs with an "Rp" prefix. */
export function formatThousands(amount: number): string {
  return rupiahNumber.format(amount)
}
