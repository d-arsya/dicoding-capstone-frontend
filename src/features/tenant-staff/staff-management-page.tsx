import { useState } from 'react'
import type { FormEventHandler, ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi } from '@tanstack/react-router'
import { KeyRound, Pencil, Plus, RefreshCcw, ShieldX } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { Skeleton } from '#/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TablePagination,
  TableRow,
} from '#/components/ui/table'
import {
  useCreateStaffAccount,
  useResetStaffPassword,
  useResetStaffPin,
  useStaffAccounts,
  useUpdateStaffAccount,
} from '#/hooks/use-staff'
import type { StaffAccount, TenantRole } from '#/lib/api/tenant'
import { TenantShell } from '#/features/tenant-auth/tenant-shell'
import { apiErrorMessage } from '#/lib/api/errors'
import {
  createStaffSchema,
  editStaffSchema,
  resetPasswordSchema,
  resetPinSchema,
} from './tenant-staff.schema'
import type {
  CreateStaffValues,
  EditStaffValues,
  ResetPasswordValues,
  ResetPinValues,
} from './tenant-staff.schema'

const PAGE_SIZE = 8
const staffRoute = getRouteApi('/staff')

type DialogState =
  | { kind: 'create' }
  | { kind: 'edit'; account: StaffAccount }
  | { kind: 'password'; account: StaffAccount }
  | { kind: 'pin'; account: StaffAccount }
  | { kind: 'status'; account: StaffAccount }
  | null

const roleLabels = { admin: 'Admin', cashier: 'Kasir' } as const

const digitsOnly = (value: string) => value.replace(/\D/g, '')

export function StaffManagementPage() {
  const { host, session } = staffRoute.useRouteContext()
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<DialogState>(null)
  const tenantId = session.user.tenantId
  const staff = useStaffAccounts(tenantId, { page, limit: PAGE_SIZE })
  const targetRole: Exclude<TenantRole, 'owner'> =
    session.user.role === 'owner' ? 'admin' : 'cashier'
  const totalPages = Math.max(
    1,
    Math.ceil((staff.data?.meta.total ?? 0) / PAGE_SIZE),
  )
  const closeDialog = () => setDialog(null)

  return (
    <TenantShell tenantName={host.tenant!.name} user={session.user}>
      <section>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
              Pengguna tenant
            </p>
            <h1 className="mt-2 text-3xl font-bold">
              Kelola {roleLabels[targetRole]}
            </h1>
            <p className="mt-2 text-[13px] leading-6 text-muted-foreground">
              {session.user.role === 'owner'
                ? 'Owner dapat membuat dan mengelola akun Admin.'
                : 'Admin dapat membuat dan mengelola akun Kasir.'}
            </p>
          </div>
          <Button onClick={() => setDialog({ kind: 'create' })}>
            <Plus aria-hidden="true" />
            Tambah {roleLabels[targetRole]}
          </Button>
        </div>

        <div className="mt-7">
          {staff.isPending ? (
            <div className="space-y-3" aria-label="Memuat daftar staf">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-20 rounded-2xl" />
              ))}
            </div>
          ) : staff.isError ? (
            <FeedbackState
              variant="error"
              title="Daftar staf tidak dapat dimuat"
              description={apiErrorMessage(
                staff.error,
                'Periksa koneksi lalu coba lagi.',
              )}
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void staff.refetch()}
                >
                  Coba lagi
                </Button>
              }
            />
          ) : staff.data.items.length === 0 ? (
            <FeedbackState
              title={`Belum ada ${roleLabels[targetRole]}`}
              description={`Buat akun ${roleLabels[targetRole]} pertama untuk tenant ini.`}
              action={
                <Button size="sm" onClick={() => setDialog({ kind: 'create' })}>
                  Tambah akun
                </Button>
              }
            />
          ) : (
            <>
              <DesktopStaffTable
                accounts={staff.data.items}
                onAction={setDialog}
              />
              <MobileStaffCards
                accounts={staff.data.items}
                onAction={setDialog}
              />
              <TablePagination
                className="mt-3 border-t-0 px-0"
                currentPage={page}
                totalPages={totalPages}
                totalItems={staff.data.meta.total}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
                itemLabel="akun"
              />
            </>
          )}
        </div>
      </section>

      {dialog?.kind === 'create' ? (
        <CreateStaffModal
          tenantId={tenantId}
          role={targetRole}
          onClose={closeDialog}
          onCreated={() => {
            setPage(1)
            closeDialog()
          }}
        />
      ) : null}
      {dialog?.kind === 'edit' ? (
        <EditStaffModal
          tenantId={tenantId}
          account={dialog.account}
          onClose={closeDialog}
        />
      ) : null}
      {dialog?.kind === 'password' ? (
        <ResetPasswordModal account={dialog.account} onClose={closeDialog} />
      ) : null}
      {dialog?.kind === 'pin' ? (
        <ResetPinModal account={dialog.account} onClose={closeDialog} />
      ) : null}
      {dialog?.kind === 'status' ? (
        <StatusModal
          tenantId={tenantId}
          account={dialog.account}
          onClose={closeDialog}
        />
      ) : null}
    </TenantShell>
  )
}

function DesktopStaffTable({
  accounts,
  onAction,
}: {
  accounts: StaffAccount[]
  onAction: (dialog: DialogState) => void
}) {
  return (
    <TableCard className="hidden shadow-none md:block">
      <Table className="text-[12px]">
        <TableHeader>
          <TableRow>
            <TableHead>Nama</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((account) => (
            <TableRow key={account.id}>
              <TableCell className="font-semibold">
                {account.displayName}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {account.email}
              </TableCell>
              <TableCell>{roleLabels[account.role]}</TableCell>
              <TableCell>
                <StatusBadge status={account.status} />
              </TableCell>
              <TableCell>
                <StaffActions account={account} onAction={onAction} compact />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  )
}

function MobileStaffCards({
  accounts,
  onAction,
}: {
  accounts: StaffAccount[]
  onAction: (dialog: DialogState) => void
}) {
  return (
    <div className="grid gap-3 md:hidden">
      {accounts.map((account) => (
        <Card key={account.id}>
          <CardContent>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold">
                  {account.displayName}
                </p>
                <p className="mt-1 truncate text-[11px] text-muted-foreground">
                  {account.email}
                </p>
              </div>
              <StatusBadge status={account.status} />
            </div>
            <p className="mt-3 text-[11px] font-semibold text-muted-foreground">
              {roleLabels[account.role]}
            </p>
            <StaffActions account={account} onAction={onAction} />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function StatusBadge({ status }: { status: StaffAccount['status'] }) {
  return (
    <Badge variant={status === 'active' ? 'success' : 'danger'}>
      {status === 'active' ? 'Aktif' : 'Nonaktif'}
    </Badge>
  )
}

type StaffActionsProps = {
  account: StaffAccount
  onAction: (dialog: DialogState) => void
  compact?: boolean | undefined
}

function StaffActions({
  account,
  onAction,
  compact = false,
}: StaffActionsProps) {
  return (
    <div
      className={
        compact ? 'flex justify-end gap-1' : 'mt-4 grid grid-cols-2 gap-2'
      }
    >
      <ActionButton
        label="Edit"
        compact={compact}
        onClick={() => onAction({ kind: 'edit', account })}
      >
        <Pencil aria-hidden="true" />
      </ActionButton>
      <ActionButton
        label="Password"
        compact={compact}
        onClick={() => onAction({ kind: 'password', account })}
      >
        <KeyRound aria-hidden="true" />
      </ActionButton>
      <ActionButton
        label="PIN"
        compact={compact}
        onClick={() => onAction({ kind: 'pin', account })}
      >
        <RefreshCcw aria-hidden="true" />
      </ActionButton>
      <ActionButton
        label={account.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
        compact={compact}
        onClick={() => onAction({ kind: 'status', account })}
      >
        <ShieldX aria-hidden="true" />
      </ActionButton>
    </div>
  )
}

type ActionButtonProps = {
  label: string
  compact: boolean
  onClick: () => void
  children: ReactNode
}

function ActionButton({
  label,
  compact,
  onClick,
  children,
}: ActionButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={
        compact
          ? 'inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground [&_svg]:size-4'
          : 'inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border text-[11px] font-semibold hover:bg-muted [&_svg]:size-4'
      }
    >
      {children}
      {compact ? null : label}
    </button>
  )
}

type CreateStaffModalProps = {
  tenantId: string
  role: 'admin' | 'cashier'
  onClose: () => void
  onCreated: () => void
}

function CreateStaffModal({
  tenantId,
  role,
  onClose,
  onCreated,
}: CreateStaffModalProps) {
  const mutation = useCreateStaffAccount(tenantId)
  const form = useForm<CreateStaffValues>({
    resolver: zodResolver(createStaffSchema),
    mode: 'onTouched',
    defaultValues: { displayName: '', email: '', password: '', pin: '' },
  })
  const { errors } = form.formState
  const submit = form.handleSubmit((values) =>
    mutation.mutate(
      { ...values, role },
      {
        onSuccess: () => {
          toast.success(`${roleLabels[role]} berhasil dibuat.`)
          onCreated()
        },
      },
    ),
  )

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Tambah ${roleLabels[role]}`}
      description="Password dan PIN awal langsung dianggap permanen."
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            form="create-staff-form"
            loading={mutation.isPending}
          >
            Simpan akun
          </Button>
        </>
      }
    >
      <form
        id="create-staff-form"
        noValidate
        onSubmit={submit}
        className="space-y-4"
      >
        <InputField
          id="staff-name"
          label="Nama"
          error={errors.displayName?.message}
          {...form.register('displayName')}
        />
        <InputField
          id="staff-email"
          label="Email"
          type="email"
          autoComplete="off"
          error={errors.email?.message}
          {...form.register('email')}
        />
        <InputField
          id="staff-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...form.register('password')}
        />
        <Controller
          control={form.control}
          name="pin"
          render={({ field, fieldState }) => (
            <InputField
              id="staff-pin"
              label="PIN 4 digit"
              type="password"
              inputMode="numeric"
              maxLength={4}
              error={fieldState.error?.message}
              {...field}
              onChange={(event) =>
                field.onChange(digitsOnly(event.target.value))
              }
            />
          )}
        />
        <MutationError mutation={mutation} />
      </form>
    </Modal>
  )
}

type AccountModalProps = {
  tenantId: string
  account: StaffAccount
  onClose: () => void
}

function EditStaffModal({ tenantId, account, onClose }: AccountModalProps) {
  const mutation = useUpdateStaffAccount(tenantId)
  const form = useForm<EditStaffValues>({
    resolver: zodResolver(editStaffSchema),
    mode: 'onTouched',
    defaultValues: { displayName: account.displayName, email: account.email },
  })
  const { errors } = form.formState
  const submit = form.handleSubmit((values) =>
    mutation.mutate(
      { id: account.id, ...values },
      {
        onSuccess: () => {
          toast.success('Identitas staf berhasil diperbarui.')
          onClose()
        },
      },
    ),
  )

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title="Edit akun staf"
      description={`Role ${roleLabels[account.role]} tidak dapat diubah.`}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            form="edit-staff-form"
            loading={mutation.isPending}
          >
            Simpan perubahan
          </Button>
        </>
      }
    >
      <form
        id="edit-staff-form"
        noValidate
        onSubmit={submit}
        className="space-y-4"
      >
        <InputField
          id="edit-staff-name"
          label="Nama"
          error={errors.displayName?.message}
          {...form.register('displayName')}
        />
        <InputField
          id="edit-staff-email"
          label="Email"
          type="email"
          helperText="Perubahan email mencabut seluruh sesi akun ini."
          error={errors.email?.message}
          {...form.register('email')}
        />
        <MutationError mutation={mutation} />
      </form>
    </Modal>
  )
}

function ResetPasswordModal({
  account,
  onClose,
}: {
  account: StaffAccount
  onClose: () => void
}) {
  const mutation = useResetStaffPassword()
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: { password: '' },
  })
  const submit = form.handleSubmit(({ password }) =>
    mutation.mutate(
      { id: account.id, password },
      {
        onSuccess: () => {
          toast.success('Password berhasil direset dan sesi lama dicabut.')
          onClose()
        },
      },
    ),
  )
  return (
    <CredentialModal
      title="Reset password"
      description={`${account.displayName} wajib mengganti password ini pada login berikutnya.`}
      formId="reset-password-form"
      onSubmit={submit}
      onClose={onClose}
      mutation={mutation}
    >
      <InputField
        id="reset-staff-password"
        label="Password sementara"
        type="password"
        error={form.formState.errors.password?.message}
        {...form.register('password')}
      />
    </CredentialModal>
  )
}

function ResetPinModal({
  account,
  onClose,
}: {
  account: StaffAccount
  onClose: () => void
}) {
  const mutation = useResetStaffPin()
  const form = useForm<ResetPinValues>({
    resolver: zodResolver(resetPinSchema),
    mode: 'onTouched',
    defaultValues: { pin: '' },
  })
  const submit = form.handleSubmit(({ pin }) =>
    mutation.mutate(
      { id: account.id, pin },
      {
        onSuccess: () => {
          toast.success('PIN berhasil direset.')
          onClose()
        },
      },
    ),
  )
  return (
    <CredentialModal
      title="Reset PIN"
      description={`Masukkan PIN 4 digit baru untuk ${account.displayName}.`}
      formId="reset-pin-form"
      onSubmit={submit}
      onClose={onClose}
      mutation={mutation}
    >
      <Controller
        control={form.control}
        name="pin"
        render={({ field, fieldState }) => (
          <InputField
            id="reset-staff-pin"
            label="PIN baru"
            type="password"
            inputMode="numeric"
            maxLength={4}
            error={fieldState.error?.message}
            {...field}
            onChange={(event) => field.onChange(digitsOnly(event.target.value))}
          />
        )}
      />
    </CredentialModal>
  )
}

type CredentialModalProps = {
  title: string
  description: string
  formId: string
  onSubmit: FormEventHandler<HTMLFormElement>
  onClose: () => void
  mutation: { isPending: boolean; isError: boolean; error: unknown }
  children: ReactNode
}

function CredentialModal({
  title,
  description,
  formId,
  onSubmit,
  onClose,
  mutation,
  children,
}: CredentialModalProps) {
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={title}
      description={description}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form={formId} loading={mutation.isPending}>
            Reset credential
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="space-y-4">
        {children}
        <MutationError mutation={mutation} />
      </form>
    </Modal>
  )
}

function StatusModal({ tenantId, account, onClose }: AccountModalProps) {
  const nextStatus = account.status === 'active' ? 'disabled' : 'active'
  const mutation = useUpdateStaffAccount(tenantId)
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={nextStatus === 'disabled' ? 'Nonaktifkan akun?' : 'Aktifkan akun?'}
      description={
        nextStatus === 'disabled'
          ? `${account.displayName} akan langsung dikeluarkan dari seluruh sesi.`
          : `${account.displayName} dapat login kembali, tetapi sesi lama tetap tidak berlaku.`
      }
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            variant={nextStatus === 'disabled' ? 'destructive' : 'primary'}
            loading={mutation.isPending}
            onClick={() =>
              mutation.mutate(
                { id: account.id, status: nextStatus },
                {
                  onSuccess: () => {
                    toast.success(
                      nextStatus === 'disabled'
                        ? 'Akun dinonaktifkan dan seluruh sesi dicabut.'
                        : 'Akun berhasil diaktifkan kembali.',
                    )
                    onClose()
                  },
                },
              )
            }
          >
            {nextStatus === 'disabled' ? 'Nonaktifkan' : 'Aktifkan'}
          </Button>
        </>
      }
    >
      <MutationError mutation={mutation} />
    </Modal>
  )
}

function MutationError({
  mutation,
}: {
  mutation: { isError: boolean; error: unknown }
}) {
  if (!mutation.isError) return null
  return (
    <p
      role="alert"
      className="rounded-xl bg-danger-soft px-4 py-3 text-[12px] leading-5 text-danger-foreground"
    >
      {apiErrorMessage(
        mutation.error,
        'Perubahan tidak dapat disimpan. Silakan coba lagi.',
      )}
    </p>
  )
}
