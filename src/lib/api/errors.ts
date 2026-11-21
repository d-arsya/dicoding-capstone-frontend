import axios from 'axios'
import { ChatbotError } from './chatbot'

type ErrorBody =
  | {
      error?: { code?: string; message?: string } | string
      message?: string
    }
  | undefined

// UI wording for codes where the screen needs more context than the API message.
const localizedErrors: Record<string, string> = {
  INVALID_CREDENTIALS: 'Email atau kata sandi tidak valid.',
  CURRENT_PASSWORD_INVALID: 'Kata sandi saat ini tidak valid.',
  EMAIL_ALREADY_EXISTS: 'Email sudah digunakan oleh akun lain.',
  STAFF_SCOPE_FORBIDDEN: 'Anda tidak memiliki akses untuk mengelola akun ini.',
  SESSION_REVOKED: 'Sesi sudah tidak aktif. Silakan masuk kembali.',
  PASSWORD_CHANGE_REQUIRED: 'Ganti kata sandi sementara sebelum melanjutkan.',
  INGREDIENT_NAME_EXISTS: 'Nama bahan sudah digunakan.',
  INGREDIENT_IN_USE: 'Bahan masih digunakan dan tidak dapat dinonaktifkan.',
  EXPIRY_POLICY_CONFLICT:
    'Aturan kedaluwarsa bertentangan dengan stok yang ada.',
  EXPIRY_REQUIRED: 'Tanggal kedaluwarsa wajib diisi untuk bahan ini.',
  EXPIRY_INVALID: 'Tanggal kedaluwarsa tidak valid.',
  PURCHASE_DATE_INVALID: 'Tanggal pembelian tidak valid.',
  PURCHASE_NOT_EDITABLE: 'Pembelian ini tidak lagi dapat diubah.',
  PURCHASE_ALREADY_RECEIVED: 'Pembelian sudah pernah diterima.',
  BOM_REVISION_CONFLICT:
    'Resep telah berubah. Data terbaru sedang dimuat ulang.',
  BOM_INVALID: 'Komponen resep tidak valid.',
  STOCK_OPNAME_ACTIVE: 'Masih ada Stock Opname yang sedang dihitung.',
  STOCK_OPNAME_REVISION_CONFLICT:
    'Stock Opname telah berubah. Data terbaru sedang dimuat ulang.',
  STOCK_OPNAME_INCOMPLETE: 'Semua bahan harus dihitung sebelum diposting.',
  STOCK_OPNAME_REASON_REQUIRED: 'Alasan selisih stok wajib dipilih.',
  STOCK_OPNAME_GAIN_COST_REQUIRED:
    'Nilai rupiah untuk tambahan stok wajib diisi.',
  STOCK_OPNAME_GAIN_EXPIRY_REQUIRED:
    'Tanggal kedaluwarsa tambahan stok wajib diisi.',
  STOCK_OPNAME_GAIN_EXPIRY_INVALID:
    'Tanggal kedaluwarsa tambahan stok sudah lewat.',
  OPNAME_STOCK_CHANGED:
    'Stok telah berubah dan bahan terkait harus dihitung ulang.',
}

// Kode layanan chatbot (kontrak-chatbot.md 5.2); terpisah karena kodenya bukan milik Nest.
const chatbotErrors: Record<string, string> = {
  RATE_LIMITED: 'Terlalu banyak pesan. Tunggu sebentar, ya.',
  TURN_IN_PROGRESS: 'Balasan sebelumnya masih diproses.',
  MESSAGE_TOO_LONG: 'Pesan maksimal 500 karakter.',
  TOKEN_EXPIRED: 'Sesi chat berakhir. Kirim ulang pesannya.',
  TOKEN_INVALID: 'Sesi chat berakhir. Kirim ulang pesannya.',
  UPSTREAM_UNAVAILABLE:
    'Asisten sedang bermasalah. Anda tetap bisa memesan lewat menu.',
  NETWORK_ERROR:
    'Asisten sedang bermasalah. Anda tetap bisa memesan lewat menu.',
}

export function apiErrorCode(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) return undefined
  const body = error.response?.data as ErrorBody
  return typeof body?.error === 'object' ? body.error.code : undefined
}

/** Indonesian message for an API failure: UI wording, then the API message, then `fallback`. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ChatbotError) {
    return chatbotErrors[error.code] ?? (error.message || fallback)
  }
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback
  }
  const body = error.response?.data as ErrorBody
  const code = apiErrorCode(error)
  return (
    (code && localizedErrors[code]) ||
    (typeof body?.error === 'object' ? body.error.message : body?.error) ||
    body?.message ||
    fallback
  )
}
