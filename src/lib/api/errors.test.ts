import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'
import { apiErrorCode, apiErrorMessage } from './errors'

function apiError(data: unknown) {
  const headers = new AxiosHeaders()
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, null, {
    data,
    status: 409,
    statusText: 'Conflict',
    headers,
    config: { headers },
  })
}

describe('apiErrorMessage', () => {
  it('prefers UI wording for known error codes', () => {
    const error = apiError({
      error: { code: 'INGREDIENT_IN_USE', message: 'Bahan masih digunakan' },
    })
    expect(apiErrorCode(error)).toBe('INGREDIENT_IN_USE')
    expect(apiErrorMessage(error, 'Gagal')).toBe(
      'Bahan masih digunakan dan tidak dapat dinonaktifkan.',
    )
  })

  it('falls back to the API message, then a string error, then fallback', () => {
    expect(
      apiErrorMessage(
        apiError({ error: { code: 'X', message: 'Meja tidak ditemukan' } }),
        'Gagal',
      ),
    ).toBe('Meja tidak ditemukan')
    expect(apiErrorMessage(apiError({ error: 'Tidak valid' }), 'Gagal')).toBe(
      'Tidak valid',
    )
    expect(apiErrorMessage(apiError(undefined), 'Gagal')).toBe('Gagal')
  })

  it('uses the message of non-API errors', () => {
    expect(
      apiErrorMessage(new Error('Tambahkan minimal satu menu.'), 'x'),
    ).toBe('Tambahkan minimal satu menu.')
    expect(apiErrorMessage('boom', 'Gagal')).toBe('Gagal')
  })
})
