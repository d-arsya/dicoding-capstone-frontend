import { createContext, useContext, useEffect } from 'react'
import type { ReactNode } from 'react'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { apiClient } from '#/lib/api/client'

export type FrontendSurface = 'public' | 'platform' | 'tenant'

export interface HostContextData {
  surface: FrontendSurface
  hostname: string
  tenant: {
    id: string
    name: string
    slug: string
    city: string
    timezone: string
  } | null
}

const HostContext = createContext<HostContextData | null>(null)

export function hostContextQueryOptions(hostname: string) {
  return queryOptions({
    queryKey: ['host-context', hostname] as const,
    queryFn: async () => {
      const response = await apiClient.get<{ data: HostContextData }>(
        '/api/v1/public/host-context',
      )
      return response.data.data
    },
    staleTime: Number.POSITIVE_INFINITY,
    retry: 1,
  })
}

export function HostContextProvider({ children }: { children: ReactNode }) {
  const query = useQuery(hostContextQueryOptions(window.location.hostname))

  useEffect(() => {
    if (query.data?.surface === 'tenant' && query.data.tenant) {
      document.title = `${query.data.tenant.name} | Tumbass`
    } else if (query.data?.surface === 'platform') {
      document.title = 'Platform Admin | Tumbass'
    } else if (query.data?.surface === 'public') {
      document.title = 'Tumbass'
    }

    if (
      query.data?.surface === 'platform' &&
      !window.location.pathname.startsWith('/platform')
    ) {
      window.location.replace('/platform')
    }
  }, [query.data])

  if (query.isPending) {
    return <HostState title="Memeriksa domain…" />
  }
  if (query.isError) {
    return (
      <HostState
        title="Domain tidak dapat digunakan"
        description="Hostname tidak dikenal, tenant belum aktif, atau API sedang tidak tersedia."
        actionLabel="Coba lagi"
        onAction={() => void query.refetch()}
      />
    )
  }

  const path = window.location.pathname
  const platformPath = path.startsWith('/platform')
  const tenantPath =
    path.startsWith('/login') ||
    path.startsWith('/app') ||
    path.startsWith('/staff') ||
    path.startsWith('/change-password') ||
    path.startsWith('/dashboard') ||
    path.startsWith('/inventory') ||
    path.startsWith('/settings')
  const mismatched =
    (platformPath && query.data.surface !== 'platform') ||
    (tenantPath && query.data.surface !== 'tenant')
  if (mismatched) {
    return (
      <HostState
        title="Halaman tidak tersedia di domain ini"
        description="Buka halaman dari hostname yang sesuai dengan surface aplikasi."
      />
    )
  }

  return (
    <HostContext.Provider value={query.data}>{children}</HostContext.Provider>
  )
}

export function useHostContext(): HostContextData {
  const context = useContext(HostContext)
  if (!context) throw new Error('HostContextProvider is missing')
  return context
}

function HostState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-background p-6">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-foreground">{title}</h1>
        {description && (
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        )}
        {actionLabel && onAction && (
          <button
            type="button"
            className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
            onClick={onAction}
          >
            {actionLabel}
          </button>
        )}
      </section>
    </main>
  )
}
