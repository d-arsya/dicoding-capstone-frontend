import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { LockKeyhole, Store } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { InputField } from '#/components/ui/input'
import { useHostContext } from '#/app/host-context'
import { loginTenant, tenantSessionKeys } from '#/lib/api/tenant'
import { apiErrorMessage } from '#/lib/api/errors'

export function TenantLoginPage({
  redirectTo,
  changed = false,
}: {
  redirectTo: string
  changed?: boolean | undefined
}) {
  const host = useHostContext()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const mutation = useMutation({
    mutationFn: () => loginTenant(email, password),
    onSuccess: (session) => {
      queryClient.setQueryData(
        tenantSessionKeys.current(window.location.hostname),
        session,
      )
      void navigate({
        to: session.user.mustChangePassword ? '/change-password' : redirectTo,
        replace: true,
      })
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    mutation.mutate()
  }

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-primary p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-32 -right-28 size-96 rounded-full bg-secondary/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-secondary text-secondary-foreground">
            <Store aria-hidden="true" className="size-5" />
          </span>
          <div>
            <p className="font-bold tracking-[0.15em]">TUMBASS</p>
            <p className="text-[11px] text-white/60">Tenant workspace</p>
          </div>
        </div>
        <div className="relative max-w-xl">
          <p className="text-[12px] font-bold tracking-[0.16em] text-secondary uppercase">
            {host.tenant?.city ?? 'Operasional restoran'}
          </p>
          <h1 className="mt-4 text-5xl leading-tight font-bold">
            Selamat datang di {host.tenant?.name ?? 'tenant Anda'}.
          </h1>
          <p className="mt-5 max-w-lg text-[15px] leading-7 text-white/65">
            Masuk menggunakan akun staf yang diberikan oleh pengelola restoran.
          </p>
        </div>
        <p className="relative text-[11px] text-white/45">
          Setiap sesi terikat pada domain tenant ini.
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center p-5 sm:p-10">
        <form
          onSubmit={submit}
          className="w-full max-w-md rounded-[var(--radius-3xl)] border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-9"
        >
          <div className="mb-8 lg:hidden">
            <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Store aria-hidden="true" className="size-5" />
            </span>
          </div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
            {host.tenant?.name}
          </p>
          <h2 className="mt-2 text-3xl font-bold">Masuk ke tenant</h2>
          <p className="mt-2 text-[13px] leading-6 text-muted-foreground">
            Gunakan email dan kata sandi akun Anda.
          </p>

          <div className="mt-7 space-y-4">
            <InputField
              id="tenant-email"
              label="Email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <InputField
              id="tenant-password"
              label="Kata sandi"
              type="password"
              autoComplete="current-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          {changed ? (
            <p
              role="status"
              className="mt-4 rounded-xl bg-success-soft px-4 py-3 text-[12px] leading-5 text-success-foreground"
            >
              Kata sandi berhasil diubah. Silakan masuk kembali.
            </p>
          ) : null}

          {mutation.isError ? (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-[12px] leading-5 text-danger-foreground"
            >
              {apiErrorMessage(
                mutation.error,
                'Login gagal. Periksa kembali email dan kata sandi.',
              )}
            </p>
          ) : null}

          <Button
            type="submit"
            loading={mutation.isPending}
            className="mt-6 w-full"
          >
            <LockKeyhole aria-hidden="true" />
            Masuk
          </Button>
        </form>
      </section>
    </main>
  )
}
