import { useState } from 'react'
import type { ComponentProps, FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Plus, Power, PowerOff, X } from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { InputField } from '#/components/ui/input'
import {
  createPlatformTenant,
  listPlatformTenants,
  setPlatformTenantStatus,
} from '#/lib/api/platform'
import type { CreateTenantInput, PlatformTenant } from '#/lib/api/platform'

const initialForm: CreateTenantInput = {
  name: '',
  slug: '',
  hostname: '',
  city: '',
  timezone: 'Asia/Jakarta',
  qrBaseUrl: 'https://www.tumbass.my.id/menu',
  orderExpiryMinutes: 15,
  ownerEmail: '',
  ownerDisplayName: '',
  ownerPassword: '',
  ownerPin: '',
}

export function TenantsPage() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<CreateTenantInput>(initialForm)
  const tenants = useQuery({
    queryKey: ['platform-tenants'],
    queryFn: listPlatformTenants,
  })
  const createTenant = useMutation({
    mutationFn: createPlatformTenant,
    onSuccess: () => {
      setForm(initialForm)
      setShowForm(false)
      void queryClient.invalidateQueries({ queryKey: ['platform-tenants'] })
    },
  })
  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string
      status: 'active' | 'inactive'
    }) => setPlatformTenantStatus(id, status),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['platform-tenants'] }),
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    createTenant.mutate(form)
  }

  return (
    <div className="flex flex-col gap-5 py-2 sm:gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-muted-foreground">
            Platform / Tenants
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Pengelolaan tenant
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Domain dan sertifikat dipasang manual. Tenant baru tetap pending
            sampai smoke test hostname selesai.
          </p>
        </div>
        <Button onClick={() => setShowForm((value) => !value)}>
          {showForm ? <X /> : <Plus />}
          {showForm ? 'Tutup form' : 'Buat tenant'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardContent className="p-5 sm:p-6">
            <form onSubmit={submit} className="space-y-5">
              <div>
                <h2 className="font-bold text-foreground">
                  Tenant dan Owner awal
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Kredensial awal diserahkan manual. Owner wajib mengganti kata
                  sandi pada login pertama.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label="Nama restoran"
                  value={form.name}
                  onChange={(name) => setForm({ ...form, name })}
                />
                <Field
                  label="Slug"
                  value={form.slug}
                  onChange={(slug) =>
                    setForm({ ...form, slug: slug.toLowerCase() })
                  }
                />
                <Field
                  label="Hostname"
                  value={form.hostname}
                  placeholder="restoran.tumbass.my.id"
                  onChange={(hostname) =>
                    setForm({ ...form, hostname: hostname.toLowerCase() })
                  }
                />
                <Field
                  label="Kota"
                  value={form.city}
                  onChange={(city) => setForm({ ...form, city })}
                />
                <Field
                  label="Timezone"
                  value={form.timezone}
                  onChange={(timezone) => setForm({ ...form, timezone })}
                />
                <Field
                  label="QR base URL"
                  type="url"
                  value={form.qrBaseUrl}
                  onChange={(qrBaseUrl) => setForm({ ...form, qrBaseUrl })}
                />
                <Field
                  label="Nama Owner"
                  value={form.ownerDisplayName}
                  onChange={(ownerDisplayName) =>
                    setForm({ ...form, ownerDisplayName })
                  }
                />
                <Field
                  label="Email Owner"
                  type="email"
                  value={form.ownerEmail}
                  onChange={(ownerEmail) => setForm({ ...form, ownerEmail })}
                />
                <Field
                  label="Kata sandi sementara"
                  type="password"
                  minLength={8}
                  value={form.ownerPassword}
                  onChange={(ownerPassword) =>
                    setForm({ ...form, ownerPassword })
                  }
                />
                <Field
                  label="PIN sementara (4 digit)"
                  inputMode="numeric"
                  pattern="\d{4}"
                  value={form.ownerPin}
                  onChange={(ownerPin) => setForm({ ...form, ownerPin })}
                />
              </div>
              {createTenant.isError && (
                <p role="alert" className="text-sm text-destructive">
                  Tenant gagal dibuat. Periksa hostname, slug, email, dan
                  kredensial awal.
                </p>
              )}
              <Button type="submit" loading={createTenant.isPending}>
                Buat tenant pending
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {tenants.isPending && <StateCard text="Memuat tenant…" />}
      {tenants.isError && (
        <StateCard text="Tenant gagal dimuat. Coba muat ulang halaman." />
      )}
      {tenants.data?.length === 0 && (
        <StateCard text="Belum ada tenant yang terdaftar." />
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        {tenants.data?.map((tenant) => (
          <TenantCard
            key={tenant.id}
            tenant={tenant}
            busy={statusMutation.isPending}
            onStatus={(status) =>
              statusMutation.mutate({ id: tenant.id, status })
            }
          />
        ))}
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  ...props
}: {
  label: string
  value: string
  onChange: (value: string) => void
} & Omit<ComponentProps<'input'>, 'value' | 'onChange'>) {
  return (
    <InputField
      label={label}
      required
      value={value}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    />
  )
}

function TenantCard({
  tenant,
  busy,
  onStatus,
}: {
  tenant: PlatformTenant
  busy: boolean
  onStatus: (status: 'active' | 'inactive') => void
}) {
  const badge =
    tenant.status === 'active'
      ? 'success'
      : tenant.status === 'pending'
        ? 'warning'
        : 'danger'
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
              <Building2 className="size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-bold text-foreground">
                {tenant.name}
              </h2>
              <p className="truncate text-xs text-muted-foreground">
                {tenant.hostname}
              </p>
            </div>
          </div>
          <Badge variant={badge}>{tenant.status}</Badge>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <Fact label="Slug" value={tenant.slug} />
          <Fact label="Kota" value={tenant.city} />
          <Fact label="Timezone" value={tenant.timezone} />
          <Fact
            label="Order expiry"
            value={`${tenant.orderExpiryMinutes} menit`}
          />
        </dl>
        <div className="mt-5 flex justify-end">
          {tenant.status === 'active' ? (
            <Button
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={() => onStatus('inactive')}
            >
              <PowerOff /> Nonaktifkan
            </Button>
          ) : (
            <Button
              size="sm"
              disabled={busy}
              onClick={() => onStatus('active')}
            >
              <Power /> Aktifkan setelah verifikasi
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-foreground">{value}</dd>
    </div>
  )
}

function StateCard({ text }: { text: string }) {
  return (
    <Card>
      <CardContent className="p-6 text-center text-sm text-muted-foreground">
        {text}
      </CardContent>
    </Card>
  )
}
