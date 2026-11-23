import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi } from '@tanstack/react-router'
import {
  Bot,
  CalendarCheck,
  CalendarOff,
  Clock,
  NotebookPen,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Wifi,
} from 'lucide-react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField, TextareaField } from '#/components/ui/input'
import { Skeleton } from '#/components/ui/skeleton'
import {
  useRestaurantConfig,
  useRestaurantInfo,
  useSaveRestaurantInfo,
  useUpdateRestaurantConfig,
} from '#/hooks/use-restaurant'
import type { RestaurantConfig, RestaurantInfo } from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'
import { cn } from '#/lib/utils'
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
const MAX_KNOWLEDGE = 4000

// Jam buka, Wi-Fi, reservasi, kebijakan, dan fasilitas sudah punya kolom sendiri.
const KNOWLEDGE_TEMPLATE = `Dapur tutup (last order) 30 menit sebelum resto tutup.
Pembayaran belum menerima kartu debit atau kartu kredit.
Tingkat pedas bisa diminta saat memesan untuk menu yang punya pilihan level pedas.`

type FormControl = Control<
  RestaurantInfoFormValues,
  unknown,
  RestaurantInfoValues
>

export function RestaurantInfoPage() {
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const info = useRestaurantInfo(tenantId)
  const config = useRestaurantConfig(tenantId)

  if (info.isPending || config.isPending) {
    return (
      <div className="space-y-5 py-5">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-28" />
        <div className="grid gap-5 xl:grid-cols-2">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    )
  }
  if (info.isError || config.isError) {
    return (
      <FeedbackState
        variant="error"
        title="Info restoran tidak dapat dimuat"
        description={apiErrorMessage(
          info.error ?? config.error,
          'Periksa koneksi lalu coba lagi.',
        )}
        action={
          <Button
            size="sm"
            onClick={() => {
              void info.refetch()
              void config.refetch()
            }}
          >
            Coba lagi
          </Button>
        }
      />
    )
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

      <AssistantCard tenantId={tenantId} config={config.data} />
      <RestaurantInfoForm
        tenantId={tenantId}
        info={info.data}
        chatbotKnowledge={config.data.chatbotKnowledge}
      />
    </section>
  )
}

type AssistantCardProps = {
  tenantId: string
  config: RestaurantConfig
}

function AssistantCard({ tenantId, config }: AssistantCardProps) {
  const update = useUpdateRestaurantConfig(tenantId)
  const enabled = update.isPending
    ? Boolean(update.variables.chatbotEnabled)
    : config.chatbotEnabled

  const toggle = () =>
    update.mutate(
      { chatbotEnabled: !config.chatbotEnabled },
      {
        onSuccess: (saved) =>
          toast.success(
            saved.chatbotEnabled
              ? 'Asisten AI diaktifkan di halaman menu meja.'
              : 'Asisten AI dinonaktifkan.',
          ),
        onError: (error) =>
          toast.error(
            apiErrorMessage(error, 'Status asisten gagal diperbarui.'),
          ),
      },
    )

  return (
    <Card className="mt-7">
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Bot aria-hidden="true" className="size-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold">Asisten Pemesanan AI</h2>
              <Badge variant={enabled ? 'success' : 'neutral'}>
                {enabled ? 'Aktif' : 'Nonaktif'}
              </Badge>
            </div>
            <p className="mt-1 max-w-2xl text-[12px] leading-5 text-muted-foreground">
              Widget percakapan di halaman menu meja. Pelanggan bisa memesan,
              menanyakan opsi menu, dan bertanya tentang restoran. Perubahan
              status langsung berlaku.
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Aktifkan asisten pemesanan AI"
          disabled={update.isPending}
          onClick={toggle}
          className={cn(
            'relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-70',
            enabled ? 'bg-primary' : 'bg-muted',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'inline-block size-5 rounded-full bg-white shadow-md transition-transform',
              enabled ? 'translate-x-6' : 'translate-x-1',
            )}
          />
        </button>
      </CardContent>
    </Card>
  )
}

type RestaurantInfoFormProps = {
  tenantId: string
  info: RestaurantInfo
  chatbotKnowledge: string
}

function RestaurantInfoForm({
  tenantId,
  info,
  chatbotKnowledge,
}: RestaurantInfoFormProps) {
  const form = useForm<RestaurantInfoFormValues, unknown, RestaurantInfoValues>(
    {
      resolver: zodResolver(restaurantInfoSchema),
      mode: 'onTouched',
      values: restaurantInfoFormValues(info, chatbotKnowledge),
    },
  )
  const closures = useFieldArray({ control: form.control, name: 'closures' })
  const save = useSaveRestaurantInfo(tenantId)
  const { errors, isDirty, dirtyFields } = form.formState
  const knowledge = useWatch({
    control: form.control,
    name: 'chatbotKnowledge',
  })

  const submit = form.handleSubmit((values) =>
    save.mutate(
      {
        info: values.info,
        chatbotKnowledge: dirtyFields.chatbotKnowledge
          ? values.chatbotKnowledge
          : undefined,
      },
      {
        onSuccess: () => toast.success('Info restoran disimpan.'),
        onError: (error) =>
          toast.error(apiErrorMessage(error, 'Info restoran gagal disimpan.')),
      },
    ),
  )

  const copyMondayToAll = () => {
    const monday = form.getValues('days.0')
    WEEKDAYS.forEach((_, index) => {
      if (index === 0) return
      form.setValue(
        `days.${index}`,
        {
          mode: monday.mode,
          sessions: monday.sessions.map((session) => ({ ...session })),
        },
        { shouldDirty: true, shouldValidate: true },
      )
    })
  }

  return (
    <form noValidate onSubmit={submit} className="mt-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          <SectionCard
            icon={<Clock />}
            title="Jam buka"
            description="Maksimal 3 sesi per hari. Jam tutup lebih awal dari jam buka berarti lewat tengah malam."
            action={
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={copyMondayToAll}
              >
                Salin Senin ke semua hari
              </Button>
            }
          >
            <div className="divide-y divide-border">
              {WEEKDAYS.map((day, index) => (
                <DayRow
                  key={day.key}
                  label={day.label}
                  index={index}
                  control={form.control}
                  register={form.register}
                  errors={errors.days?.[index]}
                />
              ))}
            </div>
          </SectionCard>

          <SectionCard
            icon={<CalendarOff />}
            title="Hari libur khusus"
            description="Resto tutup seharian pada tanggal ini. Tanggal yang sudah lewat dihapus otomatis saat disimpan."
          >
            {closures.fields.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-[12px] text-muted-foreground">
                Belum ada hari libur khusus.
              </p>
            ) : (
              <div className="grid gap-3">
                {closures.fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[170px_minmax(0,1fr)_auto]"
                  >
                    <InputField
                      id={`closure-date-${index}`}
                      aria-label="Tanggal libur"
                      type="date"
                      error={errors.closures?.[index]?.date?.message}
                      {...form.register(`closures.${index}.date`)}
                    />
                    <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">
                      <InputField
                        id={`closure-note-${index}`}
                        aria-label="Keterangan libur"
                        placeholder="Keterangan, mis. Idulfitri"
                        error={errors.closures?.[index]?.note?.message}
                        {...form.register(`closures.${index}.note`)}
                      />
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Hapus hari libur"
                      className="col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto"
                      onClick={() => closures.remove(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-3"
              disabled={closures.fields.length >= MAX_CLOSURES}
              onClick={() => closures.append({ date: '', note: '' })}
            >
              <Plus className="size-4" />
              Tambah hari libur
            </Button>
          </SectionCard>
        </div>

        <div className="grid content-start gap-5">
          <SectionCard icon={<Wifi />} title="Wi-Fi">
            <div className="grid gap-4">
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
              <label className="flex items-start gap-2.5 rounded-xl bg-muted/50 p-3 text-[12px] leading-5">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                  {...form.register('wifiPasswordHidden')}
                />
                <span>
                  <span className="font-semibold">
                    Sembunyikan kata sandi dari asisten AI
                  </span>
                  <span className="block text-muted-foreground">
                    Pelanggan diarahkan bertanya ke kasir.
                  </span>
                </span>
              </label>
            </div>
          </SectionCard>

          <SectionCard icon={<CalendarCheck />} title="Reservasi">
            <div className="grid gap-4">
              <ChoiceField
                control={form.control}
                name="reservationAccepted"
                label="Menerima reservasi"
                options={TRI_STATE}
              />
              <InputField
                id="reservation-contact"
                label="Kontak (opsional)"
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
            </div>
          </SectionCard>

          <SectionCard icon={<ShieldCheck />} title="Kebijakan">
            <div className="grid gap-4">
              <ChoiceField
                control={form.control}
                name="halalStatus"
                label="Status halal (menurut pemilik)"
                options={HALAL}
              />
              <ChoiceField
                control={form.control}
                name="takeawayAvailable"
                label="Bisa dibawa pulang"
                options={TRI_STATE}
              />
              <ChoiceField
                control={form.control}
                name="outsideFoodAllowed"
                label="Boleh membawa makanan dari luar"
                options={TRI_STATE}
              />
              <TextareaField
                id="policy-note"
                label="Catatan (opsional)"
                rows={2}
                placeholder="Mis. biaya kemasan dihitung kasir"
                error={errors.policyNote?.message}
                {...form.register('policyNote')}
              />
            </div>
          </SectionCard>

          <SectionCard icon={<Store />} title="Fasilitas">
            <div className="grid grid-cols-2 gap-2">
              {FACILITIES.map((facility) => (
                <label
                  key={facility.value}
                  className="flex items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-[12px] has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:checked]:text-primary"
                >
                  <input
                    type="checkbox"
                    value={facility.value}
                    className="size-4 shrink-0 accent-[var(--primary)]"
                    {...form.register('facilities')}
                  />
                  {facility.label}
                </label>
              ))}
            </div>
            <div className="mt-4">
              <InputField
                id="facility-note"
                label="Fasilitas lain (opsional)"
                placeholder="Mis. area makan outdoor"
                error={errors.facilityNote?.message}
                {...form.register('facilityNote')}
              />
            </div>
          </SectionCard>
        </div>
      </div>

      <SectionCard
        className="mt-5"
        icon={<NotebookPen />}
        title="Catatan lain untuk asisten AI"
        description="Hal yang tidak punya kolom di atas, misalnya aturan dapur atau pertanyaan yang sering muncul."
        action={
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              form.setValue('chatbotKnowledge', KNOWLEDGE_TEMPLATE, {
                shouldDirty: true,
                shouldValidate: true,
              })
              toast.info('Contoh catatan dimuat ke form.')
            }}
          >
            <Sparkles className="size-4" />
            Pakai contoh
          </Button>
        }
      >
        <TextareaField
          id="chatbot-knowledge"
          aria-label="Catatan lain untuk asisten AI"
          rows={5}
          placeholder="Mis. menu musiman, aturan dapur, atau hal lain yang sering ditanyakan pelanggan..."
          error={errors.chatbotKnowledge?.message}
          {...form.register('chatbotKnowledge')}
        />
        <p
          className={cn(
            'mt-1.5 text-right text-[11px]',
            knowledge.length > MAX_KNOWLEDGE
              ? 'font-medium text-destructive'
              : 'text-muted-foreground',
          )}
        >
          {knowledge.length.toLocaleString('id-ID')} / 4.000 karakter
        </p>
      </SectionCard>

      <div className="sticky bottom-4 z-10 mt-5 flex flex-col gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12px] text-muted-foreground">
          {isDirty
            ? 'Ada perubahan yang belum disimpan.'
            : 'Semua perubahan sudah tersimpan.'}
        </p>
        <div className="flex gap-2 self-end sm:self-auto">
          {isDirty ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={save.isPending}
              onClick={() => form.reset()}
            >
              Batalkan
            </Button>
          ) : null}
          <Button
            type="submit"
            size="sm"
            loading={save.isPending}
            disabled={!isDirty}
          >
            Simpan info restoran
          </Button>
        </div>
      </div>
    </form>
  )
}

type SectionCardProps = {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
  children: ReactNode
}

function SectionCard({
  icon,
  title,
  description,
  action,
  className,
  children,
}: SectionCardProps) {
  return (
    <Card className={className}>
      <CardContent>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary [&_svg]:size-[18px]">
              {icon}
            </span>
            <div>
              <h2 className="font-bold">{title}</h2>
              {description ? (
                <p className="mt-0.5 text-[12px] leading-5 text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
        {children}
      </CardContent>
    </Card>
  )
}

type ChoiceOption = { value: string; label: string }

type SegmentedProps = {
  label: string
  options: readonly ChoiceOption[]
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
}

function Segmented({
  label,
  options,
  value,
  onChange,
  onBlur,
}: SegmentedProps) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex w-full rounded-xl bg-muted p-1 sm:w-fit sm:justify-self-start"
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            onBlur={onBlur}
            className={cn(
              'flex-1 rounded-lg px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors sm:flex-none',
              selected
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

type ChoiceFieldProps = {
  control: FormControl
  name:
    | 'reservationAccepted'
    | 'takeawayAvailable'
    | 'outsideFoodAllowed'
    | 'halalStatus'
  label: string
  options: readonly ChoiceOption[]
}

function ChoiceField({ control, name, label, options }: ChoiceFieldProps) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[11px] font-semibold text-muted-foreground">
        {label}
      </span>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Segmented
            label={label}
            options={options}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />
    </div>
  )
}

type DayErrors = NonNullable<
  FieldErrors<RestaurantInfoFormValues>['days']
>[number]

type DayRowProps = {
  label: string
  index: number
  control: FormControl
  register: UseFormRegister<RestaurantInfoFormValues>
  errors: DayErrors | undefined
}

function DayRow({ label, index, control, register, errors }: DayRowProps) {
  const sessions = useFieldArray({ control, name: `days.${index}.sessions` })
  const mode = useWatch({ control, name: `days.${index}.mode` })
  const times = useWatch({ control, name: `days.${index}.sessions` })

  return (
    <div className="grid gap-3 py-3.5 first:pt-0 last:pb-0 md:grid-cols-[72px_minmax(0,1fr)] md:items-start">
      <p className="text-[13px] font-semibold md:pt-2">{label}</p>
      <div className="grid gap-3">
        <Controller
          control={control}
          name={`days.${index}.mode`}
          render={({ field }) => (
            <Segmented
              label={`Status ${label}`}
              options={DAY_MODES}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(value) => {
                field.onChange(value)
                // Sesi tersembunyi tidak boleh menghalangi simpan tanpa terlihat.
                if (value !== 'open') sessions.replace([])
                else if (sessions.fields.length === 0) {
                  sessions.append({ open: '10:00', close: '22:00' })
                }
              }}
            />
          )}
        />
        {errors?.mode?.message ? (
          <p className="text-[12px] text-destructive">{errors.mode.message}</p>
        ) : null}

        {mode === 'open' ? (
          <div className="grid gap-2">
            {sessions.fields.map((field, sessionIndex) => {
              const time = times[sessionIndex]
              const overnight =
                time !== undefined &&
                time.close < time.open &&
                time.close !== '00:00'
              const sessionErrors = errors?.sessions?.[sessionIndex]
              const message =
                sessionErrors?.open?.message ?? sessionErrors?.close?.message
              return (
                <div key={field.id}>
                  <div className="grid grid-cols-[minmax(0,8rem)_auto_minmax(0,8rem)_auto] items-center gap-2 sm:grid-cols-[8rem_auto_8rem_auto_minmax(0,1fr)_auto]">
                    <InputField
                      id={`day-${index}-open-${sessionIndex}`}
                      aria-label={`${label} sesi ${sessionIndex + 1} buka`}
                      type="time"
                      {...register(
                        `days.${index}.sessions.${sessionIndex}.open`,
                      )}
                    />
                    <span className="text-muted-foreground">–</span>
                    <InputField
                      id={`day-${index}-close-${sessionIndex}`}
                      aria-label={`${label} sesi ${sessionIndex + 1} tutup`}
                      type="time"
                      {...register(
                        `days.${index}.sessions.${sessionIndex}.close`,
                      )}
                    />
                    <div className="col-span-4 row-start-2 sm:col-span-1 sm:row-start-auto">
                      {overnight ? (
                        <Badge variant="neutral">Lewat tengah malam</Badge>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Hapus sesi ${sessionIndex + 1} ${label}`}
                      className="col-start-4 row-start-1 justify-self-end sm:col-start-6"
                      onClick={() => sessions.remove(sessionIndex)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  {message ? (
                    <p className="mt-1 text-[12px] text-destructive">
                      {message}
                    </p>
                  ) : null}
                </div>
              )
            })}
            {sessions.fields.length < MAX_SESSIONS ? (
              <button
                type="button"
                className="inline-flex items-center gap-1 justify-self-start text-[12px] font-semibold text-primary hover:underline"
                onClick={() =>
                  sessions.append({ open: '17:00', close: '22:00' })
                }
              >
                <Plus className="size-3.5" />
                Tambah sesi
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
