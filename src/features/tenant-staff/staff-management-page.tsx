import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyRound, Pencil, Plus, RefreshCcw, ShieldX } from 'lucide-react'
import { toast } from 'sonner'
import { useHostContext } from '#/app/host-context'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { Skeleton } from '#/components/ui/skeleton'
import {
  createTenantStaff,
  listTenantStaff,
  resetTenantStaffPassword,
  resetTenantStaffPin,
  tenantSessionQueryOptions,
  tenantStaffKeys,
  updateTenantStaff,
} from '#/lib/api/tenant'
import type { StaffAccount, TenantRole, TenantSession } from '#/lib/api/tenant'
import { TenantShell } from '#/features/tenant-auth/tenant-shell'
import { apiErrorMessage } from '#/lib/api/errors'

const PAGE_SIZE = 8

type DialogState =
  | { kind: 'create' }
  | { kind: 'edit'; account: StaffAccount }
  | { kind: 'password'; account: StaffAccount }
  | { kind: 'pin'; account: StaffAccount }
  | { kind: 'status'; account: StaffAccount }
  | null

const roleLabels = { admin: 'Admin', cashier: 'Kasir' } as const

export function StaffManagementPage() {
  const host = useHostContext()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<DialogState>(null)
  const sessionQuery = useQuery(
    tenantSessionQueryOptions(window.location.hostname),
  )
  const session = sessionQuery.data as TenantSession
  const tenantId = session.user.tenantId
  const listInput = { page, limit: PAGE_SIZE }
  const staff = useQuery({
    queryKey: tenantStaffKeys.list(tenantId, listInput),
    queryFn: () => listTenantStaff(listInput),
  })
  const targetRole: Exclude<TenantRole, 'owner'> =
    session.user.role === 'owner' ? 'admin' : 'cashier'
  const totalPages = Math.max(
    1,
    Math.ceil((staff.data?.meta.total ?? 0) / PAGE_SIZE),
  )

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: tenantStaffKeys.all(tenantId),
    })
  }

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
            <StaffLoading />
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
              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="text-[11px] text-muted-foreground">
                  Halaman {page} dari {totalPages} · {staff.data.meta.total}{' '}
                  akun
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setPage((value) => Math.min(totalPages, value + 1))
                    }
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {dialog?.kind === 'create' ? (
        <CreateStaffModal
          role={targetRole}
          onClose={() => setDialog(null)}
          onSaved={async () => {
            setPage(1)
            await invalidate()
            setDialog(null)
          }}
        />
      ) : null}
      {dialog?.kind === 'edit' ? (
        <EditStaffModal
          account={dialog.account}
          onClose={() => setDialog(null)}
          onSaved={async () => {
            await invalidate()
            setDialog(null)
          }}
        />
      ) : null}
      {dialog?.kind === 'password' ? (
        <ResetPasswordModal
          account={dialog.account}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.kind === 'pin' ? (
        <ResetPinModal
          account={dialog.account}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.kind === 'status' ? (
        <StatusModal
          account={dialog.account}
          onClose={() => setDialog(null)}
          onSaved={async () => {
            await invalidate()
            setDialog(null)
          }}
        />
      ) : null}
    </TenantShell>
  )
}

function StaffLoading() {
  return (
    <div className="space-y-3" aria-label="Memuat daftar staf">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-20 rounded-2xl" />
      ))}
    </div>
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
    <div className="hidden overflow-hidden rounded-[var(--radius-2xl)] border border-border bg-card md:block">
      <table className="w-full border-collapse text-left text-[12px]">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th className="px-5 py-3 font-semibold">Nama</th>
            <th className="px-5 py-3 font-semibold">Email</th>
            <th className="px-5 py-3 font-semibold">Role</th>
            <th className="px-5 py-3 font-semibold">Status</th>
            <th className="px-5 py-3 text-right font-semibold">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <tr key={account.id} className="border-t border-border">
              <td className="px-5 py-4 font-semibold">{account.displayName}</td>
              <td className="px-5 py-4 text-muted-foreground">
                {account.email}
              </td>
              <td className="px-5 py-4">{roleLabels[account.role]}</td>
              <td className="px-5 py-4">
                <StatusBadge status={account.status} />
              </td>
              <td className="px-5 py-4">
                <StaffActions account={account} onAction={onAction} compact />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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

function StaffActions({
  account,
  onAction,
  compact = false,
}: {
  account: StaffAccount
  onAction: (dialog: DialogState) => void
  compact?: boolean
}) {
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

function ActionButton({
  label,
  compact,
  onClick,
  children,
}: {
  label: string
  compact: boolean
  onClick: () => void
  children: React.ReactNode
}) {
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

function CreateStaffModal({
  role,
  onClose,
  onSaved,
}: {
  role: 'admin' | 'cashier'
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pin, setPin] = useState('')
  const mutation = useMutation({
    mutationFn: () =>
      createTenantStaff({ displayName, email, password, pin, role }),
    onSuccess: async () => {
      toast.success(`${roleLabels[role]} berhasil dibuat.`)
      await onSaved()
    },
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    mutation.mutate()
  }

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
      <form id="create-staff-form" onSubmit={submit} className="space-y-4">
        <InputField
          id="staff-name"
          label="Nama"
          required
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
        />
        <InputField
          id="staff-email"
          label="Email"
          type="email"
          autoComplete="off"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <InputField
          id="staff-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <InputField
          id="staff-pin"
          label="PIN 4 digit"
          type="password"
          inputMode="numeric"
          pattern="[0-9]{4}"
          maxLength={4}
          required
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
        />
        <MutationError mutation={mutation} />
      </form>
    </Modal>
  )
}

function EditStaffModal({
  account,
  onClose,
  onSaved,
}: {
  account: StaffAccount
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const [displayName, setDisplayName] = useState(account.displayName)
  const [email, setEmail] = useState(account.email)
  const mutation = useMutation({
    mutationFn: () => updateTenantStaff(account.id, { displayName, email }),
    onSuccess: async () => {
      toast.success('Identitas staf berhasil diperbarui.')
      await onSaved()
    },
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    mutation.mutate()
  }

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
      <form id="edit-staff-form" onSubmit={submit} className="space-y-4">
        <InputField
          id="edit-staff-name"
          label="Nama"
          required
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
        />
        <InputField
          id="edit-staff-email"
          label="Email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          helperText="Perubahan email mencabut seluruh sesi akun ini."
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
  const [password, setPassword] = useState('')
  const mutation = useMutation({
    mutationFn: () => resetTenantStaffPassword(account.id, password),
    onSuccess: () => {
      toast.success('Password berhasil direset dan sesi lama dicabut.')
      onClose()
    },
  })
  return (
    <CredentialModal
      title="Reset password"
      description={`${account.displayName} wajib mengganti password ini pada login berikutnya.`}
      formId="reset-password-form"
      value={password}
      onValueChange={setPassword}
      onClose={onClose}
      mutation={mutation}
      input={{
        id: 'reset-staff-password',
        label: 'Password sementara',
        type: 'password',
        minLength: 8,
      }}
    />
  )
}

function ResetPinModal({
  account,
  onClose,
}: {
  account: StaffAccount
  onClose: () => void
}) {
  const [pin, setPin] = useState('')
  const mutation = useMutation({
    mutationFn: () => resetTenantStaffPin(account.id, pin),
    onSuccess: () => {
      toast.success('PIN berhasil direset.')
      onClose()
    },
  })
  return (
    <CredentialModal
      title="Reset PIN"
      description={`Masukkan PIN 4 digit baru untuk ${account.displayName}.`}
      formId="reset-pin-form"
      value={pin}
      onValueChange={(value) => setPin(value.replace(/\D/g, ''))}
      onClose={onClose}
      mutation={mutation}
      input={{
        id: 'reset-staff-pin',
        label: 'PIN baru',
        type: 'password',
        inputMode: 'numeric',
        pattern: '[0-9]{4}',
        maxLength: 4,
      }}
    />
  )
}

function CredentialModal({
  title,
  description,
  formId,
  value,
  onValueChange,
  onClose,
  mutation,
  input,
}: {
  title: string
  description: string
  formId: string
  value: string
  onValueChange: (value: string) => void
  onClose: () => void
  mutation: ReturnType<typeof useMutation<void, Error, void>>
  input: React.ComponentProps<typeof InputField>
}) {
  const submit = (event: FormEvent) => {
    event.preventDefault()
    mutation.mutate()
  }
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
      <form id={formId} onSubmit={submit} className="space-y-4">
        <InputField
          {...input}
          required
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
        />
        <MutationError mutation={mutation} />
      </form>
    </Modal>
  )
}

function StatusModal({
  account,
  onClose,
  onSaved,
}: {
  account: StaffAccount
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const nextStatus = account.status === 'active' ? 'disabled' : 'active'
  const mutation = useMutation({
    mutationFn: () => updateTenantStaff(account.id, { status: nextStatus }),
    onSuccess: async () => {
      toast.success(
        nextStatus === 'disabled'
          ? 'Akun dinonaktifkan dan seluruh sesi dicabut.'
          : 'Akun berhasil diaktifkan kembali.',
      )
      await onSaved()
    },
  })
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
            onClick={() => mutation.mutate()}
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
