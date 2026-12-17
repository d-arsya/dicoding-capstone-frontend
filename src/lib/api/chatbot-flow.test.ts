import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createChatSession, getChatHistory, streamChatMessage } from './chatbot'
import type { ChatEvent, ChatSession } from './chatbot'
import { installApiAdapter } from '#/test/api-adapter'

const session: ChatSession = {
  token: 'session-token',
  sessionId: 'session-1',
  expiresAt: '2026-12-17T12:00:00Z',
}
let api: ReturnType<typeof installApiAdapter>

beforeEach(() => {
  api = installApiAdapter()
})
afterEach(() => {
  api.restore()
  vi.unstubAllGlobals()
})

describe('chatbot frontend boundary', () => {
  it('creates a table-scoped session and turns API failures into typed errors', async () => {
    api.respondWith(session)
    expect(await createChatSession('table/one', 'previous-token')).toEqual(
      session,
    )
    expect(api.calls[0]?.url).toBe(
      '/api/v1/public/tables/table%2Fone/chat-sessions',
    )
    expect(JSON.parse(String(api.calls[0]?.data))).toEqual({
      previousToken: 'previous-token',
    })

    api.rejectWith(404, {
      error: { code: 'TABLE_NOT_FOUND', message: 'Meja tidak ditemukan' },
    })
    await expect(createChatSession('invalid')).rejects.toMatchObject({
      code: 'TABLE_NOT_FOUND',
      status: 404,
    })
  })

  it('sends the session bearer only to the table history endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            pesan: [{ peran: 'pengguna', teks: 'Halo', kartu: [] }],
          },
        }),
        { status: 200 },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    expect(await getChatHistory('table/one', session)).toEqual([
      { peran: 'pengguna', teks: 'Halo', kartu: [] },
    ])
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/public/tables/table%2Fone/chat/history',
      { headers: { Authorization: 'Bearer session-token' } },
    )
  })

  it('accepts valid SSE events and ignores malformed or unsupported events', async () => {
    const body = [
      ': ping',
      '',
      'event: teks',
      'data: {"delta":"Halo"}',
      '',
      'event: keranjang_berubah',
      'data: {"operasi":[{"op":"tambah","menuItemId":"tea","optionChoiceIds":[],"note":"","quantity":1}]}',
      '',
      'event: keranjang_berubah',
      'data: {"operasi":[{"op":"tambah","quantity":0}]}',
      '',
      'event: unknown',
      'data: {}',
      '',
    ].join('\n')
    const fetchMock = vi.fn().mockResolvedValue(new Response(body))
    vi.stubGlobal('fetch', fetchMock)
    const received: ChatEvent[] = []
    const input = {
      message: 'Tambah teh',
      cart: [],
      clientMessageId: 'message-1',
    }

    await streamChatMessage('table/one', session, input, (event) =>
      received.push(event),
    )
    expect(received).toEqual([
      { event: 'teks', data: { delta: 'Halo' } },
      {
        event: 'keranjang_berubah',
        data: {
          operasi: [
            {
              op: 'tambah',
              menuItemId: 'tea',
              optionChoiceIds: [],
              note: '',
              quantity: 1,
            },
          ],
        },
      },
    ])
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/public/tables/table%2Fone/chat/messages',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Authorization: 'Bearer session-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      }),
    )
  })

  it('rejects failed chat responses without turning them into an empty reply', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              kode: 'TOKEN_INVALID',
              pesan: 'Session expired',
            }),
            { status: 401 },
          ),
        ),
      ),
    )
    await expect(getChatHistory('table', session)).rejects.toMatchObject({
      code: 'TOKEN_INVALID',
      status: 401,
    })
    await expect(
      streamChatMessage(
        'table',
        session,
        { message: 'Halo', cart: [], clientMessageId: 'message-1' },
        () => undefined,
      ),
    ).rejects.toMatchObject({ code: 'TOKEN_INVALID', status: 401 })
  })
})
