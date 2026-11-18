// Not `formatRupiah`: the receipt relies on this exact output (no-break space).
export const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export function statusLabel(status: string) {
  return (
    {
      paid: 'diproses',
      processing: 'siap disajikan',
      ready: 'selesai',
      delivered: 'selesai',
      expired: 'Kedaluwarsa',
      voided: 'Dibatalkan',
    }[status] ?? status
  )
}

export function paymentLabel(status: string) {
  return (
    {
      pending_payment: 'Menunggu pembayaran',
      pending_proof: 'Menunggu bukti',
      pending_verification: 'Review QRIS',
      rejected: 'Bukti ditolak',
      paid: 'Lunas',
      expired: 'Kedaluwarsa',
      voided: 'Dibatalkan',
    }[status] ?? status
  )
}

export function formatTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}
