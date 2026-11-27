import type { ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  CircleAlert,
  CirclePlay,
  KeyRound,
  Pencil,
  Plus,
  PowerOff,
  Receipt,
  Save,
  UserRoundPen,
} from 'lucide-react'
import { Button } from '#/components/ui/button'
import { InputField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import {
  useCreatePlatformTenant,
  useRecordPlatformTenantPayout,
  useResetPlatformTenantOwnerCredentials,
  useSetPlatformTenantStatus,
  useUpdatePlatformTenant,
  useUpdatePlatformTenantOwner,
} from '#/hooks/use-platform'
import { apiErrorMessage } from '#/lib/api/errors'
import type { PlatformTenant } from '#/lib/api/platform'
import {
  createTenantSchema,
  editTenantOwnerSchema,
  editTenantSchema,
  recordPayoutSchema,
  resetOwnerCredentialsSchema,
} from '../platform-admin.schema'
import type {
  CreateTenantFormValues,
  CreateTenantValues,
  EditTenantFormValues,
  EditTenantOwnerValues,
  EditTenantValues,
  RecordPayoutFormValues,
  RecordPayoutValues,
  ResetOwnerCredentialsValues,
} from '../platform-admin.schema'

const initialCreateForm: CreateTenantFormValues = {
  name: '',
  slug: '',
  hostname: '',
  city: '',
  timezone: 'Asia/Jakarta',
  qrBaseUrl: 'https://www.tumbass.my.id/menu',
  orderExpiryMinutes: '15',
  ownerEmail: '',
  ownerDisplayName: '',
  ownerPassword: '',
  ownerPin: '',
}

type ModalBaseProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (message: string) => void
}

type TenantModalProps = ModalBaseProps & { tenant: PlatformTenant }

export function AddTenantModal({
  open,
  onOpenChange,
  onSuccess,
}: ModalBaseProps) {
  const mutation = useCreatePlatformTenant()
  const form = useForm<CreateTenantFormValues, unknown, CreateTenantValues>({
    resolver: zodResolver(createTenantSchema),
    mode: 'onTouched',
    defaultValues: initialCreateForm,
  })
  const { errors } = form.formState
  const submit = form.handleSubmit((values) =>
    mutation.mutate(values, {
      onSuccess: (tenant) => {
        form.reset()
        onOpenChange(false)
        onSuccess(`${tenant.name} dibuat dengan status pending.`)
      },
    }),
  )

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
      <form noValidate onSubmit={submit} className="space-y-5">
        <FormSection title="Profil tenant">
          <InputField
            label="Nama restoran"
            error={errors.name?.message}
            {...form.register('name')}
          />
          <Controller
            control={form.control}
            name="slug"
            render={({ field, fieldState }) => (
              <InputField
                label="Slug"
                helperText="Huruf kecil, angka, dan tanda hubung."
                error={fieldState.error?.message}
                {...field}
                onChange={(event) =>
                  field.onChange(event.target.value.toLowerCase())
                }
              />
            )}
          />
          <Controller
            control={form.control}
            name="hostname"
            render={({ field, fieldState }) => (
              <InputField
                label="Hostname"
                placeholder="restoran.tumbass.my.id"
                error={fieldState.error?.message}
                {...field}
                onChange={(event) =>
                  field.onChange(event.target.value.toLowerCase())
                }
              />
            )}
          />
          <InputField
            label="Kota"
            error={errors.city?.message}
            {...form.register('city')}
          />
          <InputField
            label="Zona waktu"
            error={errors.timezone?.message}
            {...form.register('timezone')}
          />
          <InputField
            label="URL dasar QR"
            type="url"
            error={errors.qrBaseUrl?.message}
            {...form.register('qrBaseUrl')}
          />
          <InputField
            label="Masa berlaku pesanan (menit)"
            type="number"
            error={errors.orderExpiryMinutes?.message}
            {...form.register('orderExpiryMinutes')}
          />
        </FormSection>

        <FormSection title="Owner awal">
          <InputField
            label="Nama Owner"
            error={errors.ownerDisplayName?.message}
            {...form.register('ownerDisplayName')}
          />
          <InputField
            label="Email Owner"
            type="email"
            error={errors.ownerEmail?.message}
            {...form.register('ownerEmail')}
          />
          <InputField
            label="Kata sandi sementara"
            type="password"
            autoComplete="new-password"
            error={errors.ownerPassword?.message}
            {...form.register('ownerPassword')}
          />
          <InputField
            label="PIN sementara"
            inputMode="numeric"
            maxLength={4}
            error={errors.ownerPin?.message}
            {...form.register('ownerPin')}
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
}: TenantModalProps) {
  const mutation = useUpdatePlatformTenant()
  const form = useForm<EditTenantFormValues, unknown, EditTenantValues>({
    resolver: zodResolver(editTenantSchema),
    mode: 'onTouched',
    defaultValues: {
      name: tenant.name,
      slug: tenant.slug,
      hostname: tenant.hostname,
      city: tenant.city,
      timezone: tenant.timezone,
      qrBaseUrl: tenant.qrBaseUrl,
      orderExpiryMinutes: String(tenant.orderExpiryMinutes),
    },
  })
  const { errors } = form.formState
  const hostnameChanged = form.watch('hostname') !== tenant.hostname
  const submit = form.handleSubmit((values) =>
    mutation.mutate(
      { id: tenant.id, ...values },
      {
        onSuccess: (updated) => {
          onOpenChange(false)
          onSuccess(`Profil ${updated.name} diperbarui.`)
        },
      },
    ),
  )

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
      <form noValidate onSubmit={submit} className="space-y-5">
        <FormSection title="Metadata tenant">
          <InputField
            label="Nama restoran"
            error={errors.name?.message}
            {...form.register('name')}
          />
          <Controller
            control={form.control}
            name="slug"
            render={({ field, fieldState }) => (
              <InputField
                label="Slug"
                error={fieldState.error?.message}
                {...field}
                onChange={(event) =>
                  field.onChange(event.target.value.toLowerCase())
                }
              />
            )}
          />
          <Controller
            control={form.control}
            name="hostname"
            render={({ field, fieldState }) => (
              <InputField
                label="Hostname"
                error={fieldState.error?.message}
                {...field}
                onChange={(event) =>
                  field.onChange(event.target.value.toLowerCase())
                }
              />
            )}
          />
          <InputField
            label="Kota"
            error={errors.city?.message}
            {...form.register('city')}
          />
          <InputField
            label="Zona waktu"
            error={errors.timezone?.message}
            {...form.register('timezone')}
          />
          <InputField
            label="URL dasar QR"
            type="url"
            error={errors.qrBaseUrl?.message}
            {...form.register('qrBaseUrl')}
          />
          <InputField
            label="Masa berlaku pesanan (menit)"
            type="number"
            error={errors.orderExpiryMinutes?.message}
            {...form.register('orderExpiryMinutes')}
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
}: TenantModalProps) {
  const mutation = useUpdatePlatformTenantOwner()
  const form = useForm<EditTenantOwnerValues>({
    resolver: zodResolver(editTenantOwnerSchema),
    mode: 'onTouched',
    defaultValues: {
      displayName: tenant.owner?.displayName ?? '',
      email: tenant.owner?.email ?? '',
    },
  })
  const { errors } = form.formState
  const submit = form.handleSubmit((values) =>
    mutation.mutate(
      { id: tenant.id, ...values },
      {
        onSuccess: () => {
          onOpenChange(false)
          onSuccess('Identitas Owner diperbarui.')
        },
      },
    ),
  )

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Ubah identitas Owner"
      description={tenant.name}
      icon={<UserRoundPen />}
      iconContainerClassName="bg-info-soft text-info"
    >
      <form noValidate onSubmit={submit} className="space-y-4">
        <InputField
          label="Nama Owner"
          error={errors.displayName?.message}
          {...form.register('displayName')}
        />
        <InputField
          label="Email Owner"
          type="email"
          error={errors.email?.message}
          {...form.register('email')}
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
}: TenantModalProps) {
  const mutation = useResetPlatformTenantOwnerCredentials()
  const form = useForm<ResetOwnerCredentialsValues>({
    resolver: zodResolver(resetOwnerCredentialsSchema),
    mode: 'onTouched',
    defaultValues: { password: '', pin: '' },
  })
  const { errors } = form.formState
  const submit = form.handleSubmit((values) =>
    mutation.mutate(
      { id: tenant.id, ...values },
      {
        onSuccess: () => {
          onOpenChange(false)
          onSuccess('Kredensial Owner direset dan seluruh sesinya dicabut.')
        },
      },
    ),
  )

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Reset kredensial Owner"
      description={`${tenant.owner?.displayName ?? 'Owner'} · ${tenant.name}`}
      icon={<KeyRound />}
      iconContainerClassName="bg-warning-soft text-warning"
    >
      <form noValidate onSubmit={submit} className="space-y-4">
        <WarningCallout>
          Semua sesi Owner akan dicabut. Owner wajib mengganti kata sandi
          sementara saat login berikutnya.
        </WarningCallout>
        <InputField
          label="Kata sandi sementara baru"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...form.register('password')}
        />
        <InputField
          label="PIN sementara baru"
          inputMode="numeric"
          maxLength={4}
          error={errors.pin?.message}
          {...form.register('pin')}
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

type TenantStatusModalProps = TenantModalProps & {
  nextStatus: 'active' | 'inactive'
}

export function TenantStatusModal({
  tenant,
  nextStatus,
  open,
  onOpenChange,
  onSuccess,
}: TenantStatusModalProps) {
  const mutation = useSetPlatformTenantStatus()
  const activating = nextStatus === 'active'
  const changeStatus = () =>
    mutation.mutate(
      { id: tenant.id, status: nextStatus },
      {
        onSuccess: () => {
          onOpenChange(false)
          onSuccess(
            activating
              ? `${tenant.name} diaktifkan. Sesi lama tetap tidak berlaku.`
              : `${tenant.name} dinonaktifkan dan seluruh sesi tenant dicabut.`,
          )
        },
      },
    )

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
            onClick={changeStatus}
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

export function RecordPayoutModal({
  tenantId,
  tenantName,
  open,
  onOpenChange,
  onSuccess,
}: {
  tenantId: string
  tenantName: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (message: string) => void
}) {
  const mutation = useRecordPlatformTenantPayout(tenantId)
  const form = useForm<RecordPayoutFormValues, unknown, RecordPayoutValues>({
    resolver: zodResolver(recordPayoutSchema),
    mode: 'onTouched',
    defaultValues: {
      transferAmount: '',
      disbursementFee: '2500',
      transferDate: new Date().toISOString().slice(0, 10),
      proofStorageKey: '',
      bankName: '',
      accountNumber: '',
      accountHolderName: '',
      referenceNumber: '',
      notes: '',
    },
  })

  const { errors } = form.formState
  const submit = form.handleSubmit((values) =>
    mutation.mutate(values, {
      onSuccess: () => {
        onSuccess('Payout berhasil dicatat.')
        onOpenChange(false)
      },
    }),
  )

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!mutation.isPending) onOpenChange(next)
      }}
      title="Catat Transfer Dana Payout"
      description={`Rekam bukti transfer manual dana transaksi online untuk ${tenantName}.`}
    >
      <form
        noValidate
        id="record-payout-form"
        onSubmit={submit}
        className="space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            id="payout-amount"
            label="Nominal transfer (Rp)"
            type="number"
            placeholder="5000000"
            error={errors.transferAmount?.message}
            {...form.register('transferAmount')}
          />
          <InputField
            id="payout-disbursement-fee"
            label="Biaya transfer bank (Rp)"
            type="number"
            placeholder="2500"
            helperText="Ditanggung tenant & dipotong dari saldo payable"
            error={errors.disbursementFee?.message}
            {...form.register('disbursementFee')}
          />
        </div>

        <InputField
          id="payout-date"
          label="Tanggal transfer"
          type="date"
          error={errors.transferDate?.message}
          {...form.register('transferDate')}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <InputField
            id="payout-bank"
            label="Nama Bank"
            placeholder="BCA / Mandiri / BRI"
            error={errors.bankName?.message}
            {...form.register('bankName')}
          />
          <InputField
            id="payout-account-number"
            label="Nomor rekening"
            placeholder="1234567890"
            error={errors.accountNumber?.message}
            {...form.register('accountNumber')}
          />
          <InputField
            id="payout-account-name"
            label="Nama pemilik rekening"
            placeholder="PT / Nama Pemilik"
            error={errors.accountHolderName?.message}
            {...form.register('accountHolderName')}
          />
        </div>

        <InputField
          id="payout-proof"
          label="Storage Key / Kunci Bukti Transfer"
          placeholder="payouts/proof-xxx.jpg"
          helperText="Kunci berkas bukti transfer di penyimpanan S3"
          error={errors.proofStorageKey?.message}
          {...form.register('proofStorageKey')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            id="payout-ref"
            label="Nomor referensi bank (opsional)"
            placeholder="REF-123456"
            error={errors.referenceNumber?.message}
            {...form.register('referenceNumber')}
          />
          <InputField
            id="payout-notes"
            label="Catatan internal (opsional)"
            placeholder="Payout minggu ke-4 November"
            error={errors.notes?.message}
            {...form.register('notes')}
          />
        </div>

        <MutationError
          error={mutation.error}
          fallback="Gagal mencatat payout."
        />
        <FormActions
          busy={mutation.isPending}
          submitLabel="Catat Payout"
          submitIcon={<Receipt className="size-4" />}
          onCancel={() => onOpenChange(false)}
        />
      </form>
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

type FormActionsProps = {
  busy: boolean
  submitLabel: string
  submitIcon: ReactNode
  onCancel: () => void
}

function FormActions({
  busy,
  submitLabel,
  submitIcon,
  onCancel,
}: FormActionsProps) {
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
