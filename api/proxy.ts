import { createHmac } from 'node:crypto'

const INTERNAL_PATH_PARAM = '__tumbass_path'

const STRIPPED_REQUEST_HEADERS = [
  'accept-encoding',
  'connection',
  'content-length',
  'host',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'x-forwarded-host',
  'x-tumbass-host',
  'x-tumbass-timestamp',
  'x-tumbass-signature',
]

function configurationError(): Response {
  return new Response('Frontend ingress belum dikonfigurasi', { status: 503 })
}

function normalizeHostname(host: string): string {
  return host.trim().split(':')[0]?.toLowerCase() ?? ''
}

function createTargetUrl(requestUrl: URL, backendOrigin: string): URL | null {
  const capturedPath = requestUrl.searchParams.get(INTERNAL_PATH_PARAM)
  if (!capturedPath) return null

  let target: URL
  try {
    target = new URL(`/api/${capturedPath.replace(/^\/+/, '')}`, backendOrigin)
  } catch {
    return null
  }
  if (!target.pathname.startsWith('/api/')) return null

  const searchParams = new URLSearchParams(requestUrl.searchParams)
  searchParams.delete(INTERNAL_PATH_PARAM)
  target.search = searchParams.toString()
  return target
}

async function proxy(request: Request): Promise<Response> {
  const backendOrigin = process.env.BACKEND_ORIGIN
  const secret = process.env.INGRESS_SHARED_SECRET
  if (!backendOrigin || !secret || secret.length < 32) {
    return configurationError()
  }

  const requestUrl = new URL(request.url)
  const target = createTargetUrl(requestUrl, backendOrigin)
  if (!target) {
    return new Response('Path API tidak valid', { status: 400 })
  }

  const hostname = normalizeHostname(request.headers.get('host') ?? '')
  if (!hostname) return new Response('Hostname tidak valid', { status: 400 })

  const timestamp = Math.floor(Date.now() / 1000).toString()
  const payload = `${timestamp}\n${request.method.toUpperCase()}\n${target.pathname}\n${hostname}`
  const signature = createHmac('sha256', secret).update(payload).digest('hex')
  const headers = new Headers(request.headers)
  for (const header of STRIPPED_REQUEST_HEADERS) headers.delete(header)
  headers.set('x-tumbass-host', hostname)
  headers.set('x-tumbass-timestamp', timestamp)
  headers.set('x-tumbass-signature', signature)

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

  const responseHeaders = new Headers(upstream.headers)
  responseHeaders.delete('content-encoding')
  responseHeaders.delete('content-length')
  responseHeaders.delete('transfer-encoding')

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  })
}

export default { fetch: proxy }
