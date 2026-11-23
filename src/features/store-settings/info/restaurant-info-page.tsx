import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi } from '@tanstack/react-router'
import { CalendarOff, Clock, Plus, Trash2 } from 'lucide-react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField, TextareaField } from '#/components/ui/input'
import { Skeleton } from '#/components/ui/skeleton'
import { usePutRestaurantInfo, useRestaurantInfo } from '#/hooks/use-restaurant'
import type { RestaurantInfo } from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'
import {
  FACILITIES,
  WEEKDAYS,
  restaurantInfoFormValues,
  restaurantInfoSchema,
} from '../store-settings.schema'
import type {
  RestaurantInfoFormValues,
  RestaurantInfoValues,
} from '../store-settings.schema'

const settingsRoute = getRouteApi('/settings')

const DAY_MODES = [
  { value: 'unset', label: 'Belum diisi' },
  { value: 'closed', label: 'Tutup' },
  { value: 'open', label: 'Buka' },
] as const

const TRI_STATE = [
  { value: 'unknown', label: 'Belum diisi' },
  { value: 'yes', label: 'Ya' },
  { value: 'no', label: 'Tidak' },
] as const

const HALAL = [
  { value: 'unknown', label: 'Belum diisi' },
  { value: 'yes', label: 'Halal' },
  { value: 'no', label: 'Tidak halal' },
] as const

const MAX_SESSIONS = 3
const MAX_CLOSURES = 60

export function RestaurantInfoPage() {
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const info = useRestaurantInfo(tenantId)

  if (info.isPending) {
    return (
      <div className="space-y-5 py-5">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-96" />
      </div>
    )
  }
  if (info.isError) {
    return (
      <FeedbackState
        variant="error"
        title="Info restoran tidak dapat dimuat"
        description={apiErrorMessage(
          info.error,
          'Periksa koneksi lalu coba lagi.',
        )}
        action={
          <Button size="sm" onClick={() => void info.refetch()}>
            Coba lagi
          </Button>
        }
      />
    )
  }
  return <RestaurantInfoForm tenantId={tenantId} info={info.data} />
}

function RestaurantInfoForm({
  tenantId,
  info,
}: {
  tenantId: string
  info: RestaurantInfo
}) {
  const form = useForm<RestaurantInfoFormValues, unknown, RestaurantInfoValues>(
    {
      resolver: zodResolver(restaurantInfoSchema),
      mode: 'onTouched',
      values: restaurantInfoFormValues(info),
    },
  )
  const closures = useFieldArray({ control: form.control, name: 'closures' })
  const save = usePutRestaurantInfo(tenantId)
  const { errors } = form.formState

  const submit = form.handleSubmit((values) =>
    save.mutate(values, {
      onSuccess: () => toast.success('Info restoran disimpan.'),
      onError: (error) =>
        toast.error(apiErrorMessage(error, 'Info restoran gagal disimpan.')),
    }),
  )

  const copyMondayToAll = () => {
    const monday = form.getValues('days.0')
    WEEKDAYS.forEach((_, index) => {
      if (index === 0) return
      form.setValue(
        `days.${index}`,
        {
          mode: monday.mode,
          sessions: monday.sessions.map((s) => ({ ...s })),
        },
        { shouldDirty: true, shouldValidate: true },
      )
    })
  }

  return (
    <section className="py-2 sm:py-5">
      <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
        Master data
      </p>
      <h1 className="mt-2 text-3xl font-bold">Info restoran</h1>
      <p className="mt-2 text-[13px] text-muted-foreground">
        Dibaca asisten AI untuk menjawab pertanyaan pelanggan. Bagian yang
        dibiarkan "Belum diisi" dijawab dengan saran bertanya ke staf.
      </p>

      <form noValidate onSubmit={submit} className="mt-7 grid gap-5">
        <Card>
          <CardContent>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Clock aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <h2 className="font-bold">Jam buka</h2>
                  <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
                    Maksimal 3 sesi per hari. Jam tutup lebih awal dari jam buka
                    berarti lewat tengah malam (mis. 16.00-02.00).
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={copyMondayToAll}
              >
                Salin Senin ke semua hari
              </Button>
            </div>
            <div className="mt-5 divide-y divide-border">
              {WEEKDAYS.map((day, index) => (
                <DayRow
                  key={day.key}
                  label={day.label}
                  index={index}
                  control={form.control}
                  register={form.register}
                  mode={form.watch(`days.${index}.mode`)}
                  errors={errors.days?.[index]}
                />
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <CalendarOff aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="font-bold">Hari libur khusus</h2>
                <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
                  Resto tutup seharian pada tanggal ini. Tanggal yang sudah
                  lewat dihapus otomatis saat disimpan.
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-3">
              {closures.fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)_auto] sm:items-start"
                >
                  <InputField
                    id={`closure-date-${index}`}
                    label="Tanggal"
                    type="date"
                    error={errors.closures?.[index]?.date?.message}
                    {...form.register(`closures.${index}.date`)}
                  />
                  <InputField
                    id={`closure-note-${index}`}
                    label="Keterangan (opsional)"
                    placeholder="Mis. Libur Idulfitri"
                    error={errors.closures?.[index]?.note?.message}
                    {...form.register(`closures.${index}.note`)}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Hapus hari libur"
                    className="sm:mt-6"
                    onClick={() => closures.remove(index)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
              {errors.closures?.message ? (
                <p className="text-[12px] text-destructive">
                  {errors.closures.message}
                </p>
              ) : null}
              <div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={closures.fields.length >= MAX_CLOSURES}
                  onClick={() => closures.append({ date: '', note: '' })}
                >
                  <Plus className="size-4" />
                  Tambah hari libur
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-5 xl:grid-cols-2">
          <Card>
            <CardContent className="grid gap-4">
              <h2 className="font-bold">Wi-Fi</h2>
              <InputField
                id="wifi-ssid"
                label="Nama jaringan"
                helperText="Kosongkan bila tidak ada Wi-Fi untuk pelanggan."
                error={errors.wifiSsid?.message}
                {...form.register('wifiSsid')}
              />
              <InputField
                id="wifi-password"
                label="Kata sandi"
                error={errors.wifiPassword?.message}
                {...form.register('wifiPassword')}
              />
              <label className="flex items-start gap-2 text-[13px]">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--primary)]"
                  {...form.register('wifiPasswordHidden')}
                />
                <span>
                  Sembunyikan kata sandi dari asisten AI. Pelanggan diarahkan
                  bertanya ke kasir.
                </span>
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="grid gap-4">
              <h2 className="font-bold">Reservasi</h2>
              <TriStateField
                control={form.control}
                name="reservationAccepted"
                label="Menerima reservasi"
                error={errors.reservationAccepted?.message}
              />
              <InputField
                id="reservation-contact"
                label="Kontak reservasi (opsional)"
                placeholder="Mis. WhatsApp 0812xxxx"
                error={errors.reservationContact?.message}
                {...form.register('reservationContact')}
              />
              <TextareaField
                id="reservation-note"
                label="Catatan (opsional)"
                rows={2}
                placeholder="Mis. minimal H-1 untuk lebih dari 10 orang"
                error={errors.reservationNote?.message}
                {...form.register('reservationNote')}
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="grid gap-4">
              <h2 className="font-bold">Kebijakan</h2>
              <Controller
                control={form.control}
                name="halalStatus"
                render={({ field }) => (
                  <DropdownField
                    id="halal-status"
                    label="Status halal (menurut pemilik)"
                    options={HALAL}
                    value={field.value}
                    onValueChange={field.onChange}
                    error={errors.halalStatus?.message}
                  />
                )}
              />
              <TriStateField
                control={form.control}
                name="takeawayAvailable"
                label="Bisa dibawa pulang"
                error={errors.takeawayAvailable?.message}
              />
              <TriStateField
                control={form.control}
                name="outsideFoodAllowed"
                label="Boleh membawa makanan dari luar"
                error={errors.outsideFoodAllowed?.message}
              />
              <TextareaField
                id="policy-note"
                label="Catatan (opsional)"
                rows={2}
                placeholder="Mis. biaya kemasan dihitung kasir"
                error={errors.policyNote?.message}
                {...form.register('policyNote')}
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="grid gap-4">
              <h2 className="font-bold">Fasilitas</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {FACILITIES.map((facility) => (
                  <label
                    key={facility.value}
                    className="flex items-center gap-2 text-[13px]"
                  >
                    <input
                      type="checkbox"
                      value={facility.value}
                      className="size-4 accent-[var(--primary)]"
                      {...form.register('facilities')}
                    />
                    {facility.label}
                  </label>
                ))}
              </div>
              <InputField
                id="facility-note"
                label="Fasilitas lain (opsional)"
                placeholder="Mis. area makan outdoor"
                error={errors.facilityNote?.message}
                {...form.register('facilityNote')}
              />
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={save.isPending}>
            Simpan info restoran
          </Button>
        </div>
      </form>
    </section>
  )
}

type DayErrors = NonNullable<
  FieldErrors<RestaurantInfoFormValues>['days']
>[number]

function DayRow({
  label,
  index,
  control,
  register,
  mode,
  errors,
}: {
  label: string
  index: number
  control: Control<RestaurantInfoFormValues, unknown, RestaurantInfoValues>
  register: UseFormRegister<RestaurantInfoFormValues>
  mode: RestaurantInfoFormValues['days'][number]['mode']
  errors: DayErrors | undefined
}) {
  const sessions = useFieldArray({ control, name: `days.${index}.sessions` })

  return (
    <div className="grid gap-3 py-4 md:grid-cols-[120px_180px_minmax(0,1fr)] md:items-start">
      <p className="pt-2 text-[13px] font-semibold md:pt-7">{label}</p>
      <Controller
        control={control}
        name={`days.${index}.mode`}
        render={({ field }) => (
          <DropdownField
            id={`day-mode-${index}`}
            label="Status"
            options={DAY_MODES}
            value={field.value}
            onValueChange={(value) => {
              field.onChange(value)
              if (value === 'open' && sessions.fields.length === 0) {
                sessions.append({ open: '10:00', close: '22:00' })
              }
            }}
            error={errors?.mode?.message}
          />
        )}
      />
      {mode === 'open' ? (
        <div className="grid gap-3">
          {sessions.fields.map((field, sessionIndex) => (
            <div
              key={field.id}
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2"
            >
              <InputField
                id={`day-${index}-open-${sessionIndex}`}
                label="Buka"
                type="time"
                error={errors?.sessions?.[sessionIndex]?.open?.message}
                {...register(`days.${index}.sessions.${sessionIndex}.open`)}
              />
              <InputField
                id={`day-${index}-close-${sessionIndex}`}
                label="Tutup"
                type="time"
                error={errors?.sessions?.[sessionIndex]?.close?.message}
                {...register(`days.${index}.sessions.${sessionIndex}.close`)}
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Hapus sesi ${label}`}
                className="mt-6"
                onClick={() => sessions.remove(sessionIndex)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          {sessions.fields.length < MAX_SESSIONS ? (
            <div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  sessions.append({ open: '17:00', close: '22:00' })
                }
              >
                <Plus className="size-4" />
                Tambah sesi
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="pt-2 text-[12px] text-muted-foreground md:pt-7">
          {mode === 'closed'
            ? 'Tutup sepanjang hari.'
            : 'Asisten AI tidak akan menyebut jam buka hari ini.'}
        </p>
      )}
    </div>
  )
}

function TriStateField({
  control,
  name,
  label,
  error,
}: {
  control: Control<RestaurantInfoFormValues, unknown, RestaurantInfoValues>
  name: 'reservationAccepted' | 'takeawayAvailable' | 'outsideFoodAllowed'
  label: string
  error: string | undefined
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <DropdownField
          id={name}
          label={label}
          options={TRI_STATE}
          value={field.value}
          onValueChange={field.onChange}
          error={error}
        />
      )}
    />
  )
}
