import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatbotError } from '#/lib/api/chatbot'
import type { ChatSession } from '#/lib/api/chatbot'
import { apiErrorMessage } from '#/lib/api/errors'
import { chatSessionTokenForOrder, sendWithSession } from './use-chatbot'
import { orderRequest } from './use-public-ordering'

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

describe('chat attribution for orders', () => {
  const tableToken = 'table-token-123'
  const order = {
    customerPhone: '081234567890',
    paymentMethod: 'cash' as const,
    items: [{ menuItemId: 'menu-1', quantity: 1, optionChoiceIds: [] }],
  }

  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const storeSession = (value: ChatSession) =>
    sessionStorage.setItem(
      `tumbass:chat:v1:${tableToken}`,
      JSON.stringify(value),
    )

  it('attributes an order only after a message was sent in that session', async () => {
    storeSession(session)
    expect(chatSessionTokenForOrder(tableToken)).toBeUndefined()

    await sendWithSession(controls(), input, () => undefined, vi.fn())

    expect(chatSessionTokenForOrder(tableToken)).toBe('token')
  })

  it('does not attribute a newer session that has not chatted yet', async () => {
    storeSession(session)
    await sendWithSession(controls(), input, () => undefined, vi.fn())
    storeSession({ ...session, token: 'token-2', sessionId: 'session-2' })

    expect(chatSessionTokenForOrder(tableToken)).toBeUndefined()
  })

  it('does not mark a session when sending fails', async () => {
    storeSession(session)
    const failing = vi
      .fn()
      .mockRejectedValue(new ChatbotError('RATE_LIMITED', 'x', 429))

    await expect(
      sendWithSession(controls(), input, () => undefined, failing),
    ).rejects.toBeInstanceOf(ChatbotError)
    expect(chatSessionTokenForOrder(tableToken)).toBeUndefined()
  })

  it('keeps the idempotency key when the chat token is renewed', async () => {
    storeSession(session)
    await sendWithSession(controls(), input, () => undefined, vi.fn())
    const first = orderRequest(tableToken, order)
    storeSession({ ...session, token: 'renewed-token' })
    const retry = orderRequest(tableToken, order)

    expect(first.body).toEqual({ ...order, chatSessionToken: 'token' })
    expect(retry.body).toEqual({ ...order, chatSessionToken: 'renewed-token' })
    expect(retry.idempotencyKey).toBe(first.idempotencyKey)
  })

  it('sends the plain order when the chat was never used', () => {
    expect(orderRequest(tableToken, order).body).toEqual(order)
  })
})
