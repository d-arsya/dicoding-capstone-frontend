import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi } from '@tanstack/react-router'
import { CalendarClock, Percent } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField } from '#/components/ui/input'
import { Skeleton } from '#/components/ui/skeleton'
import {
  useCancelTaxRate,
  useCreateTaxRate,
  useRestaurantConfig,
  useTaxRates,
} from '#/hooks/use-restaurant'
import { apiErrorMessage } from '#/lib/api/errors'
import { taxRateSchema } from '../store-settings.schema'
import type { TaxRateFormValues, TaxRateValues } from '../store-settings.schema'

const settingsRoute = getRouteApi('/settings')

export function TaxPage() {
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const form = useForm<TaxRateFormValues, unknown, TaxRateValues>({
    resolver: zodResolver(taxRateSchema),
    mode: 'onTouched',
    defaultValues: { rate: '11', effectiveFrom: '' },
  })
  const { errors } = form.formState
  const config = useRestaurantConfig(tenantId)
  const history = useTaxRates(tenantId, 1, 50)
  const create = useCreateTaxRate(tenantId)
  const cancel = useCancelTaxRate(tenantId)

  if (config.isPending || history.isPending) {
    return (
      <div className="space-y-5 py-5">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    )
  }
  if (config.isError || history.isError) {
    const error = config.error ?? history.error
    return (
      <FeedbackState
        variant="error"
        title="Riwayat pajak tidak dapat dimuat"
        description={apiErrorMessage(error, 'Periksa koneksi lalu coba lagi.')}
        action={
          <Button
            size="sm"
            onClick={() =>
              void Promise.all([config.refetch(), history.refetch()])
            }
          >
            Coba lagi
          </Button>
        }
      />
    )
  }

  const submit = form.handleSubmit(({ rate, effectiveFrom }) =>
    create.mutate(
      {
        rateBps: Math.round(rate * 100),
        ...(effectiveFrom
          ? { effectiveFrom: new Date(effectiveFrom).toISOString() }
          : {}),
      },
      {
        onSuccess: () => {
          form.resetField('effectiveFrom')
          toast.success('Tarif pajak berhasil dijadwalkan.')
        },
        onError: (error) =>
          toast.error(apiErrorMessage(error, 'Tarif pajak gagal disimpan.')),
      },
    ),
  )
  const now = Date.now()

  return (
    <section className="py-2 sm:py-5">
      <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
        Master data
      </p>
      <h1 className="mt-2 text-3xl font-bold">Tarif pajak</h1>
      <p className="mt-2 text-[13px] text-muted-foreground">
        Tarif disimpan sebagai riwayat efektif dan disnapshot pada order.
      </p>

      <div className="mt-7 grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card>
            <CardContent>
              <p className="text-[11px] font-semibold text-muted-foreground">
                Tarif aktif
              </p>
              <p className="mt-2 text-4xl font-bold">
                {config.data.activeTaxRate
                  ? `${config.data.activeTaxRate.rateBps / 100}%`
                  : '—'}
              </p>
              <p className="mt-2 text-[12px] text-muted-foreground">
                Ini adalah konfigurasi internal restoran, bukan klasifikasi
                pajak resmi.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <form noValidate onSubmit={submit} className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
                    <Percent className="size-5" />
                  </span>
                  <h2 className="font-bold">Jadwalkan tarif</h2>
                </div>
                <InputField
                  id="tax-rate"
                  label="Tarif persen"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  error={errors.rate?.message}
                  {...form.register('rate')}
                />
                <InputField
                  id="tax-effective"
                  label="Mulai berlaku (opsional)"
                  type="datetime-local"
                  {...form.register('effectiveFrom')}
                />
                <Button
                  type="submit"
                  className="w-full"
                  loading={create.isPending}
                >
                  Simpan tarif
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent>
            <div className="flex items-center gap-3">
              <CalendarClock className="size-5 text-primary" />
              <h2 className="font-bold">Riwayat tarif</h2>
            </div>
            {history.data.items.length === 0 ? (
              <FeedbackState
                className="mt-5"
                title="Belum ada riwayat"
                description="Buat tarif pertama untuk mulai mencatat riwayat efektif."
              />
            ) : (
              <div className="mt-5 divide-y divide-border">
                {history.data.items.map((item) => {
                  const future = new Date(item.effectiveFrom).getTime() > now
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <strong>{item.rateBps / 100}%</strong>
                          {item.cancelledAt ? (
                            <Badge variant="danger">Dibatalkan</Badge>
                          ) : config.data.activeTaxRate?.id === item.id ? (
                            <Badge variant="success">Aktif</Badge>
                          ) : future ? (
                            <Badge variant="info">Terjadwal</Badge>
                          ) : (
                            <Badge>Riwayat</Badge>
                          )}
                        </div>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                          Efektif {formatDate(item.effectiveFrom)}
                        </p>
                      </div>
                      {future && !item.cancelledAt ? (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={cancel.isPending}
                          onClick={() =>
                            cancel.mutate(item.id, {
                              onSuccess: () =>
                                toast.success('Jadwal tarif dibatalkan.'),
                              onError: (error) =>
                                toast.error(
                                  apiErrorMessage(
                                    error,
                                    'Tarif tidak dapat dibatalkan.',
                                  ),
                                ),
                            })
                          }
                        >
                          Batalkan
                        </Button>
                      ) : null}
                    </article>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}
