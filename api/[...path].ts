import { createHmac } from 'node:crypto'

const STRIPPED_HEADERS = [
  'connection',
  'content-length',
  'host',
  'x-forwarded-host',
  'x-tumbass-host',
  'x-tumbass-timestamp',
  'x-tumbass-signature',
]

export default async function handler(request: Request): Promise<Response> {
  const backendOrigin = process.env.BACKEND_ORIGIN
  const secret = process.env.INGRESS_SHARED_SECRET
  if (!backendOrigin || !secret || secret.length < 32) {
    return new Response('Frontend ingress belum dikonfigurasi', { status: 503 })
  }

  const requestUrl = new URL(request.url)
  const hostname = (request.headers.get('host') || '')
    .split(':')[0]
    .toLowerCase()
  const timestamp = Math.floor(Date.now() / 1000).toString()
  const payload = `${timestamp}\n${request.method.toUpperCase()}\n${requestUrl.pathname}\n${hostname}`
  const signature = createHmac('sha256', secret).update(payload).digest('hex')
  const headers = new Headers(request.headers)
  for (const header of STRIPPED_HEADERS) headers.delete(header)
  headers.set('x-tumbass-host', hostname)
  headers.set('x-tumbass-timestamp', timestamp)
  headers.set('x-tumbass-signature', signature)

  const target = new URL(
    `${requestUrl.pathname}${requestUrl.search}`,
    backendOrigin,
  )
  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body:
      request.method === 'GET' || request.method === 'HEAD'
        ? undefined
        : request.body,
    redirect: 'manual',
    // Required by Node fetch when streaming the incoming body.
    duplex: 'half',
  } as RequestInit & { duplex: 'half' })

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: upstream.headers,
  })
}
