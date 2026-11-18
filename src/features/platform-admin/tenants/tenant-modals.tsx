import { useState } from 'react'
import type { ComponentProps, FormEvent, ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CircleAlert,
  CirclePlay,
  KeyRound,
  Pencil,
  Plus,
  PowerOff,
  Save,
  UserRoundPen,
} from 'lucide-react'
import { Button } from '#/components/ui/button'
import { InputField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import {
  createPlatformTenant,
  platformTenantKeys,
  resetPlatformTenantOwnerCredentials,
  setPlatformTenantStatus,
  updatePlatformTenant,
  updatePlatformTenantOwner,
} from '#/lib/api/platform'
import type {
  CreateTenantInput,
  PlatformTenant,
  ResetTenantOwnerCredentialsInput,
  UpdateTenantInput,
  UpdateTenantOwnerInput,
} from '#/lib/api/platform'
import { apiErrorMessage } from '#/lib/api/errors'

const initialCreateForm: CreateTenantInput = {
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

interface ModalBaseProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (message: string) => void
}

export function AddTenantModal({
  open,
  onOpenChange,
  onSuccess,
}: ModalBaseProps) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<CreateTenantInput>(initialCreateForm)
  const mutation = useMutation({
    mutationFn: createPlatformTenant,
    onSuccess: (tenant) => {
      void queryClient.invalidateQueries({ queryKey: platformTenantKeys.all })
      setForm(initialCreateForm)
      onOpenChange(false)
      onSuccess(`${tenant.name} dibuat dengan status pending.`)
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    mutation.mutate(form)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="wide"
      title="Buat tenant baru"
      description="Tenant dan Owner awal dibuat bersama dalam satu transaksi."
      icon={<Plus />}
      iconContainerClassName="bg-primary-soft text-primary"
    >
      <form onSubmit={submit} className="space-y-5">
        <FormSection title="Profil tenant">
          <TextField
            label="Nama restoran"
            value={form.name}
            onChange={(name) => setForm((current) => ({ ...current, name }))}
          />
          <TextField
            label="Slug"
            value={form.slug}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            helperText="Huruf kecil, angka, dan tanda hubung."
            onChange={(slug) =>
              setForm((current) => ({ ...current, slug: slug.toLowerCase() }))
            }
          />
          <TextField
            label="Hostname"
            value={form.hostname}
            placeholder="restoran.tumbass.my.id"
            onChange={(hostname) =>
              setForm((current) => ({
                ...current,
                hostname: hostname.toLowerCase(),
              }))
            }
          />
          <TextField
            label="Kota"
            value={form.city}
            onChange={(city) => setForm((current) => ({ ...current, city }))}
          />
          <TextField
            label="Zona waktu"
            value={form.timezone}
            onChange={(timezone) =>
              setForm((current) => ({ ...current, timezone }))
            }
          />
          <TextField
            label="URL dasar QR"
            type="url"
            value={form.qrBaseUrl}
            onChange={(qrBaseUrl) =>
              setForm((current) => ({ ...current, qrBaseUrl }))
            }
          />
          <InputField
            label="Masa berlaku pesanan (menit)"
            required
            type="number"
            min={5}
            max={120}
            value={form.orderExpiryMinutes}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                orderExpiryMinutes: Number(event.target.value),
              }))
            }
          />
        </FormSection>

        <FormSection title="Owner awal">
          <TextField
            label="Nama Owner"
            value={form.ownerDisplayName}
            onChange={(ownerDisplayName) =>
              setForm((current) => ({ ...current, ownerDisplayName }))
            }
          />
          <TextField
            label="Email Owner"
            type="email"
            value={form.ownerEmail}
            onChange={(ownerEmail) =>
              setForm((current) => ({ ...current, ownerEmail }))
            }
          />
          <TextField
            label="Kata sandi sementara"
            type="password"
            minLength={8}
            autoComplete="new-password"
            value={form.ownerPassword}
            onChange={(ownerPassword) =>
              setForm((current) => ({ ...current, ownerPassword }))
            }
          />
          <TextField
            label="PIN sementara"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            value={form.ownerPin}
            onChange={(ownerPin) =>
              setForm((current) => ({ ...current, ownerPin }))
            }
          />
        </FormSection>

        <MutationError
          error={mutation.error}
          fallback="Tenant gagal dibuat. Periksa data dan coba lagi."
        />
        <FormActions
          busy={mutation.isPending}
          submitLabel="Buat tenant pending"
          submitIcon={<Plus />}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </Modal>
  )
}

export function EditTenantModal({
  tenant,
  open,
  onOpenChange,
  onSuccess,
}: ModalBaseProps & { tenant: PlatformTenant }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<UpdateTenantInput>(() => ({
    name: tenant.name,
    slug: tenant.slug,
    hostname: tenant.hostname,
    city: tenant.city,
    timezone: tenant.timezone,
    qrBaseUrl: tenant.qrBaseUrl,
    orderExpiryMinutes: tenant.orderExpiryMinutes,
  }))
  const mutation = useMutation({
    mutationFn: (input: UpdateTenantInput) =>
      updatePlatformTenant(tenant.id, input),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: platformTenantKeys.all })
      onOpenChange(false)
      onSuccess(`Profil ${updated.name} diperbarui.`)
    },
  })
  const hostnameChanged = form.hostname !== tenant.hostname

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="wide"
      title="Ubah profil tenant"
      description={tenant.name}
      icon={<Pencil />}
      iconContainerClassName="bg-info-soft text-info"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          mutation.mutate(form)
        }}
        className="space-y-5"
      >
        <FormSection title="Metadata tenant">
          <TextField
            label="Nama restoran"
            value={form.name}
            onChange={(name) => setForm((current) => ({ ...current, name }))}
          />
          <TextField
            label="Slug"
            value={form.slug}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            onChange={(slug) =>
              setForm((current) => ({ ...current, slug: slug.toLowerCase() }))
            }
          />
          <TextField
            label="Hostname"
            value={form.hostname}
            onChange={(hostname) =>
              setForm((current) => ({
                ...current,
                hostname: hostname.toLowerCase(),
              }))
            }
          />
          <TextField
            label="Kota"
            value={form.city}
            onChange={(city) => setForm((current) => ({ ...current, city }))}
          />
          <TextField
            label="Zona waktu"
            value={form.timezone}
            onChange={(timezone) =>
              setForm((current) => ({ ...current, timezone }))
            }
          />
          <TextField
            label="URL dasar QR"
            type="url"
            value={form.qrBaseUrl}
            onChange={(qrBaseUrl) =>
              setForm((current) => ({ ...current, qrBaseUrl }))
            }
          />
          <InputField
            label="Masa berlaku pesanan (menit)"
            required
            type="number"
            min={5}
            max={120}
            value={form.orderExpiryMinutes}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                orderExpiryMinutes: Number(event.target.value),
              }))
            }
          />
        </FormSection>

        {tenant.status === 'active' && hostnameChanged ? (
          <WarningCallout>
            Hostname aktif akan berubah langsung. Akses melalui{' '}
            <strong>{tenant.hostname}</strong> segera berhenti setelah disimpan.
          </WarningCallout>
        ) : null}
        <MutationError
          error={mutation.error}
          fallback="Profil tenant gagal diperbarui."
        />
        <FormActions
          busy={mutation.isPending}
          submitLabel="Simpan perubahan"
          submitIcon={<Save />}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </Modal>
  )
}

export function EditTenantOwnerModal({
  tenant,
  open,
  onOpenChange,
  onSuccess,
}: ModalBaseProps & { tenant: PlatformTenant }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<UpdateTenantOwnerInput>(() => ({
    displayName: tenant.owner?.displayName ?? '',
    email: tenant.owner?.email ?? '',
  }))
  const mutation = useMutation({
    mutationFn: (input: UpdateTenantOwnerInput) =>
      updatePlatformTenantOwner(tenant.id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: platformTenantKeys.all })
      onOpenChange(false)
      onSuccess('Identitas Owner diperbarui.')
    },
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Ubah identitas Owner"
      description={tenant.name}
      icon={<UserRoundPen />}
      iconContainerClassName="bg-info-soft text-info"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          mutation.mutate(form)
        }}
        className="space-y-4"
      >
        <TextField
          label="Nama Owner"
          value={form.displayName}
          onChange={(displayName) =>
            setForm((current) => ({ ...current, displayName }))
          }
        />
        <TextField
          label="Email Owner"
          type="email"
          value={form.email}
          onChange={(email) => setForm((current) => ({ ...current, email }))}
        />
        <MutationError
          error={mutation.error}
          fallback="Identitas Owner gagal diperbarui."
        />
        <FormActions
          busy={mutation.isPending}
          submitLabel="Simpan Owner"
          submitIcon={<Save />}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </Modal>
  )
}

export function ResetOwnerCredentialsModal({
  tenant,
  open,
  onOpenChange,
  onSuccess,
}: ModalBaseProps & { tenant: PlatformTenant }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<ResetTenantOwnerCredentialsInput>({
    password: '',
    pin: '',
  })
  const mutation = useMutation({
    mutationFn: (input: ResetTenantOwnerCredentialsInput) =>
      resetPlatformTenantOwnerCredentials(tenant.id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: platformTenantKeys.all })
      onOpenChange(false)
      onSuccess('Kredensial Owner direset dan seluruh sesinya dicabut.')
    },
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Reset kredensial Owner"
      description={`${tenant.owner?.displayName ?? 'Owner'} · ${tenant.name}`}
      icon={<KeyRound />}
      iconContainerClassName="bg-warning-soft text-warning"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          mutation.mutate(form)
        }}
        className="space-y-4"
      >
        <WarningCallout>
          Semua sesi Owner akan dicabut. Owner wajib mengganti kata sandi
          sementara saat login berikutnya.
        </WarningCallout>
        <TextField
          label="Kata sandi sementara baru"
          type="password"
          minLength={8}
          autoComplete="new-password"
          value={form.password}
          onChange={(password) =>
            setForm((current) => ({ ...current, password }))
          }
        />
        <TextField
          label="PIN sementara baru"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          value={form.pin}
          onChange={(pin) => setForm((current) => ({ ...current, pin }))}
        />
        <MutationError
          error={mutation.error}
          fallback="Kredensial Owner gagal direset."
        />
        <FormActions
          busy={mutation.isPending}
          submitLabel="Reset kredensial"
          submitIcon={<KeyRound />}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </Modal>
  )
}

export function TenantStatusModal({
  tenant,
  nextStatus,
  open,
  onOpenChange,
  onSuccess,
}: ModalBaseProps & {
  tenant: PlatformTenant
  nextStatus: 'active' | 'inactive'
}) {
  const queryClient = useQueryClient()
  const activating = nextStatus === 'active'
  const mutation = useMutation({
    mutationFn: () => setPlatformTenantStatus(tenant.id, nextStatus),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: platformTenantKeys.all })
      onOpenChange(false)
      onSuccess(
        activating
          ? `${tenant.name} diaktifkan. Sesi lama tetap tidak berlaku.`
          : `${tenant.name} dinonaktifkan dan seluruh sesi tenant dicabut.`,
      )
    },
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={activating ? 'Aktifkan tenant?' : 'Nonaktifkan tenant?'}
      description={`${tenant.name} · ${tenant.hostname}`}
      icon={activating ? <CirclePlay /> : <PowerOff />}
      iconContainerClassName={
        activating
          ? 'bg-success-soft text-success'
          : 'bg-danger-soft text-danger'
      }
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant={activating ? 'primary' : 'destructive'}
            loading={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {activating ? <CirclePlay /> : <PowerOff />}
            {activating ? 'Aktifkan tenant' : 'Nonaktifkan tenant'}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-muted-foreground">
        {activating
          ? 'Aktifkan hanya setelah hostname, sertifikat, dan smoke test API diverifikasi manual.'
          : 'Data tetap tersimpan, tetapi login staff dan alur publik baru akan diblokir.'}
      </p>
      <MutationError
        error={mutation.error}
        fallback={`Tenant gagal ${activating ? 'diaktifkan' : 'dinonaktifkan'}.`}
      />
    </Modal>
  )
}

function FormSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <fieldset className="rounded-2xl border border-border p-4 sm:p-5">
      <legend className="px-2 text-sm font-bold text-foreground">
        {title}
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}

function TextField({
  label,
  value,
  onChange,
  ...props
}: {
  label: string
  value: string
  onChange: (value: string) => void
} & Omit<ComponentProps<typeof InputField>, 'value' | 'onChange'>) {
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

function MutationError({
  error,
  fallback,
}: {
  error: unknown
  fallback: string
}) {
  if (!error) return null
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-xl bg-danger-soft p-3 text-sm text-danger"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" />
      {apiErrorMessage(error, fallback)}
    </p>
  )
}

function WarningCallout({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-xl bg-warning-soft p-3 text-sm leading-relaxed text-foreground">
      <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
      <span>{children}</span>
    </p>
  )
}

function FormActions({
  busy,
  submitLabel,
  submitIcon,
  onCancel,
}: {
  busy: boolean
  submitLabel: string
  submitIcon: ReactNode
  onCancel: () => void
}) {
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" onClick={onCancel}>
        Batal
      </Button>
      <Button type="submit" loading={busy}>
        {submitIcon}
        {submitLabel}
      </Button>
    </div>
  )
}
