import { Link } from '@tanstack/react-router'
import { ShieldCheck, Store, Users } from 'lucide-react'
import type { HostContextData } from '#/app/host-context'
import { Badge } from '#/components/ui/badge'
import { Card, CardContent } from '#/components/ui/card'
import type { TenantSession } from '#/lib/api/tenant'
import { TenantShell, roleLabels } from './tenant-shell'

export function TenantHomePage({
  host,
  session,
}: {
  host: HostContextData
  session: TenantSession
}) {
  const tenant = host.tenant!
  const canManageStaff =
    session.user.role === 'owner' || session.user.role === 'admin'

  return (
    <TenantShell tenantName={tenant.name} user={session.user}>
      <section>
        <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
          Beranda tenant
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
          Halo, {session.user.displayName}
        </h1>
        <p className="mt-3 max-w-2xl text-[13px] leading-6 text-muted-foreground">
          Authentication tenant sudah aktif. Modul operasional lain akan
          tersedia setelah integrasi datanya selesai.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <Store aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-[12px] text-muted-foreground">
                  Tenant aktif
                </p>
                <h2 className="mt-1 text-lg font-bold">{tenant.name}</h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  {tenant.city} · {tenant.timezone}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-success-soft text-success-foreground">
                <ShieldCheck aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] text-muted-foreground">Sesi Anda</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-bold">
                    {session.user.email}
                  </h2>
                  <Badge variant="info">{roleLabels[session.user.role]}</Badge>
                </div>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Sesi terverifikasi untuk hostname tenant ini.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {canManageStaff ? (
          <Link
            to="/staff"
            className="mt-5 flex items-center gap-4 rounded-[var(--radius-2xl)] border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition-colors hover:border-primary"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary-soft text-warning-foreground">
              <Users aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block text-[14px]">Kelola staf</strong>
              <span className="mt-1 block text-[12px] text-muted-foreground">
                {session.user.role === 'owner'
                  ? 'Buat dan kelola akun Admin.'
                  : 'Buat dan kelola akun Kasir.'}
              </span>
            </span>
            <span aria-hidden="true" className="font-bold">
              →
            </span>
          </Link>
        ) : null}
      </section>
    </TenantShell>
  )
}
