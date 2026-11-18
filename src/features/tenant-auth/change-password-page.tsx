import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { KeyRound } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { InputField } from '#/components/ui/input'
import { changeTenantPassword } from '#/lib/api/tenant'
import { apiErrorMessage } from '#/lib/api/errors'

export function ChangePasswordPage() {
  const queryClient = useQueryClient()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const mismatch = confirmation.length > 0 && confirmation !== newPassword
  const mutation = useMutation({
    mutationFn: () => changeTenantPassword(currentPassword, newPassword),
    onSuccess: () => {
      queryClient.clear()
      window.location.replace('/login?changed=true')
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (mismatch || newPassword.length < 8) return
    mutation.mutate()
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background p-5">
      <form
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
            required
            minLength={8}
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
          <InputField
            id="new-password"
            label="Kata sandi baru"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            helperText="Minimal 8 karakter dan berbeda dari kata sandi sebelumnya."
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
          <InputField
            id="confirm-password"
            label="Ulangi kata sandi baru"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            error={mismatch ? 'Konfirmasi kata sandi tidak sama.' : undefined}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </div>
        {mutation.isError ? (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-[12px] text-danger-foreground"
          >
            {apiErrorMessage(
              mutation.error,
              'Kata sandi tidak dapat diubah. Periksa kembali input Anda.',
            )}
          </p>
        ) : null}
        <Button
          type="submit"
          loading={mutation.isPending}
          disabled={mismatch || newPassword.length < 8}
          className="mt-6 w-full"
        >
          Simpan dan login kembali
        </Button>
      </form>
    </main>
  )
}
