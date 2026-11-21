import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '#/components/ui/button'
import { InputField } from '#/components/ui/input'
import { customRangeSchema } from '../owner-dashboard.schema'
import type { CustomRangeValues } from '../owner-dashboard.schema'
import { localDate } from '../reporting-search'
import type { ReportSearch } from '../reporting-search'

const periods = [
  ['today', 'Hari ini'],
  ['7d', '7 hari'],
  ['30d', '30 hari'],
  ['custom', 'Tanggal khusus'],
] as const

type PeriodControlsProps = {
  search: ReportSearch
  timezone: string
  onChange: (search: ReportSearch) => void
}

export function PeriodControls({
  search,
  timezone,
  onChange,
}: PeriodControlsProps) {
  const today = localDate(new Date(), timezone)
  const form = useForm<CustomRangeValues>({
    resolver: zodResolver(customRangeSchema),
    mode: 'onTouched',
    defaultValues: { from: search.from ?? today, to: search.to ?? today },
  })
  const selected = search.period ?? 'today'
  const applyCustom = form.handleSubmit(({ from, to }) =>
    onChange({ period: 'custom', from, to }),
  )

  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <div className="flex flex-wrap gap-2" aria-label="Periode laporan">
        {periods.map(([value, label]) => (
          <Button
            key={value}
            variant={selected === value ? 'primary' : 'outline'}
            size="sm"
            onClick={() =>
              value === 'today'
                ? onChange({})
                : value === 'custom'
                  ? onChange({ period: 'custom', ...form.getValues() })
                  : onChange({ period: value })
            }
          >
            {label}
          </Button>
        ))}
      </div>
      {selected === 'custom' ? (
        <form
          noValidate
          onSubmit={applyCustom}
          className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
        >
          <InputField label="Mulai" type="date" {...form.register('from')} />
          <InputField
            label="Selesai"
            type="date"
            error={form.formState.errors.to?.message}
            {...form.register('to')}
          />
          <div className="flex flex-col gap-1.5">
            {/* Keeps the button level with the inputs when an error shows. */}
            <span aria-hidden="true" className="hidden text-[11px] sm:block">
              &nbsp;
            </span>
            <Button type="submit">Terapkan</Button>
          </div>
        </form>
      ) : null}
    </div>
  )
}
