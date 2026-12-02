const SESSION_KEY = 'tumbass-recommendation-session'

/**
 * Id acak per tab untuk kelompok pembanding rekomendasi (holdout). Bukan identitas
 * pelanggan; hilang saat tab ditutup. Tanpa sessionStorage, sesi tidak diukur.
 */
export function recommendationSession(): string | undefined {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY)
    if (stored) return stored
    const created = `tab_${crypto.randomUUID().replaceAll('-', '')}`
    sessionStorage.setItem(SESSION_KEY, created)
    return created
  } catch {
    return undefined
  }
}
