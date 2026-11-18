import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Store } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { InputField } from '#/components/ui/input'
import { usePlatformLogin } from '#/hooks/use-platform'
import { platformLoginSchema } from './platform-admin.schema'
import type { PlatformLoginValues } from './platform-admin.schema'

export function PlatformLoginPage() {
  const mutation = usePlatformLogin()
  const form = useForm<PlatformLoginValues>({
    resolver: zodResolver(platformLoginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })
  const { errors } = form.formState
  const submit = form.handleSubmit((values) => mutation.mutate(values))

  return (
    <main className="grid min-h-screen place-items-center bg-background p-5">
      <form
        noValidate
        onSubmit={submit}
        className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-primary text-white">
            <Store className="size-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
              Tumbass
            </p>
            <h1 className="text-xl font-bold text-foreground">
              Platform Admin
            </h1>
            <p className="text-sm text-muted-foreground">
              Masuk dengan akun tunggal dari environment.
            </p>
          </div>
        </div>
        <div className="space-y-4">
          <InputField
            id="platform-email"
            label="Email"
            type="email"
            autoComplete="username"
            error={errors.email?.message}
            {...form.register('email')}
          />
          <InputField
            id="platform-password"
            label="Kata sandi"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...form.register('password')}
          />
        </div>
        {mutation.isError && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            Login gagal. Periksa kembali email dan kata sandi.
          </p>
        )}
        <Button
          type="submit"
          loading={mutation.isPending}
          className="mt-6 w-full"
        >
          Masuk
        </Button>
      </form>
    </main>
  )
}
