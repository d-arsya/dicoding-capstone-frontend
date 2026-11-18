import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { InputField } from '#/components/ui/input'
import { useChangeTenantPassword } from '#/hooks/use-tenant-auth'
import { apiErrorMessage } from '#/lib/api/errors'
import { changePasswordSchema } from './tenant-auth.schema'
import type { ChangePasswordValues } from './tenant-auth.schema'

export function ChangePasswordPage() {
  const changePassword = useChangeTenantPassword()
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onTouched',
    defaultValues: { currentPassword: '', newPassword: '', confirmation: '' },
  })
  const { errors } = form.formState

  const submit = form.handleSubmit(({ currentPassword, newPassword }) =>
    changePassword.mutate(
      { currentPassword, newPassword },
      { onSuccess: () => window.location.replace('/login?changed=true') },
    ),
  )

  return (
    <main className="grid min-h-screen place-items-center bg-background p-5">
      <form
        noValidate
        onSubmit={submit}
        className="w-full max-w-lg rounded-[var(--radius-3xl)] border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-9"
      >
        <span className="grid size-12 place-items-center rounded-2xl bg-secondary-soft text-warning-foreground">
          <KeyRound aria-hidden="true" className="size-6" />
        </span>
        <h1 className="mt-5 text-3xl font-bold">Ganti kata sandi</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted-foreground">
          Credential sementara harus diganti sebelum Anda melanjutkan ke tenant.
        </p>
        <div className="mt-7 space-y-4">
          <InputField
            id="current-password"
            label="Kata sandi saat ini"
            type="password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...form.register('currentPassword')}
          />
          <InputField
            id="new-password"
            label="Kata sandi baru"
            type="password"
            autoComplete="new-password"
            helperText="Minimal 8 karakter dan berbeda dari kata sandi sebelumnya."
            error={errors.newPassword?.message}
            {...form.register('newPassword')}
          />
          <InputField
            id="confirm-password"
            label="Ulangi kata sandi baru"
            type="password"
            autoComplete="new-password"
            error={errors.confirmation?.message}
            {...form.register('confirmation')}
          />
        </div>
        {changePassword.isError ? (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-[12px] text-danger-foreground"
          >
            {apiErrorMessage(
              changePassword.error,
              'Kata sandi tidak dapat diubah. Periksa kembali input Anda.',
            )}
          </p>
        ) : null}
        <Button
          type="submit"
          loading={changePassword.isPending}
          className="mt-6 w-full"
        >
          Simpan dan login kembali
        </Button>
      </form>
    </main>
  )
}
