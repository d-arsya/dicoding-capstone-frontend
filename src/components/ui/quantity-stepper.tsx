import { Minus, Plus } from 'lucide-react'
import { Button } from '#/components/ui/button'

interface QuantityStepperProps {
  value: number
  min?: number
  max?: number
  onValueChange: (value: number) => void
  label?: string
}

function QuantityStepper({
  value,
  min = 0,
  max = 99,
  onValueChange,
  label = 'Jumlah',
}: QuantityStepperProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex h-[26px] items-center gap-2"
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-[26px]"
        aria-label={`Kurangi ${label.toLowerCase()}`}
        disabled={value <= min}
        onClick={() => onValueChange(Math.max(min, value - 1))}
      >
        <Minus aria-hidden="true" className="size-[13px]" />
      </Button>
      <output className="min-w-3 text-center text-[13px] font-bold">
        {value}
      </output>
      <Button
        type="button"
        size="icon"
        className="size-[26px]"
        aria-label={`Tambah ${label.toLowerCase()}`}
        disabled={value >= max}
        onClick={() => onValueChange(Math.min(max, value + 1))}
      >
        <Plus aria-hidden="true" className="size-[13px]" />
      </Button>
    </div>
  )
}

export { QuantityStepper }
export type { QuantityStepperProps }
