import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { LockKeyhole, Store } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { InputField } from '#/components/ui/input'
import { useHostContext } from '#/app/host-context'
import { useTenantLogin } from '#/hooks/use-tenant-auth'
import { apiErrorMessage } from '#/lib/api/errors'
import { loginSchema } from './tenant-auth.schema'
import type { LoginValues } from './tenant-auth.schema'

export function TenantLoginPage({
  redirectTo,
  changed = false,
}: {
  redirectTo: string
  changed?: boolean | undefined
}) {
  const host = useHostContext()
  const navigate = useNavigate()
  const mutation = useTenantLogin()
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })
  const { errors } = form.formState

  const submit = form.handleSubmit((values) =>
    mutation.mutate(values, {
      onSuccess: (session) =>
        void navigate({
          to: session.user.mustChangePassword ? '/change-password' : redirectTo,
          replace: true,
        }),
    }),
  )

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
          noValidate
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
              error={errors.email?.message}
              {...form.register('email')}
            />
            <InputField
              id="tenant-password"
              label="Kata sandi"
              type="password"
              autoComplete="current-password"
              error={errors.password?.message}
              {...form.register('password')}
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
