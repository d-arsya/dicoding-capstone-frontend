// Not `formatRupiah`: keeps the exact output customers saw (no-break space).
export const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})
