import { describe, expect, it, vi } from 'vitest'
import { ChatbotError } from '#/lib/api/chatbot'
import type { ChatSession } from '#/lib/api/chatbot'
import { apiErrorMessage } from '#/lib/api/errors'
import { sendWithSession } from './use-chatbot'

const session: ChatSession = {
  token: 'token',
  sessionId: 'session',
  expiresAt: '2026-11-21T12:00:00.000Z',
}
const input = { message: 'halo', cart: [], clientMessageId: 'message-1' }

function controls() {
  return {
    tableToken: 'table-token-123',
    getSession: vi.fn().mockResolvedValue(session),
    resetSession: vi.fn(),
    markUnavailable: vi.fn(),
  }
}

describe('sendWithSession', () => {
  it('renews an expired token and resends the same message once', async () => {
    const chat = controls()
    const stream = vi
      .fn()
      .mockRejectedValueOnce(new ChatbotError('TOKEN_EXPIRED', 'x', 401))
      .mockResolvedValueOnce(undefined)

    await sendWithSession(chat, input, () => undefined, stream)

    expect(chat.getSession).toHaveBeenCalledWith({ renew: true })
    expect(stream).toHaveBeenCalledTimes(2)
    expect(stream.mock.calls[1]?.[0]).toBe('table-token-123')
    expect(stream.mock.calls[1]?.[1]).toBe(session)
    expect(stream.mock.calls[1]?.[2]).toBe(input)
  })

  it('does not renew twice for the same message', async () => {
    const stream = vi
      .fn()
      .mockRejectedValue(new ChatbotError('TOKEN_EXPIRED', 'x', 401))

    await expect(
      sendWithSession(controls(), input, () => undefined, stream),
    ).rejects.toMatchObject({ code: 'TOKEN_EXPIRED' })
    expect(stream).toHaveBeenCalledTimes(2)
  })

  it('drops the session on an invalid token and hides a disabled chatbot', async () => {
    const chat = controls()
    const invalid = vi
      .fn()
      .mockRejectedValue(new ChatbotError('TOKEN_INVALID', 'x', 401))
    const disabled = vi
      .fn()
      .mockRejectedValue(new ChatbotError('CHATBOT_DISABLED', 'x', 403))

    await expect(
      sendWithSession(chat, input, () => undefined, invalid),
    ).rejects.toBeInstanceOf(ChatbotError)
    await expect(
      sendWithSession(chat, input, () => undefined, disabled),
    ).rejects.toBeInstanceOf(ChatbotError)

    expect(chat.resetSession).toHaveBeenCalledTimes(1)
    expect(chat.markUnavailable).toHaveBeenCalledTimes(1)
  })

  it('turns network failures into an Indonesian chatbot error', async () => {
    const stream = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))

    const failure = await sendWithSession(
      controls(),
      input,
      () => undefined,
      stream,
    ).catch((error: unknown) => error)

    expect(failure).toMatchObject({ code: 'NETWORK_ERROR' })
    expect(apiErrorMessage(failure, 'Pesan belum terkirim.')).toBe(
      'Asisten sedang bermasalah. Anda tetap bisa memesan lewat menu.',
    )
  })
})
