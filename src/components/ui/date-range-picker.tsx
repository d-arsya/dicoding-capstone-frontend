import { useState } from 'react'
import { endOfMonth, format, isSameDay, startOfMonth, subDays } from 'date-fns'
import { Calendar as CalendarIcon, ChevronDown, RotateCcw } from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import { Calendar } from '#/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#/components/ui/popover'
import { cn } from '#/lib/utils'

interface DateRangePickerProps {
  value?: DateRange
  defaultValue?: DateRange
  onValueChange?: (range: DateRange | undefined) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  showPresets?: boolean
}

export function DateRangePicker({
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Pilih rentang tanggal',
  className,
  disabled = false,
  showPresets = true,
}: DateRangePickerProps) {
  const [internalRange, setInternalRange] = useState<DateRange | undefined>(
    defaultValue ?? {
      from: new Date(2026, 10, 9), // 9 Nov 2026 fixture date
      to: new Date(2026, 10, 9),
    },
  )
  const [open, setOpen] = useState(false)

  const isControlled = value !== undefined
  const currentRange = isControlled ? value : internalRange

  const handleSelect = (selectedRange: DateRange | undefined) => {
    if (!isControlled) {
      setInternalRange(selectedRange)
    }
    onValueChange?.(selectedRange)
  }

  // Label text formatting
  const formattedText = (() => {
    if (!currentRange?.from) {
      return placeholder
    }
    if (!currentRange.to || isSameDay(currentRange.from, currentRange.to)) {
      return `Today · ${format(currentRange.from, 'd MMM yyyy')}`
    }
    return `${format(currentRange.from, 'd MMM yyyy')} – ${format(
      currentRange.to,
      'd MMM yyyy',
    )}`
  })()

  // Presets referencing base date 9 Nov 2026
  const baseDate = new Date(2026, 10, 9)
  const presets = [
    {
      label: 'Hari ini',
      getRange: () => ({ from: baseDate, to: baseDate }),
    },
    {
      label: '7 Hari Terakhir',
      getRange: () => ({ from: subDays(baseDate, 6), to: baseDate }),
    },
    {
      label: '30 Hari Terakhir',
      getRange: () => ({ from: subDays(baseDate, 29), to: baseDate }),
    },
    {
      label: 'Bulan Ini',
      getRange: () => ({
        from: startOfMonth(baseDate),
        to: endOfMonth(baseDate),
      }),
    },
  ]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        aria-label="Filter rentang tanggal"
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2.5 rounded-full border border-border bg-card px-3.5 text-left text-[13px] font-semibold text-foreground transition-all hover:border-[var(--border-strong)] hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 sm:h-10.5',
          !currentRange?.from && 'text-muted-foreground',
          className,
        )}
      >
        <span className="flex items-center gap-2 truncate">
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{formattedText}</span>
        </span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-auto p-0 shadow-[var(--shadow-elevated)]"
      >
        <div className="flex flex-col sm:flex-row">
          {showPresets && (
            <div className="flex flex-row flex-wrap gap-1 border-b border-border p-3 sm:w-40 sm:flex-col sm:flex-nowrap sm:border-b-0 sm:border-r">
              <span className="hidden px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:block">
                Preset
              </span>
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    handleSelect(preset.getRange())
                  }}
                  className="rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                >
                  {preset.label}
                </button>
              ))}
              <div className="my-1 hidden border-t border-border sm:block" />
              <button
                type="button"
                onClick={() => handleSelect(undefined)}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="size-3" />
                <span>Reset</span>
              </button>
            </div>
          )}

          <div className="p-1">
            <Calendar
              mode="range"
              defaultMonth={currentRange?.from ?? baseDate}
              selected={currentRange}
              onSelect={handleSelect}
              numberOfMonths={1}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
export type { DateRange }
